# LectureHub — Testing Strategy

## 1. Purpose

This document describes how LectureHub is tested, which functionality is covered, and which risks require further verification. The objective is to detect regressions in the React/Vite frontend, Express HTTP API, Socket.IO real-time interactions, and integrations for attendance, assignments, and AI-generated lecture summaries.

## 2. Test environment and tools

- **Runtime:** Node.js compatible with the project's Vite and server dependencies (Node.js 20.19+ or 22.12+).
- **Test runner:** Built-in `node:test` with `node:assert/strict`.
- **HTTP integration:** Native `fetch`, against an Express server bound to an ephemeral localhost port.
- **Real-time integration:** `socket.io-client`, connecting to a local Socket.IO server over WebSocket.
- **Frontend build check:** `npm run build` invokes Vite and catches JSX/bundling errors.
- **File-processing tests:** Temporary text files and ZIP archive fixtures for validating assignment content processing, archive restrictions, and processing limits.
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

Individual test files can also be executed independently. For example:

```bash
node --test tests/assignment-content.test.js
node --test tests/attendance.integration.test.js
```

## 4. Automated test inventory

| File | Test category | Test count | Verified behavior |
| --- | --- | --- | --- |
| `tests/bidi.test.js` | Unit | 3 | Hebrew/English document direction, block direction, and Latin token isolation |
| `tests/server.integration.test.js` | HTTP integration | 4 | Health endpoint, roster response, malformed lecture codes for assignment listing, and attendance-export role restriction |
| `tests/realtime.integration.test.js` | Socket.IO integration | 5 | Lecture join validation, student roster identity checks, chat preconditions, empty messages, Q&A/general chat separation, student-only Q&A anonymity, lecturer-only poll creation/closure, voting validation, and duplicate-vote rejection |
| `tests/assignment-content.test.js` | File-processing tests | 17 | Readable source files, extensionless and custom text files, BOM-marked UTF-16, empty and whitespace-only files, binary and oversized text rejection, ZIP project structure, file exclusions, path traversal, duplicate paths, empty and binary-only archives, archive limits, and corrupt ZIP rejection |
| `tests/archive-boundaries.test.js` | File-processing boundary tests | 4 | Encrypted ZIP entry rejection, declared expanded size above 100 MiB including excluded entries, acceptance of exactly 1 MiB of readable text, and invalid UTF-8 rejection |
| `tests/assignments.integration.test.js` | HTTP integration | 4 | Assignment creation, listing, duplicate ID rejection, deletion with associated notes and saved review fixtures, role restrictions, identifier validation, and lecture isolation |
| `tests/assignment-validation.integration.test.js` | HTTP integration | 5 | Saved review history scoped to the supplied roster identity, newest-first ten-review limit, role restrictions, missing submission files, incorrect upload fields, invalid identities, nonexistent assignments, recording validation, and missing Gemini API configuration |
| `tests/attendance.integration.test.js` | HTTP and Socket.IO integration | 5 | Photo upload and retrieval, coordinate validation, duplicate tags, role-aware views, manual attendance management, photo replacement and removal, saved attendance statuses, CSV responses, historical editing, reopening and closing, and invalid requests |
| `tests/lecture-isolation.integration.test.js` | Socket.IO integration | 2 | Chat and poll isolation between lecture rooms, participant counts, room switching, and disconnect handling |
| **Total** | | **49** | |

Each test uses assertions against observable behavior. Real-time tests create distinct lecture codes to avoid cross-test state contamination and disconnect sockets after execution.

File-processing tests use temporary fixtures rather than actual student submissions. Attendance and assignment integration tests use isolated test data to avoid modifying existing lecture records.

### Latest automated test execution

The following results were obtained on 30 November 2026 in the developer's local Fedora environment using the `npm test` command.

| Metric | Result |
| --- | --- |
| Test command | `node --test tests/*.test.js` |
| Test files | 9 |
| Total tests | 49 |
| Passed | 49 |
| Failed | 0 |
| Cancelled | 0 |
| Skipped | 0 |
| Todo | 0 |
| Execution time | 1061.417702 ms |
| Pass rate | 100% |

The original three test files contain 12 tests. The six additional test files introduce 37 tests, bringing the total to 49 automated tests.

All 49 tests completed successfully during the reported execution.

These results establish that the tested scenarios passed. They do not establish complete code coverage, comprehensive security, or correctness of every application workflow.

