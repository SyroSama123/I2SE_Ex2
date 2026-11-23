import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { httpServer } from "../server/index.js";

let baseUrl;

before(async () => {
  await new Promise((resolve, reject) => {
    httpServer.once("error", reject);
    httpServer.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
});

after(async () => {
  await new Promise((resolve) => httpServer.close(resolve));
});

test("GET /health reports the service as healthy", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, service: "lecturehub" });
});

test("GET /api/students returns roster entries with expected fields", async () => {
  const response = await fetch(`${baseUrl}/api/students`);
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.ok(Array.isArray(data.students));
  assert.ok(data.students.length > 0);
  for (const student of data.students) {
    assert.ok(student.id);
    assert.ok(student.name);
    assert.ok(student.firstName);
    assert.ok(student.lastName);
  }
});

test("assignment listing rejects malformed lecture codes", async () => {
  const response = await fetch(`${baseUrl}/api/lectures/%20/assignments`);
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /invalid lecture code/i);
});

test("attendance export is protected from non-lecturer requests", async () => {
  const response = await fetch(`${baseUrl}/api/lectures/TEST-ROOM/attendance/export`);
  assert.equal(response.status, 403);
  assert.match((await response.json()).error, /only lecturers/i);
});
