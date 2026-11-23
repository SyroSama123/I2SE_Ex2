# LectureHub — Testing Strategy

## 1. Purpose

This document describes how LectureHub is tested, which functionality is covered, and which risks require further verification. The objective is to detect regressions in the React/Vite frontend, Express HTTP API, Socket.IO real-time interactions, and integrations for attendance, assignments, and AI-generated lecture summaries.

## 2. Test environment and tools

- **Runtime:** Node.js compatible with the project's Vite and server dependencies (Node.js 20.19+ or 22.12+).
- **Test runner:** Built-in `node:test` with `node:assert/strict`.
- **HTTP integration:** Native `fetch`, against an Express server bound to an ephemeral localhost port.
- **Real-time integration:** `socket.io-client`, connecting to a local Socket.IO server over WebSocket.
- **Frontend build check:** `npm run build` invokes Vite and catches JSX/bundling errors.
- **External AI:** Gemini calls must be mocked for repeatable automated tests; live AI evaluation is a separate, manually controlled exercise.

## 3. Setup and execution

From the repository root:

```bash
npm install
npm install --prefix server
npm install --prefix client
npm test
npm run build
```

Run tests continuously while editing:

```bash
npm run test:watch
```

The tests start their own HTTP server on an available local port. Do not depend on a manually running LectureHub server. No Gemini API key is required for the current automated tests.

## 4. Automated test inventory

| File | Test category | Verified behavior |
| --- | --- | --- |
| `tests/bidi.test.js` | Unit | Hebrew/English document direction, block direction, Latin token isolation |
| `tests/server.integration.test.js` | HTTP integration | Health endpoint, roster response, malformed lecture codes for assignment listing, attendance-export role restriction |
| `tests/realtime.integration.test.js` | Socket.IO integration | Lecture join validation, student roster identity checks, chat preconditions, empty messages, Q&A/general chat separation, student-only Q&A anonymity, lecturer-only poll creation/closure, voting validation and duplicate-vote rejection |

Each test uses assertions against observable behavior. Real-time tests create distinct random lecture codes to avoid cross-test state contamination and disconnect sockets after execution.

## 5. Test levels

### 5.1 Unit tests

Test deterministic functions without network or external services. Prioritize text direction helpers, input normalization, validation rules, and pure data transformations.

### 5.2 HTTP API integration tests

Exercise real Express routes with valid, invalid, and unauthorized requests. Verify response status, JSON structure, and access restrictions. Extend this category to assignment uploads, recording uploads, attendance history, and data exports.

### 5.3 Socket.IO integration tests

Connect real clients to a test server. Check lecture joins, message routing, anonymous posting rules, poll lifecycle, and server acknowledgments. Extend coverage to live event delivery, reconnection, and attendance state updates.

### 5.4 Frontend and end-to-end tests

Add browser-driven tests (for example, Playwright) to validate lecturer/student workflows, responsive layouts, mobile navigation, chat channel switching, file selection, and accessibility. These are **not currently automated**.

### 5.5 AI and file-processing tests

Mock Gemini responses to test success, timeouts, malformed outputs, retry behavior, and failure reporting without incurring API costs or introducing nondeterministic results. Test allowed/disallowed MIME types and size limits for recordings and assignment submissions. These are **not currently automated**.

## 6. Class-level testing strategy and design traceability

The classes below are **logical domain entities** from [`Class_Sequence_Diagrams.md`](Class_Sequence_Diagrams.md), not necessarily separate JavaScript `class` declarations. Tests should verify their responsibilities through observable state, HTTP endpoints, Socket.IO events, and isolated helpers where available. **Partial** means that only some listed behavior is currently tested; **Planned** means no automated coverage is documented in the current test inventory. The statuses below describe the documented baseline, not a fresh execution of the suite.

### 6.1 Class-to-test coverage matrix

