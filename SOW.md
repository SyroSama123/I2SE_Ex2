# Scope of Work – LectureHub

## 1. Project Overview

LectureHub is a web-based application designed to improve interaction, engagement, attendance management, and access to learning resources during academic lectures. It provides lecturers and students with a shared environment for real-time communication, interactive polls, photo-based attendance, assignment workflows, and AI-assisted learning.

The application is accessible through modern desktop and mobile web browsers without requiring a dedicated native application. Its current implementation is a university software engineering prototype rather than a production learning management system.

## 2. Functional Scope

### 2.1 User Access and Lecture Sessions

- Support two participant roles: **Lecturer** and **Student**.
- Allow lecturers to enter a display name and lecture code to join a session.
- Allow students to select their identity from a course roster and enter a lecture code.
- Validate lecture codes and student selections before joining.
- Allow participants to leave a lecture and return to the joining interface.
- Display connected participant information and update it as connections change.

**Limitation:** Roles and identities use prototype-level validation; the application does not provide secure account authentication.

### 2.2 Real-Time Communication

- Provide two separate lecture-specific communication channels:
  - **Messages:** General conversation between participants.
  - **Questions & Suggestions:** A combined channel for questions and suggestions.
- Deliver messages to connected participants in real time through Socket.IO.
- Display message content, relevant category, sender label, and time information.
- Allow students to submit questions or suggestions **anonymously** in the Questions & Suggestions channel.
- Display anonymous posts as **Anonymous Student** to other participants.
- Prevent anonymous posting in the general Messages channel.
- Validate messages on the backend, including rejecting empty content.

**Limitation:** Anonymous posting hides the displayed identity from participants; it does not constitute a guarantee of anonymity from the server or its operators.

### 2.3 Interactive Polls

- Allow lecturers to create polls containing a question and multiple answer options.
- Display active polls to students in the same lecture.
- Allow students to vote; show results to lecturers throughout voting and to students after voting or poll closure.
- Prevent repeated votes from the same socket connection in a poll.
- Allow lecturers to close polls and prevent additional voting.
- Synchronize poll changes across connected clients.

### 2.4 Photo-Based Attendance Management

- Allow lecturers to upload, replace, or remove a lecture-hall photograph.
- Allow students to select their approximate position on the photograph and submit an attendance record.
- Display a student's attendance status and the relevant attendance overview.
- Allow lecturers to view attendance markers and associated student names.
- Allow lecturers to manually mark students present and remove or correct records.
- Support saving attendance sessions and reopening attendance history by date.
- Allow lecturers to export attendance information as CSV.
- Apply server-side validation and role restrictions to attendance operations.

**Limitation:** Selecting a position in a photograph is a self-reported attendance mechanism. It does **not** independently verify identity, location, or physical presence in the classroom.

### 2.5 Lecture Recording and AI Summarization

- Allow lecturers to upload supported audio or video recordings.
- Receive and validate uploads through the backend.
- Process recordings through Google's Gemini API.
- Generate structured lecture summaries, potentially including an overview, key points, definitions, topic sections, and study points.
- Display processing status and errors.
- Allow participants to access completed summaries through the lecture interface.
- Support retry behavior where the implementation and availability of the original recording permit it.
- Clean up temporary recording files as appropriate to the processing workflow.

**Limitation:** AI-generated content can be incomplete or inaccurate, and processing depends on an external service.

### 2.6 Assignment Management and AI Review

- Allow lecturers to create, list, download shared notes for, and permanently delete lecture assignments after confirmation; reject deletion while a review is queued or running.
- Allow students to access available assignments and submit PDFs, readable text/source files, or ZIP projects through the application.
- Provide an AI-assisted review workflow for submitted assignments using Gemini.
- Present generated feedback to the relevant users.
- Support access to available submission and review history within the implemented assignment workflow.
- Validate relevant requests, lecture identifiers, and uploaded content.

PDFs up to 10 MiB are sent inline; larger PDFs use the Gemini Files API with upload retries. Other standalone files are decoded as text regardless of source extension; ZIP files are converted to a JSON manifest of paths/statuses and readable file contents by `server/assignment-content.js` using `yauzl`. Gemini is instructed to consider architecture and cross-file relationships, cite paths where useful, and not claim to execute code or inspect excluded files.

