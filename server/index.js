
import "dotenv/config";

import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { randomUUID } from "node:crypto";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const app = express();

// Course roster used for student sign-in and attendance, sorted by last name, then first name.
const hebrewCollator = new Intl.Collator("he");

const roster = JSON.parse(
  fs.readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "data", "students.json"),
    "utf8"
  )
).map((student) => ({
  ...student,
  name: `${student.firstName} ${student.lastName}`.trim(),
})).sort(
  (a, b) =>
    hebrewCollator.compare(a.lastName, b.lastName) ||
    hebrewCollator.compare(a.firstName, b.firstName)
);

const rosterById = new Map(roster.map((student) => [student.id, student]));

// Development default: allow devices on the same LAN to connect.
// Set CLIENT_ORIGIN to a comma-separated allowlist before deployment.
const allowedOrigins = process.env.CLIENT_ORIGIN
  ?.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOrigin = allowedOrigins?.length ? allowedOrigins : true;

app.use(
  cors({
    origin: corsOrigin,
    // Lets the client read the CSV export's filename.
    exposedHeaders: ["Content-Disposition"],
  })
);

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "lecturehub" });
});

// Public roster for the student sign-in dropdown (names only).
app.get("/api/students", (_req, res) => {
  res.json({
    students: roster.map(({ id, name, firstName, lastName }) => ({
      id,
      name,
      firstName,
      lastName,
    })),
  });
});

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"],
  },
});

// Prototype-only in-memory state.
// Replace with persistent storage before production.
const lectures = new Map();
const participants = new Map();

// Primary Gemini model and fallback models.
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

const GEMINI_FALLBACK_MODELS = [
  "gemini-3.6-flash",
  "gemini-3.5-flash",
];

// Retry delays after all models have failed.
const GEMINI_RETRY_DELAYS = [5000, 15000, 30000];

const RETRYABLE_GEMINI_STATUSES = new Set([
  429, 500, 502, 503, 504,
]);

const MAX_RECORDING_SIZE = 500 * 1024 * 1024;
const MAX_FILE_PROCESSING_TIME = 5 * 60 * 1000;

