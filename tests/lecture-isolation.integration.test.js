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

test("lecture snapshots isolate chat and polls across rooms", async () => {
  const a=code(), b=code(), teacher=await client(), other=await client();
  await joinLecturer(teacher,a); await joinLecturer(other,b);
  assert.equal((await emit(teacher,"chat:send",{body:"Only room A"})).ok,true);
  assert.equal((await emit(teacher,"poll:create",{question:"Pick",options:["A","B"]})).ok,true);
  const state=(await joinLecturer(other,b)).state;
  assert.deepEqual(state.messages,[]); assert.deepEqual(state.questionMessages,[]); assert.equal(state.poll,null);
  assert.equal((await joinLecturer(teacher,a)).state.messages[0].body,"Only room A");
});
test("switching rooms and disconnecting updates participant counts",async()=>{
  const a=code(),b=code(),teacher=await client(),student=await client();
  await joinLecturer(teacher,a); assert.equal((await joinStudent(student,a)).state.participants,2);
  const switched=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error("No participant update")),3000);teacher.on("lecture:state",function listener(state){if(state.participants===1){clearTimeout(timer);teacher.off("lecture:state",listener);resolve(state);}});});
  await joinStudent(student,b); await switched;
  await joinStudent(student,a);
  const disconnected=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error("No disconnect update")),3000);teacher.on("lecture:state",function listener(state){if(state.participants===1){clearTimeout(timer);teacher.off("lecture:state",listener);resolve(state);}});});
  student.disconnect(); await disconnected;
});
