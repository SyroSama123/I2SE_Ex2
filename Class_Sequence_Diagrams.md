# Low-Level Class Diagrams and Sequence Diagrams – LectureHub

## 1. Introduction

This document describes the current low-level design of LectureHub using a logical class diagram and sequence diagrams. LectureHub is a React/Vite web application with a Node.js/Express HTTP API, Socket.IO real-time communication, and Google Gemini integration.

The diagrams cover:

- Joining a lecture using the course roster.
- Separate **Questions & Suggestions** and **Messages** chat channels, including anonymous student Q&A.
- Creating, voting in, and closing live polls.
- Photo-based attendance, manual attendance management, and saved attendance history.
- Uploading recordings and generating AI lecture summaries.
- Creating assignments and obtaining AI-generated assignment reviews.

**Implementation note:** These are *logical domain classes*, not necessarily JavaScript `class` declarations. The current server uses ordinary objects, arrays, `Map` instances, Socket.IO socket data, HTTP handlers, and helper functions. Relationships indicate data ownership or association, not an implemented inheritance hierarchy.

## 2. Low-Level Class Diagram

### 2.1 Main Domain Entities

```mermaid
classDiagram
    class Lecture {
        +String code
        +Message[] messages
        +Poll poll
        +Map votes
        +Recording[] recordings
        +AttendanceSession attendance
        +getSnapshot(viewer)
        +broadcastState()
    }
    class Participant {
        +String socketId
        +String lectureCode
        +String name
        +String role
        +String studentId
        +String votedPollId
    }
    class Student {
        +String id
        +String firstName
        +String lastName
        +String name
        +String email
    }
    class Message {
        +String id
        +String author
        +String role
        +String kind
        +String chatChannel
        +Boolean anonymous
        +String body
        +String createdAt
    }
    class Poll {
        +String id
        +String question
        +String[] options
        +Boolean active
        +String createdAt
        +vote(optionIndex)
        +close()
    }
    class AttendanceSession {
        +String sessionDate
        +Boolean reopened
        +Number historyVersion
        +AttendancePhoto photo
        +Map records
        +save()
        +reopen(date)
        +closeReopenedDate()
    }
    class AttendancePhoto {
        +String id
        +String filename
        +String mimeType
        +Buffer data
        +String uploadedAt
    }
    class AttendanceRecord {
        +String studentId
        +String method
        +Number x
        +Number y
        +String markedAt
        +String markedBy
    }
    class SavedAttendance {
        +String date
        +String savedAt
        +SavedStudentStatus[] students
    }
    class SavedStudentStatus {
        +String id
        +String status
    }
    class Recording {
        +String id
        +String filename
        +String mimeType
        +Number size
        +String status
        +String error
        +String createdAt
        +String completedAt
        +String filePath
        +LectureSummary summary
    }
    class LectureSummary {
        +String overview
        +String[] keyPoints
        +Definition[] definitions
        +Section[] sections
        +String[] studyPoints
    }
    class Definition {
        +String term
        +String definition
    }
    class Section {
        +String timestamp
        +String title
        +String summary
    }
    class StudentRoster {
        +Student[] students
        +findStudent(studentId)
    }
    class Assignment {
        +String id
        +String title
        +String description
        +String instructions
        +Number submissionCount
        +Number sharedNotesCount
        +String lastSubmissionAt
    }
    class AssignmentSubmission {
        +String id
        +String assignmentId
        +String studentId
        +String filename
        +String submittedAt
        +AssignmentReview review
    }
    class AssignmentReview {
        +Object review
        +String[] sharedNotes
    }

    Lecture "1" o-- "0..*" Message : stores
    Lecture "1" o-- "0..1" Poll : current poll
    Lecture "1" *-- "1" AttendanceSession : current attendance
    Lecture "1" o-- "0..*" Recording : recordings
    Lecture "1" --> "0..*" Participant : connected sockets
    Participant --> Student : roster identity when student
    AttendanceSession "1" o-- "0..1" AttendancePhoto : current photo
    AttendanceSession "1" o-- "0..*" AttendanceRecord : present students
    SavedAttendance "1" *-- "0..*" SavedStudentStatus : snapshot
    StudentRoster "1" o-- "0..*" Student : roster
    Student "1" --> "0..*" AttendanceRecord : identified by studentId
    Recording "1" o-- "0..1" LectureSummary : generated result
    LectureSummary "1" *-- "0..*" Definition : definitions
    LectureSummary "1" *-- "0..*" Section : sections
    Assignment "1" o-- "0..*" AssignmentSubmission : submissions
    AssignmentSubmission "1" *-- "1" AssignmentReview : private review
    Student "1" --> "0..*" AssignmentSubmission : submits
    Lecture "1" --> "0..*" Assignment : associated by lecture code
```