Uploads are limited to 25 MiB; standalone readable text and combined ZIP text to 1 MiB (UTF-8 byte count); ZIP archives to 100 MiB declared expanded size and 3,000 entries. Text must be valid UTF-8 or BOM-marked UTF-16 without disallowed control characters. ZIP entries are read without extracting to disk; unsafe or duplicate paths are rejected, and symlinks, selected dependency/metadata directories, `.env` variants and selected key-file extensions are excluded. Entries with binary content or unsupported encoding are listed but not sent as content. Encrypted entries that would otherwise be read are rejected; excluded entries and directory entries are skipped before that check. These checks are not comprehensive binary or secret detection.

Lecturers can confirm permanent deletion of an assignment through `DELETE /api/lectures/:code/assignments/:assignmentId`. The backend checks the lecturer role and assignment ID, rejects deletion with HTTP 409 when the assignment queue is occupied, and removes the assignment directory including saved reviews and shared notes. A queued submission rechecks the assignment creation timestamp before review.

**Limitation:** AI review is assistance rather than a guaranteed correct grade or a substitute for lecturer evaluation. Assignment review privacy refers to the intended student-specific workflow, not secure authentication or protection against impersonation. Shared notes are intended to omit identifying information, but AI output and filtering do not guarantee this.

### 2.7 Language and User Experience

- Support Hebrew and English content, including appropriate right-to-left and left-to-right presentation.
- Handle mixed-direction text in relevant user interface elements.
- Provide responsive layouts for desktop and mobile browsers.
- Display errors and processing feedback for supported workflows.

## 3. Technical Scope

The current implementation uses the following technologies and architectural elements:

| Area | Technology | Responsibility |
|---|---|---|
| Frontend | React | User interface, application state, lecture workspace |
| Frontend tooling | Vite | Development server and production build |
| Backend | Node.js and Express.js | HTTP API, validation, application logic |
| Real-time communication | Socket.IO | Lecture joining, chat, polls, participant and state updates |
| AI integration | Google Gemini API via Google GenAI SDK | Lecture summarization and assignment review |
| File uploads | Multer | Receiving supported uploaded files |
| ZIP processing | yauzl | Reading archive entries without extracting files to disk |
| Data exchange | HTTP, JSON, Socket.IO events | Client-server communication |
| Storage | Server memory and implementation-specific local files/data | Lecture state, roster, attendance history, and assignment-related records as supported |
| Testing | Node.js built-in test runner | Automated unit and integration tests |
| Version control | Git and GitHub | Source management and collaboration |

The current project does not rely on a production database for all lecture data. Persistence differs by feature; in-memory lecture state should not be assumed to survive a server restart.

## 4. User Interface and Compatibility

The web interface includes:

- A lecture joining screen for lecturers and roster-based student selection.
- A lecture workspace with participant information and real-time updates.
- Separate **Messages** and **Questions & Suggestions** chats, including the student-only anonymous posting option.
- Poll creation, voting, results, and closing controls appropriate to the participant's role.
- A photo-based attendance interface and lecturer attendance management tools.
- Attendance history and CSV export where available to lecturers.
- Recording upload, processing-status, and summary interfaces.
- Assignment creation, deletion, submission, and AI review interfaces.
- Support for Hebrew, English, and mixed-direction text.
- Logout and session exit controls suitable for desktop and mobile layouts.

The application targets modern desktop and mobile browsers. Device-specific behavior and usability still require manual verification on representative browsers and screen sizes.

## 5. Out of Scope

The following capabilities are outside the current prototype scope:

- Full account registration, password management, and production-grade authentication or authorization.
- Guaranteed proof of a student's physical presence or prevention of attendance fraud.
- A fully persistent production database for all lecture sessions, messages, votes, and users.
- Permanent cloud archival and lifecycle management of lecture recordings.
- Automatic recording of lectures using a participant's microphone or camera.
- Native Android or iOS applications.
- Integration with institutional learning management systems such as Moodle or Canvas.
- Institution-wide administrative dashboards and multi-course administration.
- Payment processing or subscription management.
- Guaranteed correctness of AI-generated summaries or assignment reviews.
- Production-scale deployment, high availability, and comprehensive security hardening.