A new frontend production build result was not supplied as part of this test execution.

## 5. Test levels

### 5.1 Unit tests

Test deterministic functions without network or external services. Current automated coverage includes:

- Hebrew and English document direction detection.
- Mixed-language block direction.
- Latin token isolation within bidirectional text.
- Readable text and programming source file processing.
- Text encoding validation.
- Empty, whitespace-only, binary, and oversized file rejection.
- ZIP archive content processing.
- Archive path validation and processing limits.

Further normalization and pure data transformation tests remain desirable.

### 5.2 HTTP API integration tests

Exercise real Express routes with valid, invalid, and unauthorized requests. Verify response status, JSON structure, and access restrictions.

Current automated coverage includes:

- Service health checks.
- Student roster retrieval.
- Lecture and assignment identifier validation.
- Assignment creation, listing, and deletion.
- Assignment-related notes and saved review fixture deletion.
- Lecturer-only assignment management.
- Saved assignment review retrieval.
- Invalid assignment submission requests.
- Recording upload request validation.
- Missing Gemini API configuration.
- Attendance photograph management.
- Attendance history persistence and editing.
- Attendance export responses and role restrictions.

Successful AI-backed uploads, additional persistence scenarios, and complete export-content assertions remain planned.

### 5.3 Socket.IO integration tests

Connect real clients to a test server. Check lecture joins, message routing, anonymous posting rules, poll lifecycle, and server acknowledgments.

Current automated coverage includes:

- Lecture joining and student roster validation.
- Chat preconditions and empty message rejection.
- Separation of Messages and Questions & Suggestions.
- Student-only anonymous Q&A.
- Lecturer-only poll actions.
- Vote validation and connection-scoped duplicate-vote rejection.
- Attendance coordinate validation.
- Duplicate attendance marking.
- Manual attendance management.
- Role-aware attendance views.
- Chat and poll isolation between lecture rooms.
- Participant count updates when switching rooms or disconnecting.

Reconnection behavior and additional multi-client delivery assertions remain planned.

### 5.4 Frontend and end-to-end tests

Add browser-driven tests, for example using Playwright, to validate lecturer and student workflows through the actual user interface.

Planned scenarios include:

- Joining and leaving lecture sessions.
- Switching between communication channels.
- Creating, voting in, and closing polls.
- Uploading attendance photographs and marking attendance.
- Navigating attendance history.
- Creating and deleting assignments.
- Selecting and submitting supported assignment files.
- Uploading ZIP projects.
- Displaying AI-generated assignment reviews.
- Displaying recording processing states and lecture summaries.
- Responsive desktop and mobile layouts.
- Mobile navigation and logout.
- Hebrew and English text presentation.
- Accessibility and keyboard navigation.

These browser-based tests are **not currently automated**.

The Vite production build provides a compilation and bundling check, but it is not a substitute for browser-based functional testing.

### 5.5 AI and file-processing tests

Mock Gemini responses to test success, timeouts, malformed outputs, retry behavior, and failure reporting without incurring API costs or introducing nondeterministic results.

The current automated suite verifies the following file-processing behavior:

- Acceptance of readable Java and C source files.
- Acceptance of extensionless text files, such as Makefiles.
- Acceptance of readable files with custom extensions.
- Acceptance of BOM-marked UTF-16 text.
- Rejection of invalid UTF-8 rather than silently replacing invalid bytes.
- Rejection of empty and whitespace-only submissions.
- Rejection of binary files submitted as text.
- Rejection of oversized readable text.
- Acceptance of exactly 1 MiB of readable text.
- Preservation of ZIP project paths and readable source contents.
- Exclusion of binaries, symbolic links, dependency directories, Git metadata, and tested sensitive file entries.
- Rejection of ZIP path traversal.
- Rejection of duplicate archive paths.
- Rejection of encrypted ZIP entries.
- Rejection of empty and binary-only archives.
- Rejection of archives exceeding the readable-text limit.
- Rejection of archives exceeding the 3,000-entry limit.
- Rejection of archives declaring an expanded size above 100 MiB, including excluded entries.
- Rejection of corrupt ZIP archives.

The HTTP integration tests also verify rejected submission requests, unsupported recording formats, and missing Gemini API configuration.

The following AI-related scenarios remain planned:

