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

## 6. Risk-based priorities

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

## 7. Acceptance criteria

1. `npm test` exits successfully with zero failed tests.
2. `npm run build` exits successfully with no JSX or bundling errors.
3. All high-priority workflows have a documented verification method, even when manual.
4. New defects receive regression tests when practical.
5. Tests must not require a live Gemini API key or alter production data.

Passing the automated tests **does not prove the whole application is bug-free or secure**. It confirms only the scenarios covered by the assertions.

## 8. Known limitations

- No browser-based end-to-end tests or automated mobile-layout checks yet.
- No automated Gemini integration tests or recording/assignment upload tests yet.
- Attendance workflows have limited authorization coverage and need full lifecycle tests.
- The prototype uses in-memory lecture state; tests do not verify durable persistence or production-grade authentication.
- Anonymous Q&A masks the displayed sender identity; it is not a guarantee of anonymity against server operators or all metadata.

## 9. Maintenance

Run tests and the frontend build before committing or merging changes. Update the test inventory when adding features, and record any failing case with expected behavior, actual behavior, and reproduction steps. Keep test inputs independent and avoid external-network dependencies.
