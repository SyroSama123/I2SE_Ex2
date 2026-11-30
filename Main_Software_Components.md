# Main Software Components – LectureHub

## 1. Introduction

LectureHub is a browser-based university lecture companion built with **React and Vite** on the frontend, **Node.js and Express** on the backend, and **Socket.IO** for real-time interaction. It supports lecture participation, separate general-message and question/suggestion chats, anonymous student Q&A, live polls, photo-based attendance, dated attendance history, AI-generated lecture summaries, and AI-assisted assignment reviews.

The architecture has four cooperating areas:

- **Frontend:** React views and state management for lecturers and students.
- **Backend:** HTTP endpoints, Socket.IO event handlers, lecture state, validation, and file processing.
- **Storage:** In-memory active lecture state, JSON-based roster and saved assignment/attendance data, and temporary upload files.
- **External AI:** Google's Gemini API for recording summarization and assignment review.

The components below describe *logical responsibilities*. Several are implemented as functions or sections within `client/src/App.jsx` and `server/index.js`, rather than as standalone JavaScript classes or services.

## 2. Frontend Components

### 2.1 Main Application and Lecture Workspace

**Technology:** React, Socket.IO Client  
**Primary implementation:** `client/src/App.jsx`

Responsibilities:

- Maintain user name, role, selected student identity, and lecture code.
- Connect to the server, join a lecture room, and process server acknowledgements.
- Maintain lecture snapshots and real-time updates.
- Coordinate chat, polls, attendance, assignment review, and recording summary interfaces.
- Support logout and reset local lecture state.
- Display responsive desktop/mobile lecture views.

### 2.2 Lecture Joining Interface

**Technology:** React, HTTP API, Socket.IO Client  
**Primary implementation:** `client/src/App.jsx`

Responsibilities:

- Retrieve the student roster using `GET /api/students`.
- Let students select a roster identity and lecturers enter a display name.
- Collect the lecture code and chosen role.
- Submit the `lecture:join` event and show validation errors.
- Enter the lecture workspace after a successful server acknowledgement.

### 2.3 General Messages and Questions & Suggestions

**Technology:** React, Socket.IO Client  
**Primary implementation:** `client/src/App.jsx`

The chat interface contains **two separate channels**:

- **Messages:** General conversation, using message kind `message`.
- **Questions & Suggestions:** A combined channel for message kinds `question` and `suggestion`.

Responsibilities:

- Switch between channels and render the corresponding message collection.
- Send `chat:send` events containing the message body, kind, channel, and anonymity preference.
- Display new messages received through `chat:new` without refreshing.
- Allow **students** to post questions or suggestions anonymously; display these as **Anonymous Student**.
- Disable anonymous posting for general messages and for lecturers.
- Keep the general-message channel distinct from the Q&A channel in client state and server snapshots.

Anonymity concerns the displayed identity, not cryptographic anonymity or anonymity from the server.

### 2.4 Live Poll Interface

**Technology:** React, Socket.IO Client  
**Primary implementation:** `client/src/App.jsx`

Responsibilities:

- Let lecturers create polls with questions and multiple answer options.
- Present active polls to students.
- Submit votes and display aggregated results to lecturers throughout voting and to students after voting or poll closure.
- Prevent repeated votes from the same socket connection for the same poll through server-side validation.
- Let lecturers close a poll and distribute its final state.

### 2.5 Attendance Interface

**Technology:** React, HTTP API, Socket.IO Client  
**Primary implementation:** `client/src/Attendance.jsx`

Responsibilities:

- Display the lecture hall photo uploaded by the lecturer.
- Let a student mark their approximate position on the photo.
- Display the student's own attendance state without exposing other students' positions.
- Show lecturers attendance pins, roster names, and counts.
- Support lecturer-initiated manual marking and removal.
- Support replacing or deleting the photo and exporting attendance records.
- Display the active attendance date and related session information.

### 2.6 Attendance History Interface

**Technology:** React, HTTP API  
**Primary implementation:** `client/src/AttendanceHistory.jsx`

Responsibilities:

- Show saved attendance sessions by date.
- Save the current session's attendance records.
- Reopen a saved session for further changes.
- Close a reopened session and return to the current session.
- Support viewing and managing saved attendance information and exporting records.

The attendance history is a distinct feature from the active photo-based attendance interface.

