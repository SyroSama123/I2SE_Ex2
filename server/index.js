import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { randomUUID } from "node:crypto";

const app = express();
// Development default: allow the phone/browser on the same LAN to reach the API.
// Set CLIENT_ORIGIN to an explicit comma-separated allowlist before deployment.
const allowedOrigins = process.env.CLIENT_ORIGIN?.split(",").map(x => x.trim());
app.use(cors({ origin: allowedOrigins?.length ? allowedOrigins : true }));
app.get("/health", (_req, res) => res.json({ ok: true, service: "lecturehub" }));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: allowedOrigins?.length ? allowedOrigins : true, methods: ["GET", "POST"] }
});

// Prototype-only in-memory state. Replace with PostgreSQL before production.
const lectures = new Map();
const participants = new Map();

function clean(value, max = 500) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function getLecture(code) {
  if (!lectures.has(code)) lectures.set(code, { messages: [], poll: null, votes: new Map() });
  return lectures.get(code);
}
function roomCount(code) {
  return io.sockets.adapter.rooms.get(code)?.size ?? 0;
}
function snapshot(code) {
  const lecture = getLecture(code);
  return {
    messages: lecture.messages,
    poll: lecture.poll ? {
      ...lecture.poll,
      votes: lecture.poll.options.map((_, i) => lecture.votes.get(i) ?? 0),
      totalVotes: [...lecture.votes.values()].reduce((a, b) => a + b, 0)
    } : null,
    participants: roomCount(code)
  };
}
function broadcastState(code) {
  io.to(code).emit("lecture:state", snapshot(code));
}

io.on("connection", (socket) => {
  socket.on("lecture:join", ({ code, name, role } = {}, ack = () => {}) => {
    code = clean(code, 24).toUpperCase();
    name = clean(name, 40);
    role = role === "Lecturer" ? "Lecturer" : "Student";
    if (!/^[A-Z0-9-]{3,24}$/.test(code) || !name) {
      return ack({ ok: false, error: "Enter a name and a lecture code (3–24 letters/numbers)." });
    }
    if (socket.data.lectureCode) socket.leave(socket.data.lectureCode);
    socket.join(code);
    socket.data.lectureCode = code;
    socket.data.name = name;
    socket.data.role = role;
    socket.data.votedPollId = null;
    participants.set(socket.id, { code, name });
    ack({ ok: true, state: snapshot(code) });
    broadcastState(code);
  });

  socket.on("chat:send", ({ kind, body } = {}, ack = () => {}) => {
    const code = socket.data.lectureCode;
    if (!code) return ack({ ok: false, error: "Join a lecture first." });
    body = clean(body, 1000);
    if (!body) return ack({ ok: false, error: "Message cannot be empty." });
    if (!["question", "suggestion", "message"].includes(kind)) kind = "message";
    const item = {
      id: randomUUID(), author: socket.data.name, role: socket.data.role,
      kind, body, createdAt: new Date().toISOString()
    };
    const lecture = getLecture(code);
    lecture.messages.push(item);
    lecture.messages = lecture.messages.slice(-300);
    io.to(code).emit("chat:new", item);
    ack({ ok: true });
  });

  socket.on("poll:create", ({ question, options } = {}, ack = () => {}) => {
    const code = socket.data.lectureCode;
    if (!code || socket.data.role !== "Lecturer") return ack({ ok: false, error: "Only lecturers can create polls." });
    question = clean(question, 240);
    options = Array.isArray(options) ? options.map(x => clean(x, 100)).filter(Boolean).slice(0, 8) : [];
    if (!question || options.length < 2) return ack({ ok: false, error: "A question and at least two options are required." });
    const lecture = getLecture(code);
    lecture.poll = { id: randomUUID(), question, options, active: true, createdAt: new Date().toISOString() };
    lecture.votes = new Map();
    for (const [id, p] of participants) {
      if (p.code === code) {
        const peer = io.sockets.sockets.get(id);
        if (peer) peer.data.votedPollId = null;
      }
    }
    broadcastState(code);
    ack({ ok: true });
  });

  socket.on("poll:vote", ({ pollId, optionIndex } = {}, ack = () => {}) => {
    const code = socket.data.lectureCode;
    if (!code) return ack({ ok: false, error: "Join a lecture first." });
    const lecture = getLecture(code);
    const poll = lecture.poll;
    if (!poll || !poll.active || poll.id !== pollId) return ack({ ok: false, error: "This poll is no longer active." });
    if (socket.data.role !== "Student") return ack({ ok: false, error: "Only students can vote." });
    if (socket.data.votedPollId === poll.id) return ack({ ok: false, error: "You have already voted." });
    if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= poll.options.length) return ack({ ok: false, error: "Invalid option." });
    lecture.votes.set(optionIndex, (lecture.votes.get(optionIndex) ?? 0) + 1);
    socket.data.votedPollId = poll.id;
    broadcastState(code);
    ack({ ok: true });
  });

  socket.on("poll:close", (_payload, ack = () => {}) => {
    const code = socket.data.lectureCode;
    if (!code || socket.data.role !== "Lecturer") return ack({ ok: false, error: "Only lecturers can close polls." });
    const lecture = getLecture(code);
    if (!lecture.poll) return ack({ ok: false, error: "No poll exists." });
    lecture.poll.active = false;
    broadcastState(code);
    ack({ ok: true });
  });

  socket.on("disconnect", () => {
    const p = participants.get(socket.id);
    participants.delete(socket.id);
    if (p) broadcastState(p.code);
  });
});

const PORT = Number(process.env.PORT || 4000);
httpServer.listen(PORT, () => console.log(`LectureHub server listening on http://localhost:${PORT}`));
