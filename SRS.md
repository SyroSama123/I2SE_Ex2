# Software Requirements Specification (SRS)

**Project:** LectureHub — University Lecture Companion Application  
**Document type:** Software Requirements Specification  
**Document status:** Revised requirements baseline (current prototype scope)  
**Version:** 1.1  
**Date:** November 2026

## Table of Contents

1. [Introduction](#1-introduction)
2. [Overall Description](#2-overall-description)
3. [Functional Requirements](#3-functional-requirements)
4. [External Interface Requirements](#4-external-interface-requirements)
5. [Data Requirements](#5-data-requirements)
6. [Non-Functional Requirements](#6-non-functional-requirements)
7. [System Constraints and Assumptions](#7-system-constraints-and-assumptions)
8. [Acceptance Criteria](#8-acceptance-criteria)
9. [Out of Scope and Future Considerations](#9-out-of-scope-and-future-considerations)
10. [Requirements Traceability](#10-requirements-traceability)
11. [Glossary](#11-glossary)

---

## 1. Introduction

### 1.1 Purpose

This document defines the functional and non-functional requirements for **LectureHub**, a proposed web-based application designed to improve communication, participation, and learning support during university lectures. It establishes a revised baseline for system design, implementation, and verification, reflecting the expanded prototype scope.

### 1.2 Scope

LectureHub shall provide lecturers and students with a shared, browser-accessible environment for live lecture communication, polling, attendance management, lecture recording analysis, and AI-assisted assignment feedback. The system is intended initially as an academic prototype, rather than an institution-wide production service.

### 1.3 Intended Audience

This specification is intended for the project developers, course instructors, reviewers, testers, and other stakeholders involved in evaluating LectureHub.

### 1.4 Document Conventions

- **Shall** denotes a mandatory requirement within the proposed prototype scope.
- **Should** denotes a desirable capability that may be deferred.
- **May** denotes an optional capability.
- Requirements use stable identifiers: `FR` (functional), `DR` (data), `NFR` (non-functional), and `AC` (acceptance).
- Requirements describe expected behavior, not implementation results.

### 1.5 Related Project Documents

The following documents are expected to complement this specification as the project progresses:

- [Scope of Work](SOW.md)
- [Main Use Cases](Main_Use_Cases.md)
- [Main Software Components](Main_Software_Components.md)
- [Class and Sequence Diagrams](Class_Sequence_Diagrams.md)
- [Technical Tools Report](Technical_Tools_Report.md)
- [Testing Strategy](Testing_Strategy.md)

---

## 2. Overall Description

### 2.1 Product Perspective

LectureHub shall be a client-server web application. A browser-based frontend shall communicate with a backend responsible for lecture session state, real-time updates, file processing, persistence of selected records, and integration with an external AI service.

### 2.2 Product Objectives

The proposed system aims to:

1. Improve lecturer–student communication during lectures.
2. Encourage participation through questions, suggestions, and live polls.
3. Provide a lecturer-supervised method for recording attendance.
4. Help students review lecture content through AI-generated summaries.
5. Support formative learning through private AI-assisted assignment reviews.
6. Remain usable on both desktop and mobile browsers.

### 2.3 User Classes

| User | Description | Principal responsibilities |
|---|---|---|
| Lecturer | Person conducting a lecture | Manages polls, attendance, recordings, and assignments |
| Student | Person attending a lecture | Participates in chat and polls, marks attendance, and submits assignments |
| System administrator | Future operational role | Production configuration, account administration, and monitoring; outside the initial prototype |

### 2.4 Operating Environment

- Modern desktop and mobile web browsers.
- A Node.js-compatible server environment.
- Network connectivity between browsers and the backend.
- Internet connectivity for requests to the external AI provider.
- A server filesystem for selected persistent prototype records.

### 2.5 High-Level Workflows

1. A lecturer and students join the same lecture using a shared code.
2. Participants exchange messages, and students submit questions or suggestions.
3. The lecturer conducts polls and reviews participation.
4. The lecturer uploads a classroom photograph for attendance marking, reviews the marks, and saves the record.
5. The lecturer uploads a recording and requests an AI-generated lecture summary.
6. The lecturer creates an assignment; students submit solutions and receive private AI feedback.

### 2.6 Dependencies

LectureHub depends on a supported browser, a reachable backend service, the availability of a configured Gemini API key for AI functions, and sufficient storage for attendance and assignment data. Non-AI features shall remain available when the AI provider is unavailable, where practical.

---

## 3. Functional Requirements

### 3.1 Lecture Sessions and Participant Management

| ID | Requirement |
|---|---|
| FR-01 | The system shall allow a user to join a lecture by entering a lecture code. |
| FR-02 | The system shall distinguish between Lecturer and Student roles within a lecture session. |
| FR-03 | The system shall allow lecturers to enter a display name when joining. |
| FR-04 | The system shall allow students to select their identity from a predefined course roster. |
| FR-05 | The system shall associate participants and lecture activities with the selected lecture code. |
| FR-06 | The system shall display the current number of connected participants and update it as users join or leave. |
| FR-07 | The system shall provide a way to leave a lecture session on desktop and mobile devices. |

### 3.2 Real-Time Communication

| ID | Requirement |
|---|---|
| FR-08 | The system shall provide a real-time **Messages** channel for general lecture discussion. |
| FR-09 | The system shall provide a separate **Questions & Suggestions** channel for lecture-related questions and suggestions. |
| FR-10 | The system shall categorize posts in the Questions & Suggestions channel as questions or suggestions. |
| FR-11 | The system shall deliver new messages to participants in the corresponding lecture without requiring a page refresh. |
| FR-12 | The system shall prevent posts from appearing in the wrong communication channel. |
| FR-13 | The system shall allow students to post anonymously in Questions & Suggestions. |
| FR-14 | Anonymous student posts shall display a generic author label rather than the student's name to other participants. |
| FR-15 | The system shall not offer anonymous posting in the general Messages channel. |
| FR-16 | The system shall reject empty or otherwise invalid chat submissions and apply reasonable input-length limits. |

**Privacy clarification:** Anonymous posting is intended to hide the author's name in the participant-facing interface. It does not constitute a guarantee of anonymity from the backend or system operators.

### 3.3 Live Polls

| ID | Requirement |
|---|---|
| FR-17 | The system shall allow lecturers to create polls with a question and multiple answer options. |
| FR-18 | The system shall display active polls to students in the corresponding lecture. |
| FR-19 | The system shall allow students to submit one vote per poll per socket connection. |
| FR-20 | The system shall update poll results in real time; the interface shall display them to lecturers throughout voting and to students after voting or poll closure. |
| FR-21 | The system shall allow lecturers to close polls. |
| FR-22 | The system shall reject votes submitted after a poll is closed. |
| FR-23 | The system shall restrict poll creation and closure to the Lecturer role within the prototype's role model. |

### 3.4 Photo-Based Attendance

| ID | Requirement |
|---|---|
| FR-24 | The system shall allow lecturers to upload a photograph of the lecture hall for an attendance session. |
| FR-25 | The system shall display the photograph to students participating in that lecture. |
| FR-26 | The system shall allow each student to select a location on the photograph and confirm an attendance mark. |
| FR-27 | The system shall display a student's own attendance mark to that student without revealing other students' named marks. |
| FR-28 | The system shall allow the lecturer to view all submitted attendance marks with corresponding student names. |
| FR-29 | The system shall allow lecturers to remove attendance marks and manually mark roster members present. |
| FR-30 | The system shall allow lecturers to save an attendance record associated with a date and lecture. |
| FR-31 | The system shall provide a way for lecturers to browse previously saved attendance records by date. |
| FR-32 | The system shall allow lecturers to search and edit previously saved attendance records. |
| FR-33 | The system shall allow lecturers to export saved attendance records as CSV files. |
| FR-34 | The system shall discard the uploaded hall photograph when attendance is saved; the photograph shall not be included in the persistent attendance record. |

**Scope note:** The photograph-and-pin workflow is a lecturer-supervised attendance aid, not biometric identity verification or proof that a particular student is physically present.

### 3.5 Lecture Recordings and AI Summaries

| ID | Requirement |
|---|---|
| FR-35 | The system shall allow lecturers to upload supported audio or video lecture recordings. |
| FR-36 | The system shall submit accepted recordings to the configured external AI service for summarization. |
| FR-37 | The system shall present the resulting summary in a structured format, including an overview, key points, important definitions, timestamped sections when available, and study points. |
| FR-38 | The system shall communicate recording upload and processing status to the lecturer. |
| FR-39 | The system shall report AI processing errors without presenting a failed request as a successful summary. |
| FR-40 | The system should allow a failed recording-processing request to be retried while the upload remains available. |
| FR-41 | The system shall avoid retaining successfully processed recording uploads longer than necessary for the prototype workflow. |

### 3.6 Assignments and AI Reviews

| ID | Requirement |
|---|---|
| FR-42 | The system shall allow lecturers to create assignments containing an identifier, title, description, and official instructions. |
| FR-43 | The system shall display available assignments to students in the relevant lecture context. |
| FR-44 | The system shall accept PDFs, readable text files (including source code), and ZIP project archives within the supported limits. |
| FR-45 | The system shall associate each submission and review with the selected assignment and student identifier. |
| FR-46 | The system shall use the assignment instructions and submitted work as inputs to an AI-generated formative review. |
| FR-47 | The system shall provide private review feedback containing an overview, strengths, weaknesses, and actionable improvement tips. |
| FR-48 | The system shall prevent one student from retrieving another student's individual review through the intended student-facing workflow. |
| FR-49 | After a successful review, the system shall request generalized learning tips intended to omit identifying information for reuse in future reviews of the same assignment. |
| FR-50 | The system shall maintain a persistent shared notes file for each assignment, named `<assignment-id>_notes.txt`. |
| FR-51 | The system shall allow the lecturer to retrieve the assignment's shared learning notes. |
| FR-52 | The system shall report upload, validation, and AI review failures clearly to the submitting student. |
| FR-56 | The system shall allow lecturers to confirm permanent deletion of an assignment and its saved reviews and shared notes, and reject deletion while its review queue is occupied. |
| FR-57 | The system shall provide Gemini with a ZIP project manifest and readable file contents with relative paths for cross-file review, without executing submitted code. |
| FR-58 | The system shall enforce upload and archive limits, reject unsafe or duplicate archive paths, and exclude symlinks and selected dependency, metadata and secret files. |

Assignment review privacy refers to the intended student-specific workflow, not secure authentication or protection against impersonation. Shared notes are intended to omit identifying information, but AI output and filtering do not guarantee this.

Submission constraints: Uploads are limited to 25 MiB; standalone readable text and combined ZIP text to 1 MiB (UTF-8 byte count); ZIP archives to 100 MiB declared expanded size and 3,000 entries. Text must be valid UTF-8 or BOM-marked UTF-16 without disallowed control characters. ZIP entries are read without extracting to disk; unsafe or duplicate paths are rejected, and symlinks, selected dependency/metadata directories, `.env` variants and selected key-file extensions are excluded. Entries with binary content or unsupported encoding are listed but not sent as content. Encrypted entries that would otherwise be read are rejected; excluded entries and directory entries are skipped before that check. These checks are not comprehensive binary or secret detection.

### 3.7 Usability and Language Handling

| ID | Requirement |
|---|---|
| FR-53 | The system shall provide a responsive interface usable on desktop and mobile browsers. |
| FR-54 | The system shall support Hebrew, English, and mixed-direction text in user-generated content. |
| FR-55 | The system shall provide visible feedback for connection state, submission progress, and recoverable errors where relevant. |

---

## 4. External Interface Requirements

### 4.1 User Interface

The browser interface shall include role selection, lecture joining, a participant count, separate communication channels, poll controls, attendance workflows, recording upload and summary views, and assignment submission/review views. Lecturer-only controls shall be distinguishable from student actions.

The layout shall adapt to narrow mobile screens without requiring users to refresh the page to leave a session or access essential controls.

### 4.2 Client–Server Interface

- HTTP endpoints shall support configuration-independent operations such as health checks, roster retrieval, file uploads, and saved-record access.
- Real-time communication shall support participant updates, chat messages, poll events, and attendance updates.
- Client and server shall exchange structured data, using JSON for applicable requests and responses.
- The backend shall validate inputs and enforce the prototype's intended role-based restrictions rather than relying solely on hidden frontend controls.

### 4.3 External AI Interface

The backend shall communicate with the Google Gemini API using a server-side API key. The API key shall not be exposed to browser clients. The integration shall support recording analysis, assignment reviews, and extraction of generalized assignment learning tips.

### 4.4 File Interfaces

- The application shall accept supported audio/video recordings and PDF, readable text/source, and ZIP assignment submissions.
- The application shall accept classroom photographs for attendance sessions.
- The application shall generate CSV attendance exports and downloadable assignment notes.
- Uploads shall be validated for permitted format and size according to configurable prototype limits.

---

## 5. Data Requirements

| ID | Data requirement |
|---|---|
| DR-01 | The system shall maintain a course roster containing the student identifiers and names required for selection and attendance. |
| DR-02 | The system shall maintain active lecture participants, messages, polls, votes, and other transient session state while the backend is running. |
| DR-03 | The system shall persist saved attendance records by lecture/date in a server-managed data file or equivalent storage. |
| DR-04 | The system shall persist assignment definitions, per-student review records, and shared assignment notes in server-managed storage. |
| DR-05 | Individual submission and review records shall be separated from the shared, generalized assignment notes. |
| DR-06 | The system shall avoid including raw hall photographs in saved attendance records. |
| DR-07 | The system shall treat the roster, attendance, uploaded assignments, and AI outputs as potentially sensitive educational data. |
| DR-08 | The system shall not store the Gemini API key in frontend code or version-controlled configuration. |

### 5.1 Proposed Prototype Persistence Strategy

The initial prototype may use in-memory state for active lecture interactions and local JSON/text files for saved attendance and assignment data. A relational database is not a mandatory dependency for the initial version.

### 5.2 Data Lifecycle

Transient lecture state may be lost on server restart. Saved attendance records, assignment definitions, shared notes, and individual reviews are expected to survive a restart unless explicitly deleted. Temporary uploads shall be removed when they are no longer needed, subject to retry behavior and error handling.

---

## 6. Non-Functional Requirements

### 6.1 Performance and Responsiveness

| ID | Requirement |
|---|---|
| NFR-01 | For a normal local development network, real-time chat and poll updates should become visible to connected clients without manual refresh and with minimal perceptible delay. |
| NFR-02 | The application shall remain responsive during recording and assignment processing; long-running AI requests shall not block ordinary lecture interaction. |
| NFR-03 | The system shall provide progress or status indicators for operations whose completion may take more than a few seconds. |

### 6.2 Reliability and Error Handling

| ID | Requirement |
|---|---|
| NFR-04 | Invalid user input shall be rejected with an understandable error response. |
| NFR-05 | An unavailable or rate-limited AI service shall not cause the entire application to become unusable. |
| NFR-06 | Failure to upload or process one file shall not corrupt previously saved attendance or assignment records. |
| NFR-07 | The backend shall provide a health-check endpoint for basic service verification. |

### 6.3 Security and Privacy

| ID | Requirement |
|---|---|
| NFR-08 | AI provider credentials shall be stored in server-side environment configuration and excluded from version control. |
| NFR-09 | The backend shall validate lecture codes, chat input, file types, and other user-supplied data. |
| NFR-10 | The application shall separate student-facing private reviews from lecturer-accessible shared notes. |
| NFR-11 | The application shall inform users that AI processing sends recordings or submissions to an external service. |
| NFR-12 | The prototype shall clearly document that self-selected roles and roster identities do not provide secure authentication. |

### 6.4 Usability and Compatibility

| ID | Requirement |
|---|---|
| NFR-13 | The application shall operate in modern desktop and mobile browsers without requiring installation of a native application. |
| NFR-14 | Primary student and lecturer workflows shall remain usable on narrow screens. |
| NFR-15 | User-generated Hebrew, English, and mixed-direction text shall remain legible and correctly ordered to the extent supported by browser bidirectional-text behavior. |

### 6.5 Maintainability and Testability

| ID | Requirement |
|---|---|
| NFR-16 | The system shall separate frontend presentation, backend request handling, real-time communication, and AI integration into identifiable responsibilities. |
| NFR-17 | The project shall provide repeatable automated tests for core utilities, selected HTTP routes, and critical real-time workflows. |
| NFR-18 | The project shall document installation, configuration, local execution, testing, and known limitations. |
| NFR-19 | The frontend shall support creation of a distributable production build. |

---

## 7. System Constraints and Assumptions

### 7.1 Proposed Technology Constraints

The implementation is expected to use:

| Area | Proposed technology |
|---|---|
| Frontend | React with Vite |
| Backend | Node.js with Express |
| Real-time events | Socket.IO |
| AI integration | Google Gemini API via a server-side SDK |
| Upload handling | Multer or equivalent server-side middleware |
| Prototype storage | In-memory state and local JSON/text files |
| Automated testing | Node.js built-in test runner |
| Version control | Git and GitHub |

These are proposed implementation constraints, not statements that the components have already been built.

### 7.2 Assumptions

1. Users will have access to a modern browser and an appropriate network connection.
2. Lecturers will supply the lecture code and manage the roster used by the prototype.
3. Students may be asked to select their names from the roster rather than authenticate through a university identity provider.
4. The Gemini API will require an active API key and may have availability, quota, cost, and model restrictions.
5. Lecturers will review attendance marks rather than treat self-reported photo positions as verified identity.
6. AI-generated summaries and reviews are learning aids and may require human verification.

### 7.3 Prototype Security Boundary

The proposed academic prototype may use role selection and roster selection to demonstrate workflows. Such selections shall **not** be represented as secure identity verification. Deployment for real student records would require authenticated identities, server-enforced authorization, stronger access controls, and institutional privacy review.

---

## 8. Acceptance Criteria

The following criteria define observable evidence that the initial prototype meets its principal requirements.

| ID | Acceptance criterion | Related requirements |
|---|---|---|
| AC-01 | A lecturer and two students can join the same lecture code and observe participant-count changes. | FR-01–FR-07 |
| AC-02 | A message in Messages does not appear in Questions & Suggestions, and vice versa. | FR-08–FR-12 |
| AC-03 | A student can submit an anonymous question displayed with a generic author label, while general messages do not offer anonymity. | FR-13–FR-15 |
| AC-04 | A lecturer can create and close a poll; students can vote once per socket connection per poll; lecturers see live results and students see results after voting or closure. | FR-17–FR-23 |
| AC-05 | A lecturer can upload a hall photograph, inspect named student marks, correct attendance, and save the record. | FR-24–FR-30 |
| AC-06 | A lecturer can reopen a saved attendance date, edit the record, and export CSV data. | FR-31–FR-34 |
| AC-07 | A lecturer can upload a supported recording and obtain a structured AI summary when the provider succeeds. | FR-35–FR-41 |
| AC-08 | A lecturer can create an assignment and a student can upload a PDF, readable text/source file, or ZIP project and receive student-specific AI feedback. | FR-42–FR-48 |
| AC-09 | Generalized assignment notes persist and can be retrieved without exposing another student's individual review. | FR-49–FR-51, DR-04–DR-05 |
| AC-10 | Core workflows remain usable in a mobile browser, including leaving a lecture session. | FR-53, NFR-13–NFR-14 |
| AC-11 | Hebrew, English, and mixed-direction messages render legibly. | FR-54, NFR-15 |
| AC-12 | Automated tests can be executed using a documented command, and a frontend production build can be generated. | NFR-17–NFR-19 |
| AC-13 | Invalid requests and AI failures produce appropriate error feedback rather than false success states. | FR-16, FR-39, FR-52, NFR-04–NFR-06 |
| AC-14 | A lecturer can confirm deletion of an idle assignment and its saved records; a student cannot delete it and a busy assignment rejects deletion. | FR-56 |
| AC-15 | Readable source files and valid ZIP projects receive review feedback when Gemini succeeds; unsafe, unreadable or oversized submissions are rejected as applicable. | FR-44, FR-57–FR-58 |

### 8.1 Verification Methods

The November 30, 2026 automated execution passed 49 of 49 tests. See [Testing Strategy](Testing_Strategy.md) for verified scenarios and remaining gaps; this does not establish that every acceptance criterion is satisfied. In particular, successful AI generation for recordings and each submission format, concurrent review/deletion protection, review privacy against impersonation, and browser/mobile workflows are not established by the reported automated run. The earlier frontend build does not verify the latest revision.

Acceptance shall be evaluated using a combination of automated unit/integration tests, manual multi-browser interaction tests, mobile-browser checks, sample file uploads, and mocked or controlled AI-service responses where appropriate. A successful demonstration of a workflow does not by itself establish production-level security or reliability.

---

## 9. Out of Scope and Future Considerations

The following capabilities are not mandatory for the initial prototype:

1. University single sign-on and verified lecturer/student identities.
2. Database-backed persistence for all active and historical lecture data.
3. Institution-wide deployment, scaling, and high availability.
4. Cryptographically secure voting or verified one-vote-per-student enforcement.
5. Biometric identification, automated facial recognition, or guaranteed physical attendance verification.
6. Full administrative dashboards, audit trails, and moderation tooling.
7. Comprehensive production data-retention, consent, and compliance workflows.
8. Native iOS or Android applications.

These may be considered in subsequent releases after validation of the core workflows.

---

## 10. Requirements Traceability

| Requirement group | Primary stakeholder | Verification focus |
|---|---|---|
| FR-01–FR-07 | Lecturer, Student | Lecture joining and participant management |
| FR-08–FR-16 | Lecturer, Student | Chat separation, validation, and anonymous Q&A |
| FR-17–FR-23 | Lecturer, Student | Poll lifecycle and vote restrictions |
| FR-24–FR-34 | Lecturer, Student | Attendance marking, saving, editing, and export |
| FR-35–FR-41 | Lecturer | Recording upload, AI summary, and failure handling |
| FR-42–FR-52 | Lecturer, Student | Assignment creation, submission, private review, and shared notes |
| FR-53–FR-55 | Lecturer, Student | Mobile usability, bidirectional text, and feedback |
| FR-56–FR-58 | Lecturer, Student | Assignment deletion, project-aware review, and archive validation |
| DR-01–DR-08 | Developer, Lecturer | Data persistence, separation, and handling |
| NFR-01–NFR-19 | All stakeholders | Performance, resilience, privacy, compatibility, and testability |

Detailed use-case scenarios, component responsibilities, diagrams, and test cases may be developed in the companion project documents as part of verification of this revised requirements baseline.

---

## 11. Glossary

| Term | Definition |
|---|---|
| Lecture code | Identifier used by participants to enter the same lecture session |
| Lecture session | Shared context containing participants and interactive lecture activities |
| Roster | Predefined list of students available for identity selection |
| Anonymous Q&A | Question or suggestion displayed without the student's name to other participants |
| Poll | Lecturer-created question with selectable answer options |
| Attendance mark | Student-selected position on a hall photograph used for lecturer review |
| AI summary | Structured learning summary generated from a lecture recording |
| AI assignment review | Formative feedback generated from an assignment submission and instructions |
| Shared assignment notes | Generalized learning tips associated with an assignment, intended to omit identifying information |
| Gemini API | External AI service used for recording analysis and assignment feedback |
| Prototype | Initial demonstration system with documented security and operational limitations |

---

**End of Software Requirements Specification — Revised Baseline**