### 2.7 Recording and Lecture Summary Interface

**Technology:** React, HTTP API, Socket.IO updates  
**Primary implementation:** `client/src/LectureSummary.jsx` and `client/src/App.jsx`

Responsibilities:

- Let lecturers upload supported audio or video recordings.
- Display recording metadata and processing status.
- Present structured AI-generated lecture summaries to participants.
- Show processing errors and provide retry functionality when the original uploaded file remains available.

### 2.8 Assignment and AI Review Interface

**Technology:** React, HTTP API  
**Primary implementation:** `client/src/Assignments.jsx`

Responsibilities:

- Let lecturers create assignments with an identifier, title, description, and instructions.
- List assignments associated with a lecture.
- Let students upload PDFs, readable text/source files, or ZIP projects for AI feedback.
- Let lecturers confirm permanent assignment deletion and download shared notes.
- Display review results and a student's previous reviews.
- Support assignment-related notes and review workflows provided by the backend.

Assignment reviews are **AI-generated feedback**, not authoritative grading or a substitute for lecturer assessment. Assignment review privacy refers to the intended student-specific workflow, not secure authentication or protection against impersonation. Shared notes are intended to omit identifying information, but AI output and filtering do not guarantee this.

### 2.9 Text Direction Utilities and Presentation

**Technology:** JavaScript, CSS  
**Primary implementation:** `client/src/bidi.js` and frontend stylesheets

Responsibilities:

- Detect Hebrew-dominant and English text direction.
- Handle mixed right-to-left and left-to-right content.
- Provide responsive layouts and feature-specific presentation.

## 3. Backend Components

### 3.1 HTTP API and Application Server

**Technology:** Node.js, Express.js  
**Primary implementation:** `server/index.js`

Responsibilities:

- Expose health and roster endpoints, including `GET /health` and `GET /api/students`.
- Receive and validate recording, attendance-photo, and assignment uploads.
- Provide attendance history actions and CSV exports.
- Create, list and delete assignments; accept submissions and retrieve AI reviews.
- Handle recording processing and retry requests.
- Apply input validation and prototype role-based restrictions.
- Return structured success and error responses.

### 3.2 Real-Time Communication

**Technology:** Socket.IO  
**Primary implementation:** `server/index.js`

Responsibilities:

- Manage connections, lecture rooms, joins, and disconnects.
- Handle `chat:send` and broadcast `chat:new` events.
- Handle `poll:create`, `poll:vote`, and `poll:close` events.
- Handle `attendance:tag`, `attendance:untag`, `attendance:mark`, and `attendance:remove` events.
- Broadcast changes to lecture state and participant counts.
- Return **role-aware attendance snapshots** so students receive only their own record, while lecturers receive the attendance overview.

### 3.3 Lecture Session and Participant State

**Technology:** Node.js Maps and objects  
**Primary implementation:** `server/index.js`

Responsibilities:

- Get or create a lecture by code.
- Track connected participants and their lecture-room membership.
- Hold messages, the current poll, vote counts, recordings, and active attendance state.
- Build snapshots for clients, including separate `messages` and `questionMessages` collections.
- Remove participant connections on disconnect.

Active lecture state is held in memory; it is not backed by a production database.

### 3.4 Chat Validation and Channel Routing

**Technology:** Socket.IO, Node.js

Responsibilities:

- Validate that a sender has joined a lecture and that message content is acceptable.
- Normalize messages into the `messages` or `qa` channel.
- Accept question/suggestion kinds for Q&A and force the regular-message kind for general chat.
- Honor anonymous posting only for student Q&A.
- Store the public-facing author label and broadcast the resulting message to the lecture room.

### 3.5 Poll Management

**Technology:** Socket.IO, Node.js

Responsibilities:

- Validate lecturer-only poll creation and closing.
- Validate poll options and student voting requests.
- Track vote counts and prevent duplicate votes from the same socket connection for the same poll.
- Broadcast updated poll results and status.

### 3.6 Attendance and History Management

**Technology:** Node.js, Express, Socket.IO, Multer, JSON file storage

Responsibilities:

- Manage the active attendance photo and student-selected coordinates.
- Associate attendance records with roster student identifiers.
- Support manual attendance marking and removal by lecturers.
- Provide role-aware attendance information.
- Save attendance sessions by lecture code and date.
- Load saved records, reopen historical sessions, and close reopened sessions.
- Export attendance information to CSV.

