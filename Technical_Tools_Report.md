# Technical Tools Report – LectureHub

## 1. Introduction

LectureHub is a web-based lecture companion application that supports communication and participation during university lectures. Its current implementation includes two real-time chat channels, anonymous questions and suggestions, interactive polls, photo-based attendance, attendance history, lecture-recording summaries, assignment management, and AI-assisted assignment reviews.

The application uses a React frontend, a Node.js backend, real-time Socket.IO communication, local file and JSON storage for selected data, and Google's Gemini API for AI operations. This report describes the tools used by the current project, their responsibilities, and their limitations. The report distinguishes implemented functionality from possible future improvements.

---

## 2. Frontend Technologies

### 2.1 React

**React 18** is the main frontend library. The application is organized around a main `App.jsx` component and feature-oriented components, including `Attendance.jsx`, `AttendanceHistory.jsx`, `Assignments.jsx`, and `LectureSummary.jsx`.

React manages interface state and renders the lecture joining screen, lecture workspace, separate chat channels, polls, attendance tools, assignment workflows, and lecture summaries. State updates received through Socket.IO or HTTP requests are reflected in the interface without a full page refresh.

### 2.2 JavaScript and JSX

**JavaScript** is used throughout the frontend and backend. The frontend uses **JSX** to define React components, while the backend uses ECMAScript modules (`import`/`export`). Shared use of JavaScript simplifies the handling of JSON payloads, API responses, and Socket.IO event data.

### 2.3 HTML and CSS

**HTML** provides the application entry document, while **CSS** defines layout, visual appearance, and responsive behavior. The frontend contains feature-specific stylesheets for attendance, attendance history, assignments, joining, tabs, and the main interface.

The interface is intended for desktop and mobile browsers. Text-direction utilities in `client/src/bidi.js` support mixed Hebrew and English content, including right-to-left and left-to-right presentation.

### 2.4 Vite

**Vite 6** serves the React application during development and produces the optimized frontend build. The project uses `@vitejs/plugin-react` and the `vite build` command through the root npm build script.

A previously reported verification successfully built the frontend using Vite 6.4.6, transforming 1,616 modules.

### 2.5 Lucide React

**lucide-react** supplies consistent icons used throughout the frontend. It improves the readability of controls, navigation, and status indicators without requiring a separate custom icon system.

---

## 3. Backend Technologies

### 3.1 Node.js

**Node.js** executes the backend application. It supports asynchronous HTTP processing, Socket.IO event handling, filesystem access, upload handling, and calls to the external Gemini service.

The backend uses built-in Node.js modules for HTTP server creation, filesystem operations, paths, temporary directories, unique identifiers, and related utilities.

### 3.2 Express.js

**Express 4** provides the HTTP API and backend routing. The application exposes endpoints for operations such as:

- Health checks and retrieval of the student roster.
- Uploading, serving, replacing, and deleting lecture-hall attendance photographs.
- Saving and managing attendance history and exporting attendance data.
- Uploading lecture recordings and accessing their processing information.
- Creating, retrieving, and deleting assignments, and managing student submissions.
- Requesting AI-assisted assignment reviews and retrieving stored review information.

The backend validates incoming requests and uses role checks appropriate to the prototype. These checks do not constitute production-grade authentication.

### 3.3 Socket.IO

**Socket.IO 4** provides real-time, event-driven communication between browsers and the backend. Users join lecture-specific rooms so updates are sent to the relevant lecture participants.

Socket.IO is used for:

- Joining and leaving lecture sessions and updating participant counts.
- Broadcasting regular chat messages.
- Broadcasting questions and suggestions in a separate Q&A channel.
- Supporting anonymous student questions and suggestions as displayed to other participants.
- Creating polls, submitting votes, closing polls, and distributing results.
- Submitting photo-based attendance positions and synchronizing attendance information.
- Sending updated lecture state and recording-processing information.

The server validates chat categories and channels; anonymity is accepted for student questions and suggestions, not for regular messages. Anonymous posts conceal the sender’s name from other participants through a generic displayed author label, but this is not a guarantee of anonymity from the backend.

### 3.4 CORS and Environment Configuration

**cors** enables the frontend and backend to communicate across origins during development, including use from another device on the same local network. Origin restrictions should be configured appropriately before deployment.

**dotenv** supports backend environment configuration, including the Gemini API key and other configurable settings. API secrets belong on the backend and should not be embedded in client-side source code.

---

## 4. Artificial Intelligence Tools

### 4.1 Google Gemini API

**Google Gemini** supplies two distinct AI capabilities in the current project.

**Lecture recording summarization:** A lecturer uploads a supported audio or video recording. The backend sends the recording for analysis and requests a structured summary containing an overview, key points, definitions, lecture sections, and study material. Processing status and errors are exposed to the frontend.

**Assignment review:** The system provides lecturers with assignment-management tools and allows students to submit PDFs, readable text/source files, and ZIP projects for AI-assisted feedback. The backend provides the assignment instructions and submission to Gemini, then processes the structured review response. AI feedback is advisory and does not replace the lecturer's evaluation or establish an official grade. Assignment review privacy refers to the intended student-specific workflow, not secure authentication or protection against impersonation. Shared notes are intended to omit identifying information, but AI output and filtering do not guarantee this.

