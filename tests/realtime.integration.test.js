import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { httpServer } from "../server/index.js";

// Resolve the already-declared frontend dependency from its own package.
// Install client dependencies with `npm install --prefix client` before running tests.
const clientRequire = createRequire(new URL("../client/package.json", import.meta.url));
const { io: connect } = clientRequire("socket.io-client");
const roster = clientRequire("../server/data/students.json");
const clients = new Set();
let baseUrl;

before(async () => {
  await new Promise((resolve, reject) => {
    httpServer.once("error", reject);
    httpServer.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
});

after(async () => {
  for (const client of clients) client.disconnect();
  await new Promise((resolve) => httpServer.close(resolve));
});

async function client() {
  const socket = connect(baseUrl, { transports: ["websocket"], reconnection: false, timeout: 3000 });
  clients.add(socket);
  await new Promise((resolve, reject) => {
    socket.once("connect", resolve);
    socket.once("connect_error", reject);
  });
  return socket;
}

function emit(socket, event, payload = {}) {
  return new Promise((resolve, reject) => {
    socket.timeout(3000).emit(event, payload, (error, response) => {
      if (error) reject(error);
      else resolve(response);
    });
  });
}

function code() {
  return `T-${randomUUID().slice(0, 8).toUpperCase()}`;
}

async function joinLecturer(socket, room) {
  return emit(socket, "lecture:join", { code: room, role: "Lecturer", name: "Test Lecturer" });
}

async function joinStudent(socket, room) {
  return emit(socket, "lecture:join", { code: room, role: "Student", studentId: roster[0].id });
}

test("joining validates lecture codes and student identities", async () => {
  const socket = await client();
  assert.equal((await emit(socket, "lecture:join", { code: "!", role: "Lecturer", name: "Teacher" })).ok, false);
  assert.equal((await emit(socket, "lecture:join", { code: code(), role: "Student", studentId: "not-a-student" })).ok, false);
  assert.equal((await joinLecturer(socket, code())).ok, true);
});

test("chat requires joining and rejects empty messages", async () => {
  const socket = await client();
  assert.equal((await emit(socket, "chat:send", { body: "Hello" })).ok, false);
  await joinLecturer(socket, code());
  assert.equal((await emit(socket, "chat:send", { body: "   " })).ok, false);
});

test("questions and suggestions are separated from general messages", async () => {
  const room = code();
  const teacher = await client();
  const student = await client();
  await joinLecturer(teacher, room);
  assert.equal((await joinStudent(student, room)).ok, true);
  assert.equal((await emit(student, "chat:send", { chatChannel: "qa", kind: "question", body: "Question" })).ok, true);
  assert.equal((await emit(student, "chat:send", { chatChannel: "qa", kind: "suggestion", body: "Suggestion" })).ok, true);
  assert.equal((await emit(student, "chat:send", { chatChannel: "messages", kind: "question", body: "General" })).ok, true);
  const snapshot = (await joinLecturer(teacher, room)).state;
  assert.deepEqual(snapshot.questionMessages.map((m) => m.kind), ["question", "suggestion"]);
  assert.deepEqual(snapshot.messages.map((m) => m.kind), ["message"]);
  assert.equal(snapshot.messages[0].body, "General");
});

test("student anonymity is only honored for questions and suggestions", async () => {
  const room = code();
  const teacher = await client();
  const student = await client();
  await joinLecturer(teacher, room);
  const joined = await joinStudent(student, room);
  assert.equal(joined.ok, true);
  await emit(student, "chat:send", { chatChannel: "qa", kind: "question", body: "Private question", anonymous: true });
  await emit(student, "chat:send", { chatChannel: "messages", body: "Public message", anonymous: true });
  await emit(teacher, "chat:send", { chatChannel: "qa", kind: "suggestion", body: "Teacher suggestion", anonymous: true });
  const snapshot = (await joinLecturer(teacher, room)).state;
  assert.equal(snapshot.questionMessages[0].author, "Anonymous Student");
  assert.equal(snapshot.questionMessages[0].anonymous, true);
  assert.equal(snapshot.messages[0].anonymous, false);
  assert.equal(snapshot.messages[0].author, joined.name);
  assert.equal(snapshot.questionMessages[1].anonymous, false);
});

test("lecturer-only poll actions and single-vote enforcement", async () => {
  const room = code();
  const teacher = await client();
  const student = await client();
  await joinLecturer(teacher, room);
  await joinStudent(student, room);
  assert.equal((await emit(student, "poll:create", { question: "Pick", options: ["A", "B"] })).ok, false);
  assert.equal((await emit(teacher, "poll:create", { question: "Pick", options: ["A"] })).ok, false);
  assert.equal((await emit(teacher, "poll:create", { question: "Pick", options: ["A", "B"] })).ok, true);
  const poll = (await joinLecturer(teacher, room)).state.poll;
  assert.equal((await emit(student, "poll:vote", { pollId: poll.id, optionIndex: 99 })).ok, false);
  assert.equal((await emit(student, "poll:vote", { pollId: poll.id, optionIndex: 0 })).ok, true);
  assert.equal((await emit(student, "poll:vote", { pollId: poll.id, optionIndex: 1 })).ok, false);
  assert.equal((await emit(student, "poll:close")).ok, false);
  assert.equal((await emit(teacher, "poll:close")).ok, true);
  assert.equal((await emit(student, "poll:vote", { pollId: poll.id, optionIndex: 1 })).ok, false);
  const finalPoll = (await joinLecturer(teacher, room)).state.poll;
  assert.equal(finalPoll.totalVotes, 1);
  assert.equal(finalPoll.active, false);
});