**Storage distinction:** Active attendance state and photo data are held in server memory, while saved attendance history is loaded from and written to server-side storage. The saved history is not equivalent to a persistent copy of every uploaded photo.

### 3.7 Recording Upload and AI Summarization

**Technology:** Express, Multer, Google GenAI SDK, Node.js filesystem

Responsibilities:

- Validate uploaded audio/video files and upload limits.
- Store recordings temporarily and create recording metadata.
- Process recordings asynchronously through Gemini.
- Track uploaded, processing, completed, and failed states.
- Save the generated structured summary in lecture state.
- Delete local temporary recordings after successful processing.
- Preserve a failed recording file when retry is supported.
- Notify connected participants of processing updates.

### 3.8 Assignment Management and AI Review

**Technology:** Express, Multer, Node.js filesystem, Google GenAI SDK, yauzl

**Primary implementation:** `server/index.js` and `server/assignment-content.js`

Responsibilities:

- Create, list and delete lecture-specific assignments.
- Validate assignment IDs, instructions, and submission files.
- Store assignment metadata and related notes in server-side files.
- Accept student submissions and request Gemini-generated reviews.
- Store and retrieve student-specific review history.
- Handle review failures and scope student-specific results using the prototype's role and identity checks, without guaranteeing protection against impersonation.

PDFs up to 10 MiB are sent inline; larger PDFs use the Gemini Files API with upload retries. Other standalone files are decoded as text regardless of source extension; ZIP files are converted to a JSON manifest of paths/statuses and readable file contents by `server/assignment-content.js` using `yauzl`. Gemini is instructed to consider architecture and cross-file relationships, cite paths where useful, and not claim to execute code or inspect excluded files.

Uploads are limited to 25 MiB; standalone readable text and combined ZIP text to 1 MiB (UTF-8 byte count); ZIP archives to 100 MiB declared expanded size and 3,000 entries. Text must be valid UTF-8 or BOM-marked UTF-16 without disallowed control characters. ZIP entries are read without extracting to disk; unsafe or duplicate paths are rejected, and symlinks, selected dependency/metadata directories, `.env` variants and selected key-file extensions are excluded. Entries with binary content or unsupported encoding are listed but not sent as content. Encrypted entries that would otherwise be read are rejected; excluded entries and directory entries are skipped before that check. These checks are not comprehensive binary or secret detection.

Lecturers can confirm permanent deletion of an assignment through `DELETE /api/lectures/:code/assignments/:assignmentId`. The backend checks the lecturer role and assignment ID, rejects deletion with HTTP 409 when the assignment queue is occupied, and removes the assignment directory including saved reviews and shared notes. A queued submission rechecks the assignment creation timestamp before review.

Unlike the active chat and poll state, assignment-related data uses server-side filesystem storage.

### 3.9 Student Roster and Data Utilities

**Technology:** Node.js, JSON

Responsibilities:

- Load the course roster from a JSON file.
- Provide roster data to the joining interface.
- Validate selected student identities.
- Associate attendance and assignment records with roster identifiers.
- Read and write the persisted data used by attendance history and assignments.

## 4. External AI Components

### 4.1 Lecture Recording Summarization

**Technology:** Google Gemini API, Google GenAI SDK

The backend sends an uploaded recording to Gemini and requests a structured lecture summary, including an overview, key points, definitions, topic-based sections, and study material. The backend processes the response and exposes the resulting summary through lecture state.

### 4.2 Assignment Review

**Technology:** Google Gemini API, Google GenAI SDK

The backend supplies assignment instructions and a student's submission to Gemini to obtain structured feedback. Supplementary notes may provide context but do not replace official assignment requirements. Review results are made available through student-specific assignment endpoints.

Both AI workflows depend on an external service and can fail because of network errors, invalid responses, model availability, or service limits.

## 5. Component Interaction

The frontend communicates with the backend through two interfaces:

- **HTTP/JSON:** Student roster, uploads, attendance history, exports, assignments, submissions, reviews, and recording operations.
- **Socket.IO:** Lecture joining, live chat, polls, attendance actions, participant counts, and lecture-state synchronization.

The backend additionally uses filesystem storage for persisted records and temporary uploads, and invokes Gemini for the two AI workflows.