PDFs up to 10 MiB are sent inline; larger PDFs use the Gemini Files API with upload retries. Other standalone files are decoded as text regardless of source extension; ZIP files are converted to a JSON manifest of paths/statuses and readable file contents by `server/assignment-content.js` using `yauzl`. Gemini is instructed to consider architecture and cross-file relationships, cite paths where useful, and not claim to execute code or inspect excluded files.

Lecturers can confirm permanent deletion of an assignment through `DELETE /api/lectures/:code/assignments/:assignmentId`. The backend checks the lecturer role and assignment ID, rejects deletion with HTTP 409 when the assignment queue is occupied, and removes the assignment directory including saved reviews and shared notes. A queued submission rechecks the assignment creation timestamp before review.

Both workflows depend on Gemini service availability, model support, API quotas, and a valid API key. The backend contains model configuration, fallback choices, and retry-related handling; success cannot be guaranteed for every request.

### 4.2 Google GenAI SDK

The backend uses **`@google/genai`** to communicate with the Gemini API. The SDK handles operations such as uploading files to the Gemini service, requesting generated content, and retrieving model responses.

The current server dependency declares `@google/genai` version `^2.32.0`.

### 4.3 Google AI Studio

**Google AI Studio** can be used to obtain an API key, experiment with prompts, and inspect available Gemini models during development. It is a development and configuration tool rather than a component of the LectureHub runtime architecture.

---

## 5. File Upload and Data Storage Tools

### 5.1 Multer

**Multer 2** handles multipart file uploads in the Express backend.

It supports lecture recording uploads, attendance photograph uploads, and assignment submission uploads, with feature-specific restrictions on file types and sizes. For example, the current implementation limits attendance photographs to 20 MiB and assignment submission files to 25 MiB.

**ZIP and text processing:** `yauzl` (`^3.2.0`) and Node.js `TextDecoder` are used in `server/assignment-content.js`. Uploads are limited to 25 MiB; standalone readable text and combined ZIP text to 1 MiB (UTF-8 byte count); ZIP archives to 100 MiB declared expanded size and 3,000 entries. Text must be valid UTF-8 or BOM-marked UTF-16 without disallowed control characters. ZIP entries are read without extracting to disk; unsafe or duplicate paths are rejected, and symlinks, selected dependency/metadata directories, `.env` variants and selected key-file extensions are excluded. Entries with binary content or unsupported encoding are listed but not sent as content. Encrypted entries that would otherwise be read are rejected; excluded entries and directory entries are skipped before that check. These checks are not comprehensive binary or secret detection.

### 5.2 Node.js File System and Temporary Storage

Node.js filesystem utilities manage uploaded files, local JSON data, and temporary processing resources.

The current project uses different storage strategies for different features:

| Data | Current storage approach |
|---|---|
| Active lecture sessions, connected participants, messages, polls, and votes | Server memory |
| Current lecture-hall photograph and photo pins | Server memory; photograph is not saved to disk |
| Saved attendance history | Local JSON file; excludes hall photographs and pin coordinates |
| Course roster | Local `server/data/students.json` file |
| Assignment definitions, submissions metadata, and review-related records | Local assignment directories and JSON files |
| Recording and assignment upload processing files | Temporary local filesystem storage |

The attendance-history implementation deliberately does not persist the hall photograph or its photo-based coordinates. A saved date can be reopened for a new attendance session.

The project does **not** use a database server such as PostgreSQL or MySQL. Selected records survive restarts through local files, while active lecture state remains temporary.

### 5.3 JSON Persistence

**JSON** is used both as an exchange format and as a local persistence format for selected features. The backend includes an atomic JSON-writing helper for assignment records, reducing the risk of partially written assignment metadata files.

Local JSON persistence is suitable for the prototype but is not a substitute for a transactional, multi-user production database.

---

## 6. Communication and Data Formats

### 6.1 HTTP and REST-Style APIs

**HTTP** is used for request/response operations such as retrieving the student roster, uploading files, managing attendance history, exporting CSV reports, and working with assignments and recordings.

The API uses JSON responses for structured data and multipart form data for file uploads. Some endpoints return media or downloadable files rather than JSON.

### 6.2 Socket.IO Events

**Socket.IO events** are used for low-latency interactions and state synchronization. The application uses events such as `lecture:join`, `chat:send`, `chat:new`, `poll:create`, `poll:vote`, and `poll:close`.

For chat, the event payload distinguishes the general Messages channel from the Questions & Suggestions channel. The backend determines the permitted message kind and whether the anonymous flag may be honored.

### 6.3 JSON and CSV

**JSON** represents application state, event payloads, roster entries, assignment data, recording metadata, and AI responses.

**CSV** is used for attendance exports so lecturers can open the results in spreadsheet software or retain an external record.

---

## 7. Development, Testing, and Management Tools