### 2.2 Entity Descriptions

#### Lecture and Participant

`Lecture` is the server-side session state identified by a lecture code. It holds the shared message collection, current poll, vote totals, recordings, and current attendance session. Connected participants are tracked separately through Socket.IO rooms, socket metadata, and a participants map. The `snapshot(code, viewer)` function builds a client-facing, role-aware view; `broadcastState(code)` sends each connected user their appropriate snapshot.

`Participant` is a logical representation of socket metadata. A student must select an identity from `StudentRoster`; a lecturer supplies a display name. Lecturer and student are **roles**, not implemented subclasses. The current role selection is not secure authentication.

#### Message and Chat Channels

`Message` stores `id`, `author`, `role`, `kind`, `chatChannel`, `anonymous`, `body`, and `createdAt`. Two channels are supported:

- `qa`: questions and suggestions (`kind = question` or `suggestion`). Students may post anonymously; the public author becomes `Anonymous Student`.
- `messages`: regular chat (`kind = message`). Anonymous posting is disabled.

The backend stores both channels in one bounded message array (most recent 300 messages), then exposes separate `messages` and `questionMessages` arrays in lecture snapshots. Anonymous posting hides the student name in the public message; it is **not a guarantee of anonymity from the server or other infrastructure**.

#### Poll

The lecture has one current poll at a time, containing an ID, question, answer strings, active state, and creation time. Vote totals are kept separately in a `Map` indexed by option number. A student's `votedPollId` is stored on their socket to prevent a second vote from the same connection in the same poll; this is not durable identity-based vote enforcement across reconnections.

#### AttendanceSession, AttendancePhoto, and AttendanceRecord

The current `AttendanceSession` contains a session date, optional hall photograph, a map of present students, a reopened-date flag, and a history version. An attendance photo is held as an in-memory buffer. Student photo tags use normalized `x` and `y` coordinates between 0 and 1. Records can also be marked manually by a lecturer.

Students receive their own attendance record and general attendance information, while lecturers receive the full named record list. When attendance is saved, the server persists a date-specific snapshot of the roster's present/absent statuses to an attendance-history JSON file. Lecturers can browse history, edit saved records, reopen a past date, close a reopened date, and export CSV. This is an important exception to the otherwise mostly in-memory lecture state.

#### Recording and LectureSummary

A `Recording` holds upload metadata, status (`uploaded`, `processing`, `completed`, or `failed`), optional error, and structured AI summary. Its local `filePath` is internal and excluded from client snapshots. Successful processing deletes the local temporary recording; failed processing retains it when possible for retry. The lecture's in-memory recording history is capped at 20 entries.

#### Assignment, AssignmentSubmission, and AssignmentReview

Lecturers can create assignments with identifiers, titles, descriptions, and instructions. Assignment data is stored on disk under the server's assignment data directory. Students can upload supported assignment documents for Gemini-based review. The generated review is saved privately under that student's submission directory. Non-identifying shared learning notes are maintained separately and can inform subsequent reviews. A per-assignment queue serializes review updates to avoid concurrent modification conflicts.

#### StudentRoster

`StudentRoster` is loaded from server-side JSON and supplies student IDs, names, and other roster details used for joining, attendance, and assignment submission validation.

---

## 3. Sequence Diagrams

### 3.1 Student Joins a Lecture