- Successful assignment review generation from PDF submissions.
- Successful assignment review generation from readable text and source files.
- Successful project-wide review generation from ZIP submissions.
- Successful lecture recording analysis.
- Structured AI response parsing and normalization.
- Malformed or incomplete AI responses.
- Gemini service failures and timeouts.
- Model fallback and retry behavior.
- Shared assignment note extraction.
- Concurrent assignment review processing.
- Assignment deletion protection during active reviews.
- Temporary file cleanup following successful and failed AI processing.

Successful Gemini generation and mocked response handling are **not currently automated**.

Direct file-processing tests do not establish successful end-to-end AI submission processing.

## 6. Class-level testing strategy and design traceability

The classes below are **logical domain entities** from [`Class_Sequence_Diagrams.md`](Class_Sequence_Diagrams.md), not necessarily separate JavaScript `class` declarations.

Tests verify their responsibilities through observable state, HTTP endpoints, Socket.IO events, and isolated helpers where available.

The following coverage classifications are used:

- **Partial:** Some of the entity's responsibilities are covered by automated tests, but additional scenarios remain unverified.
- **Planned:** No direct automated coverage is currently documented for the entity.

The statuses below reflect the 49-test execution reported on 30 November 2026.

These classifications describe functional test coverage and do not represent measured line, branch, or function coverage.

### 6.1 Class-to-test coverage matrix

| Logical class | Key behaviors and proposed test cases | Current automated coverage | Test level / location |
| --- | --- | --- | --- |
| `Lecture` | Validate lecture code; create or retrieve session; isolate lecture rooms; build role-aware snapshots; broadcast updates; cap message and recording history | **Partial** — lecture code validation, joining, and chat/poll room isolation | Socket.IO: `realtime.integration.test.js`, `lecture-isolation.integration.test.js`; history limits planned |
| `Participant` | Join/leave; enforce role-dependent actions; associate student identity; track connection-specific poll vote; clean up on disconnect | **Partial** — joining, roster identity validation, role checks, duplicate voting, room switching, and disconnect counts | Socket.IO: `realtime.integration.test.js`, `lecture-isolation.integration.test.js`; reconnection planned |
| `Student` | Validate roster ID and associated name; reject unknown identities; protect student-specific information | **Partial** — roster identity validation, attendance visibility, and review lookup scoped to the supplied roster ID | HTTP and Socket.IO: `attendance.integration.test.js`, `assignment-validation.integration.test.js`, `realtime.integration.test.js`; secure identity verification is not established |
| `StudentRoster` | Load roster; return expected fields; resolve known IDs; reject nonexistent IDs and malformed data | **Partial** — roster endpoint and identity validation | HTTP: `server.integration.test.js`; Socket.IO: `realtime.integration.test.js`; malformed roster data tests planned |
| `Message` | Reject empty content; normalize `kind` and `chatChannel`; separate `qa` and `messages`; allow anonymous student Q&A only; cap history; verify delivery to peers | **Partial** — validation, channel separation, anonymity, and lecture isolation | Socket.IO: `realtime.integration.test.js`, `lecture-isolation.integration.test.js`; history-limit and additional multi-client delivery tests planned |
| `Poll` | Validate question/options; create and close as lecturer; accept valid student vote; reject invalid, duplicate, and closed-poll votes; reset totals on replacement | **Partial** — authorization, vote validation, duplicate-vote rejection, and lecture isolation | Socket.IO: `realtime.integration.test.js`, `lecture-isolation.integration.test.js`; additional lifecycle and multi-client tally tests planned |
| `AttendanceSession` | Start photo session; tag/untag; manually mark/remove; save and reopen dates; prevent unsafe transitions; broadcast role-aware updates | **Partial** — photo lifecycle, attendance marking, manual management, saving, reopening, and closing historical sessions | HTTP and Socket.IO: `attendance.integration.test.js` |
| `AttendancePhoto` | Validate MIME type/size; serve correct image; replace photo and clear old pins; clear in-memory image on save | **Partial** — upload/retrieval, invalid MIME rejection, replacement/removal, and clearing on save | HTTP: `attendance.integration.test.js`; upload size boundary tests planned |
| `AttendanceRecord` | Validate student identity and normalized coordinates (0–1); reject duplicate tags; distinguish manual/photo methods; restrict student views to own record | **Partial** — coordinate validation, duplicate tags, manual/photo marks, and role-aware views | Socket.IO: `attendance.integration.test.js` |
| `SavedAttendance` | Persist dated snapshot; load saved dates; edit/reopen; handle malformed or missing history; export correct CSV | **Partial** — JSON persistence, historical editing/reopening, CSV responses, and export permissions | HTTP: `attendance.integration.test.js`, `server.integration.test.js`; restart recovery and malformed history tests planned |
| `SavedStudentStatus` | Record correct present/absent status per roster member; preserve student IDs; reflect edits in saved snapshots and exports | **Partial** — saved roster length, present/absent statuses, and historical edits | HTTP: `attendance.integration.test.js`; complete CSV row assertions planned |
| `Recording` | Validate upload; transition `uploaded` → `processing` → `completed`/`failed`; retry failures; remove successful temporary files; omit internal `filePath` from snapshots | **Partial** — invalid formats, missing files, role restrictions, unknown retry IDs, and missing API key | HTTP: `assignment-validation.integration.test.js`; successful processing and mocked retry tests planned |
| `LectureSummary` | Parse and expose overview, key points, definitions, sections, and study points; handle missing or malformed AI output | **Planned** | Unit tests with mocked Gemini responses |
| `Definition` | Validate term/definition fields and reject or handle incomplete entries in generated summaries | **Planned** | Summary parser and normalization unit tests |
| `Section` | Validate timestamp, title, and summary; preserve section order; handle invalid timestamps or incomplete sections | **Planned** | Summary parser and normalization unit tests |
| `Assignment` | Validate ID/title/instructions; create and persist metadata; list by lecture; enforce lecturer-only creation and deletion; update submission counters; delete associated data; reject deletion during active reviews | **Partial** — creation, listing, duplicate ID rejection, deletion with associated fixtures, role and identifier validation, and lecture isolation | HTTP: `assignments.integration.test.js`, `server.integration.test.js`; concurrent deletion and submission counter tests planned |
| `AssignmentSubmission` | Validate roster student and supported PDF, readable text/source file, or ZIP project; reject invalid/oversized uploads; associate correct assignment; clean temporary files | **Partial** — text and ZIP content validation, archive restrictions and limits, missing/wrong upload fields, invalid identities, and nonexistent assignments | `assignment-content.test.js`, `archive-boundaries.test.js`, `assignment-validation.integration.test.js`; successful AI-backed PDF/text/ZIP submissions and cleanup planned |
| `AssignmentReview` | Return student-specific feedback; scope review retrieval to the appropriate assignment and student; derive non-identifying shared notes; serialize concurrent updates; handle Gemini failures | **Partial** — saved review fixtures, newest-first ten-review limit, lookup scoped to supplied roster identity, role restrictions, and missing API key | HTTP: `assignment-validation.integration.test.js`; mocked generation, shared-note extraction, and concurrency tests planned |