### 7.1 Visual Studio Code

**Visual Studio Code** is a suitable development environment for editing the JavaScript, JSX, CSS, and Markdown files in the repository. Its integrated terminal, debugging support, and Git integration help with full-stack development. The application itself does not depend on a particular editor.

### 7.2 npm

**npm** manages the root, client, and server dependencies and provides scripts for development, testing, and production builds.

Common project commands include:

```bash
npm install
npm install --prefix server
npm install --prefix client
npm run dev
npm test
npm run build
```

The root `dev` script uses **concurrently** to start the frontend and backend development processes together.

### 7.3 Node.js Built-in Test Runner

The project uses **`node --test`** for automated testing, rather than requiring a separate test framework. Tests are located in the root `tests/` directory and are run using `npm test`.

The expanded suite covers text direction, HTTP endpoints, lecture joining, chat, polls, room isolation, participant lifecycle, attendance history, assignment management and review lookup, text and ZIP validation, recording request validation, and missing AI configuration.

**Verified baseline (November 30, 2026):** The local `npm test` execution passed all 49 tests across nine files, with 0 failures, 0 skipped, and 0 cancelled (1061.417702 ms). A previous frontend build succeeded; the latest build was not reverified. Successful AI generation, concurrent review/deletion protection, and browser-based workflows remain unverified by this suite.

### 7.4 Production Build Verification

The root `npm run build` command invokes the Vite client build. The most recent user-reported build completed successfully, providing a compilation check for the frontend.

A successful build does not replace runtime integration tests, security testing, or end-to-end browser testing.

### 7.5 Git and GitHub

**Git** tracks source changes, while **GitHub** hosts the remote repository. Commits provide a history of implementation and documentation updates and support collaboration, review, and rollback.

---

## 8. Current System Architecture

LectureHub follows a client-server architecture with a browser frontend, a Node.js application server, local and temporary storage, and an external AI provider.

```mermaid
flowchart TD
    User[Student / Lecturer Browser] --> Frontend[React + Vite Frontend]
    Frontend --> Chat[Messages and Anonymous Q&A UI]
    Frontend --> PollUI[Poll Interface]
    Frontend --> AttendanceUI[Attendance and History UI]
    Frontend --> AssignmentUI[Assignments and AI Review UI]
    Frontend --> SummaryUI[Recording and Summary UI]

    Chat --> Socket[Socket.IO Server]
    PollUI --> Socket
    AttendanceUI --> Socket
    Frontend --> API[Express HTTP API]
    AttendanceUI --> API
    AssignmentUI --> API
    SummaryUI --> API

    Socket --> State[In-Memory Lecture State]
    API --> State
    API --> Roster[Student Roster JSON]
    API --> History[Attendance History JSON]
    API --> Assignments[Assignment Files and JSON]
    API --> Uploads[Temporary Upload Storage]
    API --> AI[Google GenAI SDK]
    Uploads --> AI
    AI --> Gemini[Google Gemini API]
    Gemini --> AI
    AI --> API
```

### 8.1 Real-Time Interaction Flow

A student or lecturer joins a lecture through Socket.IO. The server associates the connection with a lecture room, validates events, updates the relevant in-memory lecture state, and broadcasts permitted changes to connected participants.

### 8.2 Attendance Flow

The lecturer uploads a hall photograph through HTTP. The photo is held in server memory, and students submit their selected positions through Socket.IO. The lecturer can also correct attendance manually. Attendance history can be saved locally by date, but the photo and coordinates are not retained in the saved history.

### 8.3 AI Processing Flow

The frontend uploads a recording or assignment submission through HTTP. The backend validates and processes the file, communicates with Gemini using the GenAI SDK, and makes the resulting summary or review available to the frontend. AI requests may fail or be delayed because of external service limitations.

### 8.4 Architectural Limitations

- **Prototype authorization:** Role checks are not equivalent to secure user authentication.
- **Partial persistence:** Live lecture state is held in memory; only selected history and assignment data are saved locally.
- **Attendance assurance:** A student-selected photograph position does not independently prove physical presence.
- **Anonymity:** Anonymous Q&A hides the student's displayed name from other participants, not necessarily from the server.
- **External dependency:** AI functionality requires Gemini availability and valid configuration.
- **Deployment:** Production operation would require stronger access controls, storage planning, monitoring, and security review.

---

## 9. Summary

LectureHub currently uses **React, JavaScript, CSS, Vite, and Lucide React** for its browser interface; **Node.js, Express, Socket.IO, CORS, Multer, and yauzl** for backend and real-time operations; and **Google Gemini through the GenAI SDK** for lecture summaries and assignment reviews.

The project also uses **local JSON files, temporary filesystem storage, npm, Git/GitHub, and Node.js's built-in test runner**. Together, these tools support the application's current chat, polling, attendance, assignment, and AI workflows while keeping the implementation accessible for a university software-engineering project.

The architecture remains a prototype: it has working automated tests and a verified frontend build, but would need stronger authentication, more comprehensive testing, and production-oriented storage and deployment practices before use as a secure institutional system.