const uploadDirectory = path.join(os.tmpdir(), "lecturehub-recordings");

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedMimeTypes = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
  "audio/ogg",
  "audio/flac",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/mpeg",
  "video/x-msvideo",
]);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDirectory);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).slice(0, 12);
    callback(null, `${randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_RECORDING_SIZE,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(new Error("Unsupported recording format."));
    }

    callback(null, true);
  },
});

// Attendance photos of the lecture hall.
const MAX_PHOTO_SIZE = 20 * 1024 * 1024;

const photoDirectory = path.join(os.tmpdir(), "lecturehub-attendance");

fs.mkdirSync(photoDirectory, { recursive: true });

const allowedPhotoTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const photoUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      callback(null, photoDirectory);
    },
    filename: (_req, file, callback) => {
      const extension = path.extname(file.originalname).slice(0, 12);
      callback(null, `${randomUUID()}${extension}`);
    },
  }),
  limits: {
    fileSize: MAX_PHOTO_SIZE,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!allowedPhotoTypes.has(file.mimetype)) {
      return callback(
        new Error("Unsupported image format. Use JPEG, PNG, WebP or GIF.")
      );
    }

    callback(null, true);
  },
});

function clean(value, max = 500) {
  return typeof value === "string"
    ? value.trim().slice(0, max)
    : "";
}

function getLecture(code) {
  if (!lectures.has(code)) {
    lectures.set(code, {
      messages: [],
      poll: null,
      votes: new Map(),
      recordings: [],
      attendance: {
        // { id, filename, mimeType, filePath, uploadedAt }
        photo: null,
        // studentId -> { studentId, method, x, y, markedAt, markedBy }
        records: new Map(),
      },
    });
  }

  return lectures.get(code);
}

function roomCount(code) {
  return io.sockets.adapter.rooms.get(code)?.size ?? 0;
}

// Lecturers see every record with names. A student only sees their own record
// (and pin) plus the overall count; other students' pins are never sent.
function attendanceView(code, viewer) {
  const { photo, records } = getLecture(code).attendance;

  const view = {
    photo: photo
      ? {
          id: photo.id,
          url: `/api/lectures/${encodeURIComponent(code)}/attendance/photo/${photo.id}`,
          uploadedAt: photo.uploadedAt,
        }
      : null,
    presentCount: records.size,
    rosterSize: roster.length,
  };

  if (viewer?.role === "Lecturer") {
    view.records = [...records.values()].map((record) => ({
      ...record,
      name: rosterById.get(record.studentId)?.name ?? "Unknown",
    }));
  } else {
    view.mine = (viewer?.studentId && records.get(viewer.studentId)) || null;
  }

  return view;
}

function snapshot(code, viewer) {
  const lecture = getLecture(code);

  return {
    messages: lecture.messages,
    poll: lecture.poll
      ? {
          ...lecture.poll,
          votes: lecture.poll.options.map(
            (_, index) => lecture.votes.get(index) ?? 0
          ),
          totalVotes: [...lecture.votes.values()].reduce(
            (total, votes) => total + votes,
            0
          ),
        }
      : null,
    participants: roomCount(code),

    // Never expose internal server file paths to clients.
    recordings: lecture.recordings.map(
      ({ filePath, ...recording }) => recording
    ),

    attendance: attendanceView(code, viewer),
  };
}

// Broadcast the latest lecture state to every connected participant.
// The snapshot is role-aware, so each socket gets its own view.
function broadcastState(code) {
  const room = io.sockets.adapter.rooms.get(code);

  if (!room) return;

  for (const id of room) {
    const peer = io.sockets.sockets.get(id);

    if (peer) {
      peer.emit("lecture:state", snapshot(code, peer.data));
    }
  }
}

// Only lecturers should upload recordings or attendance photos.
// This is prototype-level authorization, not secure authentication.
function requireLecturer(req, res, next) {
  if (req.headers["x-user-role"] !== "Lecturer") {
    return res.status(403).json({
      error: "Only lecturers can perform this action.",
    });
  }

  const code = clean(req.params.code, 24).toUpperCase();

  if (!/^[A-Z0-9-]{3,24}$/.test(code)) {
    return res.status(400).json({
      error: "Invalid lecture code.",
    });
  }

  req.lectureCode = code;

  next();
}

function requireGemini(_req, res, next) {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error: "Gemini API is not configured on the server.",
    });
  }

  next();
}

function photoUploadMiddleware(req, res, next) {
  photoUpload.single("photo")(req, res, (error) => {
    if (!error) {
      return next();
    }

    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

    return res.status(status).json({
      error:
        error.code === "LIMIT_FILE_SIZE"
          ? "Photo exceeds the 20 MB upload limit."
          : error.message || "Photo upload failed.",
    });
  });
}

function uploadMiddleware(req, res, next) {
  upload.single("recording")(req, res, (error) => {
    if (!error) {
      return next();
    }

    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

    return res.status(status).json({
      error:
        error.code === "LIMIT_FILE_SIZE"
          ? "Recording exceeds the 500 MB upload limit."
          : error.message || "Recording upload failed.",
    });
  });
}

function normalizeSummary(data) {
  if (!data || typeof data !== "object") {
    throw new Error("Gemini returned an invalid summary.");
  }

  if (typeof data.overview !== "string" || !data.overview.trim()) {
    throw new Error("The generated summary is missing its overview.");
  }

  return {
    overview: clean(data.overview, 5000),

    keyPoints: Array.isArray(data.keyPoints)
      ? data.keyPoints
          .filter((item) => typeof item === "string")
          .map((item) => clean(item, 1000))
          .slice(0, 30)
      : [],

    definitions: Array.isArray(data.definitions)
      ? data.definitions.slice(0, 30).map((item) => ({
          term: clean(item.term, 150),
          definition: clean(item.definition, 1000),
        }))
      : [],

    sections: Array.isArray(data.sections)
      ? data.sections.slice(0, 50).map((item) => ({
          timestamp: clean(item.timestamp, 30),
          title: clean(item.title, 200),
          summary: clean(item.summary, 1000),
        }))
      : [],

    studyPoints: Array.isArray(data.studyPoints)
      ? data.studyPoints
          .filter((item) => typeof item === "string")
          .map((item) => clean(item, 1000))
          .slice(0, 30)
      : [],
  };
}

function getGeminiErrorStatus(error) {
  return Number(error?.status ?? error?.code);
}

function isRetryableGeminiError(error) {
  return RETRYABLE_GEMINI_STATUSES.has(
    getGeminiErrorStatus(error)
  );
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// Wait until Gemini finishes processing the uploaded media.
async function waitForGeminiFile(ai, file) {
  const start = Date.now();
  let currentFile = file;

  while (
    currentFile.state &&
    currentFile.state.toString() !== "ACTIVE"
  ) {
    if (currentFile.state.toString() === "FAILED") {
      throw new Error("Gemini could not process the uploaded recording.");
    }

    if (Date.now() - start > MAX_FILE_PROCESSING_TIME) {
      throw new Error("Gemini file processing timed out.");
    }

    await sleep(5000);

    currentFile = await ai.files.get({
      name: file.name,
    });
  }

  return currentFile;
}

// Try all configured models before waiting and retrying.
// Each round uses the primary model followed by its fallbacks.
async function generateWithFallback(ai, request) {
  const models = [
    ...new Set([GEMINI_MODEL, ...GEMINI_FALLBACK_MODELS]),
  ];

  let lastError;

  for (let attempt = 0; attempt <= GEMINI_RETRY_DELAYS.length; attempt++) {
    console.log(
      `[Gemini] Generation attempt ${attempt + 1}/${GEMINI_RETRY_DELAYS.length + 1}`
    );

    for (const model of models) {
      try {
        console.log(`[Gemini] Generating summary with ${model}...`);

        const response = await ai.models.generateContent({
          ...request,
          model,
        });

        console.log(
          `[Gemini] Successfully generated summary using ${model}.`
        );

        return response;
      } catch (error) {
        lastError = error;

        const status = getGeminiErrorStatus(error);

        if (!isRetryableGeminiError(error)) {
          throw error;
        }

        console.warn(
          `[Gemini] ${model} returned HTTP ${status}.`
        );
      }
    }

    // All models failed during this attempt.
    if (attempt < GEMINI_RETRY_DELAYS.length) {
      const delay = GEMINI_RETRY_DELAYS[attempt];

      console.warn(
        `[Gemini] All models failed. Retrying in ${delay / 1000} seconds...`
      );

      await sleep(delay);
    }
  }

  console.error(
    "[Gemini] All models and retry attempts have failed."
  );

  throw lastError;
}

async function generateLectureSummary(filePath, mimeType) {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  let uploadedFile;

  try {
    // Upload the recording to Gemini's Files API.
    uploadedFile = await ai.files.upload({
      file: filePath,
      config: {
        mimeType,
      },
    });

    // Wait until Gemini has finished processing the media.
    const readyFile = await waitForGeminiFile(ai, uploadedFile);

    const prompt = `
You are an expert university lecture assistant.

Analyze the attached lecture recording and produce a comprehensive,
accurate study summary.

Pay special attention to the lecturer's explanations, examples,
definitions, important concepts, and conclusions.

Return ONLY valid JSON with this exact structure:

{
  "overview": "A clear overview of the lecture.",
  "keyPoints": [
    "An important concept explained in the lecture."
  ],
  "definitions": [
    {
      "term": "Technical term",
      "definition": "Its explanation."
    }
  ],
  "sections": [
    {
      "timestamp": "00:05:30",
      "title": "Section title",
      "summary": "What is discussed in this section."
    }
  ],
  "studyPoints": [
    "Something students should review or understand."
  ]
}

Requirements:
- Write the summary in the language spoken in the recording.
- Do not invent information that is not present in the recording.
- Include timestamps for sections whenever they can be identified.
- Use timestamps in HH:MM:SS format.
- Organize the sections chronologically.
- Include important examples and explanations.
- If a category has no relevant information, return an empty array.
- Do not invent assignments or deadlines.
`;

    const request = {
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              fileData: {
                fileUri: readyFile.uri,
                mimeType: readyFile.mimeType,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    };

    const response = await generateWithFallback(ai, request);

    const responseText = response.text?.trim();

    if (!responseText) {
      throw new Error("Gemini returned an empty response.");
    }

    const summaryData = JSON.parse(responseText);

    return normalizeSummary(summaryData);
  } finally {
    // Remove the temporary Gemini file when processing finishes.
    if (uploadedFile?.name) {
      try {
        await ai.files.delete({
          name: uploadedFile.name,
        });
      } catch (error) {
        console.error("Could not delete Gemini file:", error.message);
      }
    }
  }
}

// Process a recording in the background.
// Keep the local recording if processing fails so it can be retried.
async function processRecording(code, recording) {
  try {
    recording.status = "processing";
    recording.error = null;

    broadcastState(code);

    const summary = await generateLectureSummary(
      recording.filePath,
      recording.mimeType
    );

    recording.summary = summary;
    recording.status = "completed";
    recording.error = null;
    recording.completedAt = new Date().toISOString();

    // Processing succeeded, so the original local file is no longer needed.
    try {
      await fs.promises.unlink(recording.filePath);
    } catch (error) {
      console.error(
        "Could not delete local recording:",
        error.message
      );
    }

    recording.filePath = null;

    console.log(
      `[Recording] Successfully processed "${recording.filename}".`
    );
  } catch (error) {
    console.error("Recording processing failed:", error);

    recording.status = "failed";
    recording.error =
      "The recording could not be processed. You can retry processing without uploading it again.";

    // Deliberately preserve recording.filePath for a future retry.
  } finally {
    broadcastState(code);
  }
}

// Upload a lecture recording.
// Field name expected by the frontend: "recording".
app.post(
  "/api/lectures/:code/recordings",
  requireLecturer,
  requireGemini,
  uploadMiddleware,
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        error: "Please select a recording to upload.",
      });
    }

    const code = req.lectureCode;
    const lecture = getLecture(code);

    const recording = {
      id: randomUUID(),
      filename: clean(path.basename(req.file.originalname), 200),
      mimeType: req.file.mimetype,
      size: req.file.size,
      status: "uploaded",
      summary: null,
      error: null,
      createdAt: new Date().toISOString(),

      // Internal property. snapshot() removes it before broadcasting.
      filePath: req.file.path,
    };

    lecture.recordings.push(recording);

    // Keep the prototype's in-memory recording history bounded.
    const removedRecordings = lecture.recordings.splice(
      0,
      Math.max(0, lecture.recordings.length - 20)
    );

    // Clean up any local files belonging to removed recordings.
    for (const removed of removedRecordings) {
      if (removed.filePath) {
        fs.promises.unlink(removed.filePath).catch(() => {});
      }
    }

    broadcastState(code);

    // Return immediately; Gemini processing happens asynchronously.
    res.status(202).json({
      ok: true,
      recording: snapshot(code).recordings.find(
        (item) => item.id === recording.id
      ),
    });

    processRecording(code, recording);
  }
);

// Retry a previously failed recording without uploading it again.
app.post(
  "/api/lectures/:code/recordings/:recordingId/retry",
  requireLecturer,
  requireGemini,
  (req, res) => {
    const code = req.lectureCode;
    const lecture = getLecture(code);

    const recording = lecture.recordings.find(
      (item) => item.id === req.params.recordingId
    );

    if (!recording) {
      return res.status(404).json({
        error: "Recording not found.",
      });
    }

    if (recording.status === "processing") {
      return res.status(409).json({
        error: "This recording is already being processed.",
      });
    }

    if (recording.status === "completed") {
      return res.status(409).json({
        error: "This recording has already been processed.",
      });
    }

    if (
      !recording.filePath ||
      !fs.existsSync(recording.filePath)
    ) {
      return res.status(410).json({
        error:
          "The original recording is no longer available. Please upload it again.",
      });
    }

    recording.status = "uploaded";
    recording.error = null;

    broadcastState(code);

    res.status(202).json({
      ok: true,
      message: "Recording processing has been restarted.",
    });

    processRecording(code, recording);
  }
);

// Upload (or replace) the lecture hall photo used for attendance.
// Field name expected by the frontend: "photo".
app.post(
  "/api/lectures/:code/attendance/photo",
  requireLecturer,
  photoUploadMiddleware,
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        error: "Please select a photo to upload.",
      });
    }

    const code = req.lectureCode;
    const { attendance } = getLecture(code);

    clearPhoto(attendance);

    attendance.photo = {
      id: randomUUID(),
      filename: clean(path.basename(req.file.originalname), 200),
      mimeType: req.file.mimetype,
      filePath: req.file.path,
      uploadedAt: new Date().toISOString(),
    };

    broadcastState(code);

    res.status(201).json({ ok: true });
  }
);

// Delete the current hall photo.
app.delete(
  "/api/lectures/:code/attendance/photo",
  requireLecturer,
  (req, res) => {
    const code = req.lectureCode;
    const { attendance } = getLecture(code);

    if (!attendance.photo) {
      return res.status(404).json({ error: "There is no photo to delete." });
    }

    clearPhoto(attendance);

    broadcastState(code);

    res.json({ ok: true });
  }
);

// Quote a CSV field. Values starting with =, +, - or @ are prefixed with '
// so spreadsheet apps don't evaluate them as formulas.
function csvField(value) {
  let text = String(value ?? "");

  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

// Download the attendance list (every roster student, present or absent).
// Includes email addresses, so it is lecturer-only.
app.get(
  "/api/lectures/:code/attendance/export",
  requireLecturer,
  (req, res) => {
    const code = req.lectureCode;
    const records = lectures.get(code)?.attendance.records ?? new Map();

    const rows = [
      ["Last name", "First name", "Email", "Status"],
      ...roster.map((student) => [
        student.lastName,
        student.firstName,
        student.email ?? "",
        records.has(student.id) ? "Present" : "Absent",
      ]),
    ];

    const date = new Date().toISOString().slice(0, 10);

    // The BOM makes Excel open the file as UTF-8, so Hebrew names display correctly.
    const csv =
      "﻿" + rows.map((row) => row.map(csvField).join(",")).join("\r\n") + "\r\n";

    res.set("Content-Type", "text/csv; charset=utf-8");
    res.set(
      "Content-Disposition",
      `attachment; filename="attendance-${code}-${date}.csv"`
    );
    res.set("Cache-Control", "no-store");
    res.send(csv);
  }
);

// Remove the current photo file and the pins placed on it. The pins'
// coordinates only make sense on that photo; manual marks are kept.
function clearPhoto(attendance) {
  if (attendance.photo?.filePath) {
    fs.promises.unlink(attendance.photo.filePath).catch(() => {});
  }

  attendance.photo = null;

  for (const [studentId, record] of attendance.records) {
    if (record.method === "photo") {
      attendance.records.delete(studentId);
    }
  }
}

// Serve the current attendance photo. The photo id is an unguessable UUID.
app.get("/api/lectures/:code/attendance/photo/:photoId", (req, res) => {
  const code = clean(req.params.code, 24).toUpperCase();
  const photo = lectures.get(code)?.attendance.photo;

  if (!photo || photo.id !== req.params.photoId) {
    return res.status(404).json({ error: "Photo not found." });
  }

  res.type(photo.mimeType);
  res.set("Cache-Control", "private, max-age=86400");
  res.sendFile(photo.filePath);
});

function inUnitRange(value) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
  );
}

io.on("connection", (socket) => {
  socket.on("lecture:join", ({ code, name, role, studentId } = {}, ack = () => {}) => {
    code = clean(code, 24).toUpperCase();
    role = role === "Lecturer" ? "Lecturer" : "Student";

    if (!/^[A-Z0-9-]{3,24}$/.test(code)) {
      return ack({
        ok: false,
        error: "Enter a lecture code (3–24 letters/numbers).",
      });
    }

    let student = null;

    if (role === "Student") {
      student = rosterById.get(clean(studentId, 16));

      if (!student) {
        return ack({
          ok: false,
          error: "Select your name from the student list.",
        });
      }

      name = student.name;
    } else {
      name = clean(name, 40);

      if (!name) {
        return ack({ ok: false, error: "Enter your name." });
      }
    }

    // Remove the participant from their previous lecture, if applicable.
    const previousCode = socket.data.lectureCode;

    if (previousCode) {
      socket.leave(previousCode);
      participants.delete(socket.id);
      broadcastState(previousCode);
    }

    socket.join(code);

    socket.data.lectureCode = code;
    socket.data.name = name;
    socket.data.role = role;
    socket.data.studentId = student?.id ?? null;
    socket.data.votedPollId = null;

    participants.set(socket.id, { code, name });

    ack({
      ok: true,
      name,
      state: snapshot(code, socket.data),
    });

    broadcastState(code);
  });

  // A student tags themselves on the hall photo (once).
  socket.on("attendance:tag", ({ photoId, x, y } = {}, ack = () => {}) => {
    const code = socket.data.lectureCode;
    const studentId = socket.data.studentId;

    if (!code || socket.data.role !== "Student" || !studentId) {
      return ack({ ok: false, error: "Only students can tag themselves." });
    }

    const { attendance } = getLecture(code);

    if (!attendance.photo || attendance.photo.id !== photoId) {
      return ack({
        ok: false,
        error: "The lecture photo has changed. Please try again.",
      });
    }

    if (!inUnitRange(x) || !inUnitRange(y)) {
      return ack({ ok: false, error: "Invalid position on the photo." });
    }

    // One pin per student. To re-tag, the existing pin must be removed first.
    if (attendance.records.has(studentId)) {
      return ack({
        ok: false,
        error: "You're already marked present for this lecture.",
      });
    }

    attendance.records.set(studentId, {
      studentId,
      method: "photo",
      x,
      y,
      markedAt: new Date().toISOString(),
      markedBy: "Student",
    });

    broadcastState(code);

    ack({ ok: true });
  });

  // A student removes their own tag.
  socket.on("attendance:untag", (_payload, ack = () => {}) => {
    const code = socket.data.lectureCode;
    const studentId = socket.data.studentId;

    if (!code || !studentId) {
      return ack({ ok: false, error: "Join a lecture first." });
    }

    const { records } = getLecture(code).attendance;

    if (records.get(studentId)?.method !== "photo") {
      return ack({ ok: false, error: "You have no tag on the photo." });
    }

    records.delete(studentId);

    broadcastState(code);

    ack({ ok: true });
  });

  // Lecturer marks a student present without a pin.
  socket.on("attendance:mark", ({ studentId } = {}, ack = () => {}) => {
    const code = socket.data.lectureCode;

    if (!code || socket.data.role !== "Lecturer") {
      return ack({ ok: false, error: "Only lecturers can edit attendance." });
    }

    studentId = clean(studentId, 16);

    if (!rosterById.has(studentId)) {
      return ack({ ok: false, error: "Unknown student." });
    }

    const { records } = getLecture(code).attendance;

    if (records.has(studentId)) {
      return ack({
        ok: false,
        error: "This student is already marked present.",
      });
    }

    records.set(studentId, {
      studentId,
      method: "manual",
      x: null,
      y: null,
      markedAt: new Date().toISOString(),
      markedBy: "Lecturer",
    });

    broadcastState(code);

    ack({ ok: true });
  });

  // Lecturer removes a student's attendance (their pin or a manual mark).
  socket.on("attendance:remove", ({ studentId } = {}, ack = () => {}) => {
    const code = socket.data.lectureCode;

    if (!code || socket.data.role !== "Lecturer") {
      return ack({ ok: false, error: "Only lecturers can edit attendance." });
    }

    const { records } = getLecture(code).attendance;

    if (!records.delete(clean(studentId, 16))) {
      return ack({
        ok: false,
        error: "This student is not marked present.",
      });
    }

    broadcastState(code);

    ack({ ok: true });
  });

  socket.on("chat:send", ({ kind, body } = {}, ack = () => {}) => {
    const code = socket.data.lectureCode;

    if (!code) {
      return ack({ ok: false, error: "Join a lecture first." });
    }

    body = clean(body, 1000);

    if (!body) {
      return ack({ ok: false, error: "Message cannot be empty." });
    }

    if (!["question", "suggestion", "message"].includes(kind)) {
      kind = "message";
    }

    const item = {
      id: randomUUID(),
      author: socket.data.name,
      role: socket.data.role,
      kind,
      body,
      createdAt: new Date().toISOString(),
    };

    const lecture = getLecture(code);

    lecture.messages.push(item);
    lecture.messages = lecture.messages.slice(-300);

    io.to(code).emit("chat:new", item);

    ack({ ok: true });
  });

  socket.on("poll:create", ({ question, options } = {}, ack = () => {}) => {
    const code = socket.data.lectureCode;

    if (!code || socket.data.role !== "Lecturer") {
      return ack({
        ok: false,
        error: "Only lecturers can create polls.",
      });
    }

    question = clean(question, 240);

    options = Array.isArray(options)
      ? options
          .map((option) => clean(option, 100))
          .filter(Boolean)
          .slice(0, 8)
      : [];

    if (!question || options.length < 2) {
      return ack({
        ok: false,
        error: "A question and at least two options are required.",
      });
    }

    const lecture = getLecture(code);

    lecture.poll = {
      id: randomUUID(),
      question,
      options,
      active: true,
      createdAt: new Date().toISOString(),
    };

    lecture.votes = new Map();

    for (const [id, participant] of participants) {
      if (participant.code === code) {
        const peer = io.sockets.sockets.get(id);

        if (peer) {
          peer.data.votedPollId = null;
        }
      }
    }

    broadcastState(code);

    ack({ ok: true });
  });

  socket.on("poll:vote", ({ pollId, optionIndex } = {}, ack = () => {}) => {
    const code = socket.data.lectureCode;

    if (!code) {
      return ack({ ok: false, error: "Join a lecture first." });
    }

    const lecture = getLecture(code);
    const poll = lecture.poll;

    if (!poll || !poll.active || poll.id !== pollId) {
      return ack({
        ok: false,
        error: "This poll is no longer active.",
      });
    }

    if (socket.data.role !== "Student") {
      return ack({
        ok: false,
        error: "Only students can vote.",
      });
    }

    if (socket.data.votedPollId === poll.id) {
      return ack({
        ok: false,
        error: "You have already voted.",
      });
    }

    if (
      !Number.isInteger(optionIndex) ||
      optionIndex < 0 ||
      optionIndex >= poll.options.length
    ) {
      return ack({
        ok: false,
        error: "Invalid option.",
      });
    }

    lecture.votes.set(
      optionIndex,
      (lecture.votes.get(optionIndex) ?? 0) + 1
    );

    socket.data.votedPollId = poll.id;

    broadcastState(code);

    ack({ ok: true });
  });

  socket.on("poll:close", (_payload, ack = () => {}) => {
    const code = socket.data.lectureCode;

    if (!code || socket.data.role !== "Lecturer") {
      return ack({
        ok: false,
        error: "Only lecturers can close polls.",
      });
    }

    const lecture = getLecture(code);

    if (!lecture.poll) {
      return ack({ ok: false, error: "No poll exists." });
    }

    lecture.poll.active = false;

    broadcastState(code);

    ack({ ok: true });
  });

  socket.on("disconnect", () => {
    const participant = participants.get(socket.id);

    participants.delete(socket.id);

    if (participant) {
      broadcastState(participant.code);
    }
  });
});

const PORT = Number(process.env.PORT || 4000);

httpServer.listen(PORT, () => {
  console.log(`LectureHub server listening on http://localhost:${PORT}`);
});