| Logical class | Key behaviors and proposed test cases | Current automated coverage | Test level / location |
| --- | --- | --- | --- |
| `Lecture` | Validate lecture code; create or retrieve session; isolate lecture rooms; build role-aware snapshots; broadcast updates; cap message and recording history | **Partial** — code validation and joining | Socket.IO integration (`realtime.integration.test.js`); additional snapshot and lifecycle tests planned |
| `Participant` | Join/leave; enforce role-dependent actions; associate student identity; track connection-specific poll vote; clean up on disconnect | **Partial** — joining, identity validation, role checks, duplicate vote | Socket.IO integration (`realtime.integration.test.js`); disconnect/reconnect tests planned |
| `Student` | Validate roster ID and associated name; reject unknown identities; protect student-specific information | **Partial** — roster identity checks | HTTP and Socket.IO integration; privacy tests planned |
| `StudentRoster` | Load roster; return expected fields; resolve known IDs; reject nonexistent IDs and malformed data | **Partial** — roster endpoint and identity validation | HTTP (`server.integration.test.js`), Socket.IO (`realtime.integration.test.js`); malformed-data tests planned |
| `Message` | Reject empty content; normalize `kind` and `chatChannel`; separate `qa` and `messages`; allow anonymous student Q&A only; cap history; verify delivery to peers | **Partial** — validation, channel separation, anonymity | Socket.IO (`realtime.integration.test.js`); history-limit and multi-client delivery tests planned |
| `Poll` | Validate question/options; create and close as lecturer; accept valid student vote; reject invalid, duplicate, and closed-poll votes; reset totals on replacement | **Partial** — authorization, vote validation, duplicate rejection | Socket.IO (`realtime.integration.test.js`); lifecycle and multi-client tally tests planned |
| `AttendanceSession` | Start photo session; tag/untag; manually mark/remove; save and reopen dates; prevent unsafe transitions; broadcast role-aware updates | **Planned** — only related export authorization is currently tested | HTTP and Socket.IO integration; lifecycle tests |
| `AttendancePhoto` | Validate MIME type/size; serve correct image; replace photo and clear old pins; clear in-memory image on save | **Planned** | HTTP integration with test image fixtures |
| `AttendanceRecord` | Validate student identity and normalized coordinates (0–1); reject duplicate tags; distinguish manual/photo methods; restrict student views to own record | **Planned** | Socket.IO integration and privacy assertions |
| `SavedAttendance` | Persist dated snapshot; load saved dates; edit/reopen; handle malformed or missing history; export correct CSV | **Planned** — export authorization only, not persistence or content | HTTP integration with isolated temporary data directory |
| `SavedStudentStatus` | Record correct present/absent status per roster member; preserve student IDs; reflect edits in saved snapshots and exports | **Planned** | Data transformation/unit tests and HTTP integration |
| `Recording` | Validate upload; transition `uploaded` → `processing` → `completed`/`failed`; retry failures; remove successful temp file; omit internal `filePath` from snapshots | **Planned** | HTTP integration and mocked processor/Gemini tests |
| `LectureSummary` | Parse and expose overview, key points, definitions, sections, study points; handle missing/malformed AI output | **Planned** | Unit tests with mocked Gemini responses |
| `Definition` | Validate term/definition fields and reject or handle incomplete entries in generated summaries | **Planned** | Summary parser/normalization unit tests |
| `Section` | Validate timestamp, title, summary; preserve section order; handle invalid timestamps or incomplete sections | **Planned** | Summary parser/normalization unit tests |
| `Assignment` | Validate ID/title/instructions; create and persist metadata; list by lecture; enforce lecturer-only creation; update submission counters | **Partial** — malformed lecture-code handling for listing only | HTTP (`server.integration.test.js`); CRUD and persistence tests planned |
| `AssignmentSubmission` | Validate roster student and supported PDF/TXT/Markdown file; reject invalid/oversized uploads; associate correct assignment; clean temporary files | **Planned** | HTTP integration with upload fixtures |
| `AssignmentReview` | Return private feedback; isolate per-student reviews; derive non-identifying shared notes; serialize concurrent updates; handle Gemini failures | **Planned** | Mocked AI tests, HTTP integration, concurrency tests |

### 6.2 Class relationships and invariants

Beyond testing individual entities, verify the relationships shown in the class diagram:

1. **Lecture–Participant–StudentRoster:** A student connection resolves to a valid roster identity, and one lecture's participants or state cannot leak into another lecture.
2. **Lecture–Message–Poll:** Messages remain in their intended channels; creating a new poll resets its voting state without changing chat history.
3. **AttendanceSession–AttendancePhoto–AttendanceRecord:** Tags reference the current photo, use valid coordinates, and cannot expose other students' named records in student snapshots.
4. **AttendanceSession–SavedAttendance–SavedStudentStatus:** Saving converts current marks into one present/absent status per roster student, survives a fresh server process, and supports correct CSV export.
5. **Recording–LectureSummary–Definition–Section:** A completed recording exposes a well-formed structured summary; failures do not falsely report completion and do not leak internal file paths.
6. **Assignment–AssignmentSubmission–AssignmentReview:** A review belongs to the correct assignment and student; private reviews never appear in another student's responses; shared notes contain only generalized information.

### 6.3 Test design and isolation

- Use **table-driven unit tests** for validation, normalization, summary fields, attendance statuses, and coordinate boundaries where these behaviors are exposed as pure functions.
- Use **real Socket.IO clients** for role restrictions, multi-client broadcasts, room isolation, and connection-scoped vote behavior.
- Use **HTTP requests and temporary directories** for photo, recording, attendance-history, and assignment persistence tests. Restore environment settings and remove test files after each test.
- **Mock Gemini** for deterministic success, malformed-response, timeout, retry, and failure scenarios; do not rely on live credentials in CI.
- Assert both **positive and negative** behavior, especially authorization and data visibility. Prototype role checks should be tested as implemented, without claiming secure authentication.
- Map new tests to the logical class and related sequence diagram. When an entity changes, update this matrix and its coverage status.

### 6.4 Suggested implementation order

1. **Attendance classes:** `AttendanceSession`, `AttendancePhoto`, `AttendanceRecord`, `SavedAttendance`, `SavedStudentStatus` — privacy, state transitions, persistence, and export.
2. **Assignment classes:** `Assignment`, `AssignmentSubmission`, `AssignmentReview` — upload validation, per-student isolation, shared notes, and concurrency.
3. **Recording and summary classes:** `Recording`, `LectureSummary`, `Definition`, `Section` — mocked AI output, failure/retry, and file cleanup.
4. **Existing real-time classes:** `Lecture`, `Participant`, `Student`, `StudentRoster`, `Message`, `Poll` — expand edge cases, cross-room isolation, reconnection, and multi-client assertions.

---

## 7. Risk-based priorities

| Priority | Area | Important scenarios |
| --- | --- | --- |
| High | Roles and permissions | Students cannot perform lecturer-only actions; unauthorized API requests fail |
| High | Chat and anonymity | Messages stay in their channels; only student Q&A can be anonymous; empty messages are rejected |
| High | Attendance | Correct student/photo mapping; duplicate marks, edits, exports, and history permissions |
| High | Uploads | Invalid MIME types, oversized files, missing files, cleanup after failure |
| Medium | Polls | Validation, vote counting, duplicate votes, closed polls, multiple clients |
| Medium | AI integration | Gemini errors, retries, fallback models, invalid or empty generated content |
| Medium | Frontend | RTL/LTR rendering, responsive controls, navigation, upload feedback |
| Later | Performance | Concurrent clients, high message volumes, large files, memory growth |

## 8. Acceptance criteria

1. `npm test` exits successfully with zero failed tests.
2. `npm run build` exits successfully with no JSX or bundling errors.
3. All high-priority workflows have a documented verification method, even when manual.
4. New defects receive regression tests when practical.
5. Tests must not require a live Gemini API key or alter production data.

Passing the automated tests **does not prove the whole application is bug-free or secure**. It confirms only the scenarios covered by the assertions.

## 9. Known limitations

- No browser-based end-to-end tests or automated mobile-layout checks yet.
- No automated Gemini integration tests or recording/assignment upload tests yet.
- Attendance workflows have limited authorization coverage and need full lifecycle tests.
- The prototype uses in-memory lecture state; tests do not verify durable persistence or production-grade authentication.
- Anonymous Q&A masks the displayed sender identity; it is not a guarantee of anonymity against server operators or all metadata.

## 10. Maintenance

Run tests and the frontend build before committing or merging changes. Update the test inventory and class-level coverage matrix when adding features, and record any failing case with expected behavior, actual behavior, and reproduction steps. Keep test inputs independent and avoid external-network dependencies.