```mermaid
sequenceDiagram
    actor Student
    participant UI as React Frontend
    participant Socket as Socket.IO Client
    participant Server as Socket.IO Server
    participant Roster as Student Roster
    participant State as Lecture State

    Student->>UI: Select roster identity and enter lecture code
    UI->>Socket: Connect
    Socket->>Server: Socket.IO connection
    UI->>Socket: emit lecture:join(code, name, role, studentId)
    Socket->>Server: lecture:join
    Server->>Server: Validate lecture code and role
    Server->>Roster: Look up studentId
    alt Valid student and code
        Roster-->>Server: Student name and ID
        Server->>Server: Leave previous room if needed
        Server->>State: Get or create lecture
        Server->>Server: Join room and set socket metadata
        Server-->>Socket: ack(ok, name, state snapshot)
        Server->>Socket: Broadcast role-aware lecture:state
        Socket-->>UI: Render lecture workspace
    else Invalid request
        Server-->>Socket: ack(error)
        Socket-->>UI: Display validation error
    end
```

The server normalizes and validates the lecture code, validates the selected roster identity, joins the Socket.IO room, and returns a lecture snapshot. The server creates the in-memory lecture state on demand; joining does not require a separately persisted lecture record.

### 3.2 Sending a Message or Anonymous Question

```mermaid
sequenceDiagram
    actor Sender
    participant UI as React Frontend
    participant Socket as Socket.IO Client
    participant Server as Socket.IO Server
    participant State as Lecture State
    actor Peers as Lecture Participants

    Sender->>UI: Choose Questions & Suggestions or Messages
    opt Questions & Suggestions channel
        Sender->>UI: Choose question or suggestion
        opt Student selects anonymous posting
            Sender->>UI: Enable Send anonymously
        end
    end
    Sender->>UI: Type and send content
    UI->>Socket: emit chat:send(kind, body, chatChannel, anonymous)
    Socket->>Server: chat:send
    Server->>Server: Require joined lecture and nonempty body
    alt Invalid request
        Server-->>Socket: ack(error)
    else Valid request
        Server->>Server: Normalize channel and kind
        Server->>Server: Allow anonymity only for student Q&A
        Server->>State: Append message, retain latest 300
        Server-->>Socket: ack(ok)
        Server-->>Peers: Broadcast chat:new(message)
        Server-->>Sender: Broadcast chat:new(message)
        Note over UI,Peers: Clients route by chatChannel
    end
```

The **Messages** channel always uses `kind = message` and `anonymous = false`. The **Questions & Suggestions** channel accepts `question` or `suggestion`; student anonymity is enforced server-side. Both channels are distributed via `chat:new`, while snapshots expose their messages separately.

### 3.3 Creating, Voting in, and Closing a Poll

```mermaid
sequenceDiagram
    actor Lecturer
    actor Student
    participant UI as React Frontend
    participant Socket as Socket.IO Client
    participant Server as Socket.IO Server
    participant Poll as Lecture Poll State

    Lecturer->>UI: Enter question and options
    UI->>Socket: emit poll:create(question, options)
    Socket->>Server: poll:create
    Server->>Server: Require lecturer and validate input
    Server->>Poll: Replace current poll, reset votes
    Server-->>Socket: ack(ok)
    Server-->>UI: Broadcast lecture:state
    Student->>UI: Choose answer
    UI->>Socket: emit poll:vote(pollId, optionIndex)
    Socket->>Server: poll:vote
    Server->>Server: Require student, active poll, valid option
    Server->>Server: Check votedPollId on this socket
    alt Eligible vote
        Server->>Poll: Increment option count
        Server->>Server: Set socket votedPollId
        Server-->>Socket: ack(ok)
        Server-->>UI: Broadcast updated lecture:state
    else Duplicate or invalid vote
        Server-->>Socket: ack(error)
    end
    Lecturer->>UI: Close poll
    UI->>Socket: emit poll:close
    Socket->>Server: poll:close
    Server->>Poll: Set active to false
    Server-->>UI: Broadcast updated lecture:state
```

Only lecturers can create or close polls, and only students can vote. The current implementation restricts repeat voting per socket connection for a given poll.

### 3.4 Photo-Based and Manual Attendance