#### Class-level coverage summary

| Coverage status | Number of logical classes |
| --- | --- |
| Partial | 15 |
| Planned | 3 |
| Total | 18 |

The three logical classes without direct automated coverage are:

- `LectureSummary`
- `Definition`
- `Section`

These entities depend primarily on generated AI responses and require additional tests using mocked Gemini output.

The remaining 15 logical classes have partial automated coverage. This does not imply that every responsibility or interaction associated with those classes has been verified.

### 6.2 Class relationships and invariants

Beyond testing individual entities, verify the relationships shown in the class diagram:

1. **Lecture–Participant–StudentRoster:** A student connection resolves to a valid roster identity, and one lecture's participants or state cannot leak into another lecture. Lecture joining, identity validation, chat/poll isolation, and participant lifecycle behavior are covered by the current tests.

2. **Lecture–Message–Poll:** Messages remain in their intended channels; creating a new poll should reset its voting state without changing chat history. Channel separation, anonymity, role restrictions, voting validation, and lecture isolation are covered. Additional poll lifecycle and message history assertions remain planned.

3. **AttendanceSession–AttendancePhoto–AttendanceRecord:** Tags reference the current photo, use valid coordinates, and must not expose other students' named attendance records in student snapshots. Coordinate validation, duplicate tags, role-aware views, manual marking, and photo replacement behavior are covered.

4. **AttendanceSession–SavedAttendance–SavedStudentStatus:** Saving converts current marks into one present/absent status per roster student, writes the attendance record to local JSON storage, and supports CSV export. Persistence to disk, saved roster statuses, historical editing, and CSV responses are tested. Restart recovery and complete CSV contents remain planned.