These capabilities may be considered in future versions.

## 6. Deliverables

1. **Responsive Web Application:** React frontend with lecture joining, two chat channels, polls, attendance, recordings, assignments, and role-appropriate interfaces.
2. **Backend Server:** Express and Socket.IO server supporting lecture state, HTTP routes, validation, uploads, and real-time updates.
3. **Attendance Management:** Photo-based student submissions, lecturer corrections, attendance history, and CSV export.
4. **AI Integrations:** Gemini-powered lecture summarization and assignment review workflows.
5. **Source Code:** Organized client, server, and test files maintained in a Git repository.
6. **Technical Documentation:** Scope of work, use cases, software components, class and sequence diagrams, and usage instructions.
7. **Testing Documentation and Suite:** Automated tests and a documented testing strategy, including known coverage limitations.
8. **Build and Execution Instructions:** Dependency installation, environment configuration, development execution, testing, and frontend production build steps.

## 7. Project Constraints and Assumptions

- Users require network connectivity to the backend; external AI processing also requires connectivity to Gemini.
- A running Node.js backend is required for API and real-time functionality.
- Gemini integration requires valid configuration and is subject to availability, quotas, and processing delays.
- Upload size, supported formats, and processing time are constrained by backend configuration and external services.
- Student identity selection and lecturer roles are not equivalent to verified accounts.
- Anonymous Q&A masks the public sender label but is not an end-to-end anonymity guarantee.
- Photo-based attendance records self-reported seating positions, not verified physical presence.
- Some state is stored in server memory and can be lost on restart; persistence varies by feature.
- AI summaries and reviews may require human checking.
- The project prioritizes core software engineering functionality over production scalability and security.

## 8. Acceptance Criteria

The following criteria describe observable behaviors used to evaluate the implemented prototype:

### Lecture access and communication

- Lecturers and roster-listed students can join a lecture using a valid lecture code and leave the session.
- Invalid lecture codes and invalid student identities are rejected.
- General messages and questions/suggestions appear in their respective channels.
- Students can submit anonymous questions or suggestions, shown to other participants as **Anonymous Student**.
- General messages cannot be submitted anonymously.
- New messages and participant updates reach connected clients without a manual page refresh.

### Polls

- Lecturers can create and close polls.
- Students can submit valid votes and view results after voting or poll closure; lecturers can view live results throughout.
- Duplicate votes and unauthorized poll operations are rejected under the implemented rules.

### Attendance

- Lecturers can upload a lecture-hall photograph.
- Students can submit photo-based attendance positions.
- Lecturers can inspect attendance markers, manually correct records, and export CSV reports.
- Attendance sessions can be saved and reopened where supported by the current attendance history workflow.

### AI and assignments

- Lecturers can upload supported recordings and observe processing status.
- Successfully processed recordings produce summaries accessible through the application.
- Assignment workflows allow lecturers to manage assignments and students to submit work.
- Supported PDF, text/source, and ZIP submissions can receive AI-generated review feedback.
- Confirmed lecturer deletion removes assignment data and rejects deletion while the assignment queue is occupied.
- Failed AI requests are surfaced as errors rather than silently reported as successful.

### Quality and execution

- The application can be installed and started using documented commands.
- The frontend completes a production build.
- The automated test suite passes on the tested project version.
- The interface is usable on representative desktop and mobile browsers.

**Verified baseline (November 30, 2026):** The local `npm test` execution passed all 49 tests across nine files, with 0 failures, 0 skipped, and 0 cancelled (1061.417702 ms). A previous frontend build succeeded; the latest build was not reverified. Successful AI generation, concurrent review/deletion protection, and browser-based workflows remain unverified by this suite.

## 9. Scope Summary

The current scope of LectureHub is a functional browser-based lecture companion combining real-time lecture participation, separate chat channels with anonymous Q&A, interactive polls, photo-based attendance and history, AI lecture summaries, and assignment management with AI-assisted review.

Its React frontend, Express/Socket.IO backend, and Gemini integration provide the main application workflows. The implementation remains a prototype: secure authentication, comprehensive persistence, fraud-proof attendance, and production-level operational guarantees are not part of the current scope.