```mermaid
sequenceDiagram
    actor Lecturer
    actor Student
    participant UI as React Frontend
    participant API as Express HTTP API
    participant Socket as Socket.IO Server
    participant Attendance as Attendance Session

    Lecturer->>UI: Select lecture hall photo
    UI->>API: POST /api/lectures/{code}/attendance/photo
    API->>API: Check lecturer role and validate upload
    API->>Attendance: Replace current photo and clear photo pins
    API->>Socket: broadcastState(code)
    API-->>UI: HTTP 201
    Student->>UI: Open hall photo
    UI->>API: GET /api/lectures/{code}/attendance/photo/{photoId}
    API-->>UI: Image bytes
    Student->>UI: Select position on image
    UI->>Socket: emit attendance:tag(photoId, x, y)
    Socket->>Attendance: Validate student, photo, coordinates, duplicate
    alt Valid first tag
        Attendance->>Attendance: Store photo-based attendance record
        Socket-->>UI: ack(ok)
        Socket-->>UI: Broadcast role-aware lecture:state
    else Invalid or duplicate
        Socket-->>UI: ack(error)
    end
    opt Student removes own photo pin
        UI->>Socket: emit attendance:untag
        Socket->>Attendance: Remove student's photo tag
    end
    opt Lecturer marks or removes attendance manually
        UI->>Socket: emit attendance:mark or attendance:remove
        Socket->>Attendance: Update selected roster student's record
        Socket-->>UI: Broadcast lecture:state
    end
```

Students can place at most one attendance record for themselves, and may remove their own photo-based tag. Lecturer operations use `attendance:mark` and `attendance:remove`. Student snapshots do not disclose other students' named attendance records or positions.

### 3.5 Saving, Reopening, and Exporting Attendance History

```mermaid
sequenceDiagram
    actor Lecturer
    participant UI as React Frontend
    participant API as Express HTTP API
    participant Current as Attendance Session
    participant History as Attendance History JSON
    participant Socket as Socket.IO Server

    Lecturer->>UI: Save attendance
    UI->>API: POST /api/lectures/{code}/attendance/save
    API->>Current: Collect present IDs for session date
    API->>History: Persist dated roster status snapshot
    API->>Current: Clear photo and finalize session
    API->>Socket: Broadcast updated lecture:state
    API-->>UI: ok
    Lecturer->>UI: Open attendance calendar
    UI->>API: GET /api/lectures/{code}/attendance/history
    API->>History: Read saved dates
    API-->>UI: Dates and attendance totals
    opt Lecturer reopens past date
        UI->>API: POST /api/lectures/{code}/attendance/reopen
        API->>API: Validate date and unsaved current work
        API->>History: Load saved records
        API->>Current: Set reopened date and records
        API-->>UI: ok
        Note over Lecturer,Current: Lecturer can adjust attendance
        alt Save reopened session
            UI->>API: POST /api/lectures/{code}/attendance/save
            API->>History: Update saved date
        else Close without saving
            UI->>API: POST /api/lectures/{code}/attendance/close
            API->>Current: Restore today's session
        end
    end
    Lecturer->>UI: Export attendance
    UI->>API: GET /api/lectures/{code}/attendance/export
    API-->>UI: CSV of present and absent students
```

Attendance history is persisted in a server-side JSON file, unlike ordinary live chat and poll state. History APIs are lecturer-restricted by the application's prototype role checks. The server also supports viewing and editing an individual saved date.

### 3.6 Uploading a Recording and Generating an AI Summary

```mermaid
sequenceDiagram
    actor Lecturer
    actor Student
    participant UI as React Frontend
    participant API as Express HTTP API
    participant Upload as Multer
    participant Temp as Temporary Disk Storage
    participant Processor as Recording Processor
    participant Gemini as Gemini API
    participant State as Lecture State
    participant Socket as Socket.IO Server

    Lecturer->>UI: Select recording
    UI->>API: POST /api/lectures/{code}/recordings
    API->>API: Check lecturer role and Gemini configuration
    API->>Upload: Validate recording
    Upload->>Temp: Store uploaded file
    API->>State: Add recording with uploaded status
    API->>Socket: Broadcast lecture:state
    API-->>UI: HTTP 202 Accepted
    API->>Processor: processRecording(code, recording)
    Processor->>State: Set processing status
    Processor->>Socket: Broadcast lecture:state
    Processor->>Gemini: Upload file and request structured summary
    Gemini-->>Processor: Processing and summary response
    alt Success
        Processor->>State: Store summary and completed status
        Processor->>Temp: Delete local recording
        Processor->>Socket: Broadcast lecture:state
        Student->>UI: Open completed summary
        UI-->>Student: Display generated summary
    else Failure
        Processor->>State: Store failed status and error
        Note over Processor,Temp: Retain local file for retry when available
        Processor->>Socket: Broadcast lecture:state
        opt Lecturer retries failed recording
            Lecturer->>UI: Retry
            UI->>API: POST /api/lectures/{code}/recordings/{recordingId}/retry
            API->>API: Validate retry and original file
            API-->>UI: HTTP 202 Accepted
            API->>Processor: Restart processing
        end
    end
```