5. **Recording–LectureSummary–Definition–Section:** A completed recording should expose a well-formed structured summary. Failures should not falsely report completion or expose internal file paths. Recording request validation and missing AI configuration are tested, but successful summary generation and normalization remain planned.

6. **Assignment–AssignmentSubmission–AssignmentReview:** A review should belong to the correct assignment and student. Saved review retrieval is scoped to the supplied roster identity under the prototype's role model. Shared notes should contain only generalized information. Assignment deletion should remove associated records and be blocked during active reviews. ZIP processing should preserve readable source paths and contents while excluding unsupported or sensitive entries. Assignment deletion, saved review retrieval, and file-processing behavior are tested; successful review generation, shared-note extraction, and concurrent deletion protection remain unverified.

### 6.3 Test design and isolation

- Use **table-driven unit tests** for validation, normalization, summary fields, attendance statuses, and coordinate boundaries where these behaviors are exposed as pure functions.
- Use **real Socket.IO clients** for role restrictions, multi-client broadcasts, room isolation, and connection-scoped vote behavior.
- Use **HTTP requests and temporary directories** for photo, recording, attendance-history, and assignment persistence tests.
- Use temporary text and ZIP fixtures for assignment-content processing and archive boundary tests.
- Restore environment settings and remove temporary test files after execution.
- Use distinct lecture codes to avoid interference between integration tests and existing lecture records.
- **Mock Gemini** for deterministic success, malformed-response, timeout, retry, and failure scenarios. Do not rely on live credentials in continuous integration.
- Assert both **positive and negative** behavior, especially authorization, data visibility, and invalid file handling.
- Test prototype role restrictions as implemented, without claiming production-grade authentication or protection against impersonation.
- Verify archive restrictions without executing uploaded programming source files or binaries.
- Map new tests to the logical class and related sequence diagram. When an entity changes, update this matrix and its coverage status.

### 6.4 Suggested implementation order

The following order prioritizes the remaining coverage gaps after the successful execution of the current 49-test suite:

1. **Assignment classes:** `Assignment`, `AssignmentSubmission`, `AssignmentReview` — mocked successful PDF/text/ZIP reviews, shared notes, concurrent review processing, deletion protection, submission counters, and temporary file cleanup.

2. **Recording and summary classes:** `Recording`, `LectureSummary`, `Definition`, `Section` — mocked AI output, structured response normalization, processing state transitions, failure handling, retries, fallback models, and file cleanup.

3. **Attendance classes:** `AttendanceSession`, `AttendancePhoto`, `AttendanceRecord`, `SavedAttendance`, `SavedStudentStatus` — remaining upload size boundaries, restart recovery, malformed history handling, and complete CSV contents.

4. **Existing real-time classes:** `Lecture`, `Participant`, `Student`, `StudentRoster`, `Message`, `Poll` — message history limits, reconnection behavior, additional poll lifecycle cases, and multi-client assertions.

5. **Frontend:** Browser-driven lecturer and student workflows, responsive desktop/mobile layouts, navigation, and accessibility.

---

## 7. Risk-based priorities

| Priority | Area | Important scenarios |
| --- | --- | --- |
| High | Roles and permissions | Students cannot perform lecturer-only actions; requests that fail prototype role checks are rejected |
| High | Chat and anonymity | Messages stay in their channels; only student Q&A can be anonymous; empty messages are rejected |
| High | Attendance | Correct student/photo mapping, duplicate marks, manual corrections, historical editing, exports, and history permissions |
| High | Assignment management | Correct assignment creation, listing, deletion, associated record cleanup, and lecture isolation |
| High | Uploads | Invalid content, missing files, unsupported formats, oversized uploads, and cleanup after failure |
| High | ZIP archive processing | Path traversal, encrypted entries, duplicate paths, excluded files, 1 MiB readable-text limit, 100 MiB expanded-size limit, and 3,000-entry limit |
| High | Assignment concurrency | Serialize reviews, prevent deletion while reviews are active, and preserve consistent notes and metadata |
| High | AI integration | Gemini errors, retries, fallback models, successful generation, and invalid or empty generated content |
| Medium | Polls | Validation, vote counting, duplicate votes, closed polls, and multiple clients |
| Medium | Session management | Room switching, disconnects, reconnections, and participant count accuracy |
| Medium | Frontend | RTL/LTR rendering, responsive controls, navigation, upload feedback, and accessibility |
| Later | Performance | Concurrent clients, high message volumes, large files, memory growth, and sustained server operation |