```mermaid
flowchart TB
    subgraph Frontend[Frontend - React / Vite]
        App[Main App and Joining]
        Chat[Messages and Anonymous Q&A]
        Polls[Poll Interface]
        Attendance[Attendance Interface]
        History[Attendance History]
        Recordings[Recording Summaries]
        Assignments[Assignments and AI Reviews]
        App --> Chat
        App --> Polls
        App --> Attendance
        App --> History
        App --> Recordings
        App --> Assignments
    end

    subgraph Backend[Backend - Node.js / Express]
        API[HTTP API]
        Socket[Socket.IO Events]
        State[Lecture and Participant State]
        AttendSvc[Attendance and History Logic]
        RecordSvc[Recording Processing]
        AssignSvc[Assignment Management and Review Logic]
        Socket <--> State
        API <--> AttendSvc
        API <--> RecordSvc
        API <--> AssignSvc
    end

    Chat <--> Socket
    Polls <--> Socket
    Attendance <--> Socket
    Attendance <--> API
    History <--> API
    Recordings <--> API
    Assignments <--> API
    App <--> API
    App <--> Socket

    subgraph Storage[Server Storage]
        Roster[(Student Roster JSON)]
        HistoryFiles[(Saved Attendance History)]
        AssignmentFiles[(Assignments and Reviews)]
        Temp[(Temporary Upload Files)]
    end

    API --> Roster
    AttendSvc <--> HistoryFiles
    AssignSvc <--> AssignmentFiles
    RecordSvc <--> Temp
    AssignSvc <--> Temp

    Gemini[Google Gemini API]
    RecordSvc <--> Gemini
    AssignSvc <--> Gemini
```

### 5.1 Example: Anonymous Question

1. A student selects **Questions & Suggestions** and enables **Send anonymously**.
2. The frontend emits `chat:send` with `chatChannel: "qa"`, an appropriate `kind`, the message body, and `anonymous: true`.
3. The backend validates the joined student and the channel, stores the message with the public label **Anonymous Student**, and broadcasts `chat:new`.
4. Clients add the message to the Q&A chat, not the general Messages chat.

### 5.2 Example: Assignment Review

1. A lecturer creates an assignment through the HTTP API.
2. The backend validates and saves assignment metadata and instructions.
3. A student uploads a PDF, readable text/source file, or ZIP project for that assignment.
4. The backend prepares the submission (including a ZIP manifest and readable contents where applicable) and invokes Gemini with the assignment instructions.
5. The resulting feedback is saved and made available to the student through the review interface.

### 5.3 Example: Saved Attendance Session

1. The lecturer manages the active session's attendance records.
2. The lecturer saves the session; the backend stores a dated attendance snapshot.
3. The lecturer can later view or reopen a saved date.
4. Updates to the reopened session are handled by the attendance/history backend and can be saved again.

## 6. Design Considerations and Limitations

- **Prototype identity and authorization:** Lecturer/student roles and student identities are not protected by production-grade authentication. Role-based checks must not be treated as strong security boundaries.
- **Mixed persistence:** Chat, live polls, participant connections, and active recording metadata are in memory. Saved attendance history and assignment-related records use filesystem persistence. There is no production database.
- **Attendance is self-reported:** Selecting a position on a photograph does not independently verify physical presence.
- **Limited anonymity:** Anonymous Q&A hides the student name in the shared message display; it does not guarantee anonymity from the server or its operators.
- **Temporary media:** Uploaded recordings are temporary; successful processing removes the local recording, while failed recordings may be retained for retry. Active attendance photographs are not a durable media archive.
- **External AI dependency:** Summary and review generation depend on Gemini availability and output quality. AI feedback may be incomplete or incorrect.
- **Prototype scalability:** In-memory lecture state and local filesystem persistence are not designed for distributed, multi-server deployment without architectural changes.

## 7. Summary

LectureHub combines a React frontend, an Express/Socket.IO backend, local server storage, and Gemini-powered AI workflows. Its principal features are lecture joining, two-channel real-time chat with anonymous student Q&A, live polls, photo-based attendance with dated history, lecture recording summaries, and assignment review.

The architecture separates real-time interactions from HTTP-based uploads and record management while retaining a prototype-oriented implementation. The components and interaction diagram document the **current functional design**, rather than implying a production-ready authentication, database, or deployment architecture.