The upload endpoint responds before AI processing completes. The server broadcasts status changes using `lecture:state`. Successful recordings have their temporary local files removed; failed recordings can be retried if their original file is still present.

### 3.7 Creating an Assignment and Requesting AI Review

```mermaid
sequenceDiagram
    actor Lecturer
    actor Student
    participant UI as React Frontend
    participant API as Express HTTP API
    participant Files as Assignment Disk Storage
    participant Queue as Per-Assignment Queue
    participant Gemini as Gemini API

    Lecturer->>UI: Enter assignment ID, title, and instructions
    UI->>API: POST /api/lectures/{code}/assignments
    API->>API: Check lecturer role and validate assignment
    API->>Files: Persist assignment metadata and instructions
    API-->>UI: Assignment created
    Student->>UI: Open assignment and choose document
    UI->>API: POST /api/lectures/{code}/assignments/{id}/submissions
    API->>API: Validate student, file, assignment, Gemini configuration
    API->>Queue: Acquire assignment-specific review lock
    Queue->>Files: Read instructions and shared learning notes
    Queue->>Gemini: Analyze submission against instructions
    Gemini-->>Queue: Private review and suggested shared notes
    alt Review succeeds
        Queue->>Files: Save private student review
        Queue->>Queue: Filter identifying information from shared notes
        Queue->>Files: Append safe shared notes and update counts
        Queue-->>API: Review result
        API-->>UI: Return review and submission ID
        UI-->>Student: Display AI feedback
    else Review fails
        Queue-->>API: Error
        API-->>UI: HTTP error response
    end
    API->>API: Remove temporary uploaded submission file
```

Assignments and private reviews are stored on disk. The AI review uses assignment instructions as the authoritative evaluation criteria; shared notes are supplementary. The server serializes reviews per assignment to keep the shared notes and submission counters consistent.

---

## 4. Design Considerations and Limitations

- **Hybrid storage:** Live lectures, messages, polls, vote totals, recordings metadata, and current attendance sessions are primarily in memory. Attendance history and assignment data are persisted to server-side files. Restarting the server can lose live state.
- **Two chat channels:** Q&A and regular messages are distinct in the client and snapshots but share a bounded backend message collection. Anonymous Q&A changes the displayed author; it does not provide strong cryptographic anonymity.
- **Prototype authentication:** Lecturer/student permissions rely on the current prototype identity and role mechanisms rather than a full authenticated account system. Role checks alone do not establish secure authorization.
- **Vote enforcement:** Duplicate votes are blocked using per-socket `votedPollId`; reconnecting may bypass this restriction.
- **Attendance accuracy:** Students self-select positions on a photograph. The app does not independently verify physical presence or identity. Attendance history is persisted, but this does not make the attendance process tamper-proof.
- **Privacy:** Student attendance views are restricted; lecturer views contain named records. Assignment reviews are stored by student ID. Public anonymous questions should not be interpreted as anonymous to backend operators.
- **Media lifecycle:** Attendance photos are stored as in-memory buffers. Recordings and assignment uploads use temporary disk files. Successfully processed recordings are deleted locally, while failed recording files may remain for retry.
- **AI dependency:** Recording summaries and assignment reviews require configured access to Gemini and can fail due to external service errors or processing limits.
- **Automated testing:** The project currently has 12 passing automated tests, including tests for chat separation, anonymous Q&A, lecture joining, poll behavior, text direction, and selected HTTP endpoints. A successful frontend production build has also been reported. These checks do not cover every workflow end-to-end.

## 5. Summary

The updated logical class diagram models LectureHub's current entities, including channel-aware messages, anonymous Q&A, poll voting, photo attendance, persistent attendance history, recordings, and AI-reviewed assignments.

The sequence diagrams describe seven key workflows across the React frontend, Socket.IO server, Express HTTP API, file storage, and Gemini API. Together, they document the present prototype's low-level design without implying that logical entities are implemented as separate JavaScript classes or that prototype-level authorization guarantees production-grade security.