Risk priorities reflect the potential impact of defects, not whether an area already has automated coverage.

High-priority areas should continue to receive regression tests even when their currently implemented tests pass.

## 8. Acceptance criteria

1. `npm test` exits successfully with zero failed tests.
2. `npm run build` exits successfully with no JSX or bundling errors.
3. All high-priority workflows have a documented verification method, even when manual.
4. New defects receive regression tests when practical.
5. Tests must not require a live Gemini API key or alter production data.

The latest reported automated test execution satisfies criterion 1:

- Total tests: 49.
- Passed: 49.
- Failed: 0.
- Cancelled: 0.
- Skipped: 0.
- Todo: 0.
- Pass rate: 100%.
- Execution time: approximately 1.061 seconds.

Criterion 2 has not been reverified in the supplied execution output. The remaining criteria are ongoing testing requirements.

Passing the automated tests **does not prove the whole application is bug-free or secure**. It confirms only the scenarios covered by the assertions.

A 100% test pass rate must not be interpreted as 100% source code coverage.

## 9. Known limitations

- No browser-based end-to-end tests or automated mobile-layout checks are currently implemented.
- No automated successful Gemini generation, response normalization, fallback/retry, or complete AI-backed recording and assignment submission workflow tests are currently implemented.
- AI request rejection and missing API configuration are tested, but successful responses from Gemini are not verified by the current automated suite.
- Concurrent assignment reviews and deletion protection during active reviews remain unverified.
- Generated shared-note quality, submission counter updates after successful reviews, and successful upload cleanup require further testing.
- Attendance lifecycle and local JSON persistence are covered, but restart recovery, malformed history handling, complete CSV row validation, and additional upload size boundaries remain planned.
- Successful PDF submission processing through the complete AI review workflow remains unverified.
- Archive tests cover specific validation rules and processing limits, but do not establish protection against every possible malicious archive or sensitive-file disclosure.
- The prototype uses in-memory lecture state. Tests do not establish durable persistence of active lecture sessions, chat messages, polls, or recording summaries.
- Prototype role and roster-ID checks are not production-grade authentication. Review lookup tests do not prove protection against identity impersonation.
- Anonymous Q&A masks the displayed sender identity; it is not a guarantee of anonymity against server operators or all metadata.
- No measured line, branch, or function coverage report is currently available. The 100% pass rate refers only to the 49 executed automated tests.
- No dedicated load, stress, or long-duration performance tests are currently implemented.
- The latest frontend production build was not reverified as part of the supplied automated test execution.

## 10. Maintenance

Run tests and the frontend build before committing or merging changes.

```bash
npm test
npm run build
```

Update the test inventory and class-level coverage matrix when adding or modifying features.

When a defect is discovered, record:

- The affected feature or logical entity.
- The expected behavior.
- The actual behavior.
- Steps required to reproduce the issue.
- Relevant error messages or logs.
- The regression test added to verify the correction, where practical.

Keep test inputs independent, use temporary fixtures, and avoid external-network dependencies.

When modifying assignment submission processing, verify both supported file formats and rejection of invalid content, including archive restrictions and processing limits.

When modifying attendance management, verify role-aware visibility, current session behavior, historical records, and persistence.

When modifying AI integration, use mocked responses to verify success and failure handling without requiring live Gemini credentials.

Record the results of subsequent automated test executions, including the total number of tests, passed and failed tests, skipped tests, and execution duration.

Maintain consistency between this testing strategy and the project's related documentation:

- [`README.md`](README.md)
- [`SRS.md`](SRS.md)
- [`SOW.md`](SOW.md)
- [`Main_Use_Cases.md`](Main_Use_Cases.md)
- [`Main_Software_Components.md`](Main_Software_Components.md)
- [`Class_Sequence_Diagrams.md`](Class_Sequence_Diagrams.md)
- [`Technical_Tools_Report.md`](Technical_Tools_Report.md)

The current verified baseline consists of 49 successfully executed automated tests across nine test files. Future changes should preserve existing verified behavior while expanding coverage of the remaining untested workflows.