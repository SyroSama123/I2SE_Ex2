# Low-Level Class Diagrams and Sequence Diagrams – LectureHub

## 1. Introduction

This document describes the low-level design of LectureHub through a class diagram and several sequence diagrams.

The class diagram defines the main data entities, their attributes, operations, and relationships. The sequence diagrams describe how the system components cooperate to perform important operations.

The diagrams cover the following functionality:

- Joining a lecture.
- Sending and receiving chat messages.
- Creating and participating in polls.
- Managing photo-based attendance.
- Uploading lecture recordings and generating AI summaries.

The diagrams represent the logical structure and behavior of the application. They do not imply that every entity is implemented as a separate JavaScript class.

## 2. Low-Level Class Diagram

### 2.1 Main Domain Classes

The following diagram describes the main entities managed by LectureHub and their relationships.

```mermaid
classDiagram
    class Lecture {
        +String code
        +Message[] messages
        +Poll poll
        +Participant[] participants
        +AttendancePhoto attendancePhoto
        +AttendanceRecord[] attendanceRecords
        +Recording[] recordings
        +getSnapshot()
        +addParticipant(participant)
        +removeParticipant(participantId)
    }

    class Participant {
        +String id
        +String name
        +String role
        +String socketId
        +Date joinedAt
    }

    class Student {
        +String studentId
        +String name
    }

    class Lecturer {
        +String name
        +String role
    }

    class Message {
        +String id
        +String senderId
        +String senderName
        +String kind
        +String body
        +Date timestamp
    }

    class Poll {
        +String id
        +String question
        +PollOption[] options
        +Integer totalVotes
        +Boolean active
        +create()
        +vote(participantId, optionIndex)
        +close()
    }

    class PollOption {
        +String text
        +Integer votes
    }

    class AttendancePhoto {
        +String filename
        +String imagePath
        +Date uploadedAt
    }

    class AttendanceRecord {
        +String studentId
        +String studentName
        +Number x
        +Number y
        +String method
        +Date timestamp
    }

    class Recording {
        +String id
        +String filename
        +String mimeType
        +Number size
        +String status
        +String error
        +LectureSummary summary
        +updateStatus(status)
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
        +getStudents()
        +findStudent(studentId)
    }

    Participant <|-- Student
    Participant <|-- Lecturer
    Lecture "1" o-- "0..*" Participant : has
    Lecture "1" o-- "0..*" Message : contains
    Lecture "1" o-- "0..1" Poll : has
    Poll "1" *-- "2..*" PollOption : contains
    Lecture "1" o-- "0..1" AttendancePhoto : uses
    Lecture "1" o-- "0..*" AttendanceRecord : tracks
    Lecture "1" o-- "0..*" Recording : contains
    Recording "1" *-- "0..1" LectureSummary : generates
    LectureSummary "1" *-- "0..*" Definition : contains
    LectureSummary "1" *-- "0..*" Section : contains
    StudentRoster "1" o-- "0..*" Student : contains
    Student "1" --> "0..*" AttendanceRecord : associated with
```

### 2.2 Class Descriptions

#### Lecture

Represents an individual lecture session, identified by a unique lecture code.

It acts as the central container for lecture-related information, including connected participants, chat messages, polls, attendance information, and recordings.

#### Participant

Represents a user connected to a lecture. A participant has an identifier, display name, role, and Socket.IO connection identifier.

Students and lecturers are represented as specialized participant roles.

#### Student and Lecturer

Represent the two types of users who can participate in a lecture.

- **Student:** Joins a lecture using a name selected from the course roster and can send messages, vote in polls, and mark attendance.
- **Lecturer:** Can manage lecture activities, create and close polls, manage attendance, and upload recordings.

#### Message

Represents a message sent by a participant. It includes the sender's information, message category, content, and timestamp.

The supported message categories are questions, suggestions, and regular messages.

#### Poll and PollOption

A poll represents a question published by a lecturer. It contains multiple answer options and tracks the number of votes received by each option.

The poll also maintains its active or closed state.

#### AttendancePhoto and AttendanceRecord

AttendancePhoto represents the lecture hall photograph uploaded by the lecturer.

AttendanceRecord represents a student's attendance information, including the student's identifier, name, selected image coordinates, attendance method, and timestamp.

The attendance method distinguishes between photo-based and manually entered attendance.

#### Recording

Represents an audio or video recording uploaded by a lecturer.

It stores file metadata, processing status, error information, and the generated summary when processing succeeds.

Possible processing statuses include uploaded, processing, completed, and failed.

#### LectureSummary

Represents the structured summary generated by the Gemini API. It contains an overview, key points, definitions, timestamped sections, and study points.

#### StudentRoster

Represents the course roster loaded from the server's JSON data file. It provides the student information used during lecture joining and attendance management.

---

## 3. Sequence Diagrams

### 3.1 Student Joins a Lecture

This sequence describes how a student connects to a lecture using the lecture code and their selected name.

```mermaid
sequenceDiagram
    actor Student
    participant UI as React Frontend
    participant Socket as Socket.IO Client
    participant Server as Express / Socket.IO Server
    participant Roster as Student Roster
    participant Lecture as Lecture State

    Student->>UI: Enter name and lecture code
    UI->>Socket: Connect to server
    Socket->>Server: Establish connection

    Student->>UI: Submit joining form
    UI->>Socket: emit lecture:join
    Socket->>Server: lecture:join(form)

    Server->>Roster: Validate selected student
    Roster-->>Server: Student information

    alt Valid joining request
        Server->>Lecture: Get or create lecture
        Server->>Lecture: Add participant
        Server->>Lecture: Update participant count
        Server-->>Socket: Return lecture state
        Socket-->>UI: Joining successful
        UI-->>Student: Display lecture workspace
        Server-->>Socket: Broadcast updated lecture state
    else Invalid joining request
        Server-->>Socket: Return error
        Socket-->>UI: Display validation error
        UI-->>Student: Show error message
    end
```

**Main steps:**

1. The student enters their name and lecture code.
2. The frontend establishes a Socket.IO connection.
3. The frontend emits the `lecture:join` event.
4. The server validates the student's information against the roster.
5. The server adds the participant to the corresponding lecture.
6. The server returns the lecture state and updates the participant count.
7. The frontend displays the lecture workspace.

### 3.2 Sending a Chat Message

This sequence describes how a participant sends a message and how the message becomes visible to other participants.

```mermaid
sequenceDiagram
    actor Sender
    participant UI as React Frontend
    participant Socket as Socket.IO Client
    participant Server as Socket.IO Server
    participant Lecture as Lecture State
    actor Other as Other Participants

    Sender->>UI: Enter message and select category
    UI->>Socket: emit chat:send
    Socket->>Server: chat:send(kind, body)

    Server->>Lecture: Validate and store message
    Lecture-->>Server: Message created

    Server-->>Socket: Acknowledge message
    Server-->>Other: Broadcast chat:new
    Server-->>Sender: Broadcast chat:new

    Socket-->>UI: Receive chat:new
    UI-->>Sender: Display new message

    Other->>Other: Display new message
```

**Main steps:**

1. A participant writes a message and selects its category.
2. The frontend emits the `chat:send` event.
3. The server processes the message and associates it with the sender.
4. The message is added to the lecture's message collection.
5. The server broadcasts the `chat:new` event.
6. All connected participants in the lecture receive the message and update their chat interfaces.

### 3.3 Creating and Voting in a Poll

This sequence describes how a lecturer creates a poll and how students submit their votes.

```mermaid
sequenceDiagram
    actor Lecturer
    actor Student
    participant UI as React Frontend
    participant Socket as Socket.IO Client
    participant Server as Socket.IO Server
    participant Poll as Poll Data

    Lecturer->>UI: Enter poll question and options
    UI->>Socket: emit poll:create
    Socket->>Server: poll:create(question, options)

    Server->>Poll: Create poll
    Poll-->>Server: Poll created

    Server-->>UI: Acknowledge creation
    Server-->>Student: Broadcast updated lecture state
    Server-->>Lecturer: Broadcast updated lecture state

    Student->>UI: Select an answer
    UI->>Socket: emit poll:vote
    Socket->>Server: poll:vote(pollId, optionIndex)

    Server->>Poll: Validate and record vote
    Poll-->>Server: Updated vote count

    Server-->>Student: Acknowledge vote
    Server-->>Lecturer: Broadcast updated results
    Server-->>Student: Broadcast updated results

    Lecturer->>UI: Close poll
    UI->>Socket: emit poll:close
    Socket->>Server: poll:close

    Server->>Poll: Set active = false
    Server-->>Student: Broadcast closed poll state
    Server-->>Lecturer: Broadcast closed poll state
```

**Main steps:**

1. The lecturer enters a question and its possible answers.
2. The frontend emits `poll:create`.
3. The server creates the poll and broadcasts the updated lecture state.
4. Students receive the poll and select an answer.
5. The frontend emits `poll:vote` with the poll identifier and selected option index.
6. The server records the vote and updates the results.
7. The updated results are distributed to participants.
8. The lecturer can close the poll using `poll:close`.

### 3.4 Marking Attendance Using a Lecture Hall Photograph

This sequence describes the photo-based attendance workflow.

```mermaid
sequenceDiagram
    actor Lecturer
    actor Student
    participant UI as React Frontend
    participant API as Express HTTP API
    participant Attendance as Attendance Management
    participant Storage as Temporary File Storage
    participant Socket as Socket.IO Server

    Lecturer->>UI: Select lecture hall photograph
    UI->>API: Upload photograph
    API->>Storage: Save photograph
    Storage-->>API: Photograph location
    API->>Attendance: Associate photograph with lecture
    Attendance-->>API: Upload successful
    API-->>UI: Return upload result

    Student->>UI: View attendance photograph
    UI->>API: Request photograph
    API->>Storage: Retrieve photograph
    Storage-->>API: Photograph data
    API-->>UI: Return photograph

    Student->>UI: Select position and confirm
    UI->>Attendance: Submit attendance information
    Attendance->>Attendance: Validate request
    Attendance->>Attendance: Check for existing record

    alt No existing attendance record
        Attendance->>Attendance: Create attendance record
        Attendance-->>UI: Attendance confirmed
        Attendance->>Socket: Notify lecture participants
        Socket-->>UI: Update attendance information
    else Attendance already exists
        Attendance-->>UI: Reject duplicate record
        UI-->>Student: Display attendance error
    end

    Lecturer->>UI: View attendance overview
    UI->>Attendance: Request attendance information
    Attendance-->>UI: Return attendance records
    UI-->>Lecturer: Display student names and pins
```

**Main steps:**

1. The lecturer uploads a photograph of the lecture hall.
2. The server stores the photograph and associates it with the lecture.
3. Students retrieve and view the photograph.
4. Each student selects their approximate position and confirms attendance.
5. The server checks whether an attendance record already exists for that student.
6. If valid, the server creates an attendance record.
7. Attendance information is updated and made available to the lecturer.
8. The lecturer can view the attendance overview and make manual adjustments.

The lecturer can also mark students present manually, remove attendance records, and export the attendance list as a CSV file.

### 3.5 Uploading a Recording and Generating an AI Summary

This sequence describes the recording upload and AI summarization workflow.

```mermaid
sequenceDiagram
    actor Lecturer
    actor Student
    participant UI as React Frontend
    participant API as Express HTTP API
    participant Upload as Multer Upload Handler
    participant Processor as Recording Processor
    participant Storage as Temporary File Storage
    participant Gemini as Google Gemini API
    participant Socket as Socket.IO Server
    participant Lecture as Lecture State

    Lecturer->>UI: Select audio/video recording
    UI->>API: POST /api/lectures/{code}/recordings
    API->>Upload: Validate and receive recording
    Upload->>Storage: Save temporary file
    Storage-->>Upload: File information

    Upload-->>API: Upload completed
    API->>Lecture: Create recording metadata
    API-->>UI: Return HTTP 202 Accepted

    API->>Processor: Start background processing
    Processor->>Lecture: Set status = processing
    Processor->>Socket: Broadcast recording status
    Socket-->>Student: Update recording status
    Socket-->>Lecturer: Update recording status

    Processor->>Gemini: Upload recording for analysis
    Gemini-->>Processor: File processing status

    Processor->>Gemini: Request structured summary
    Gemini-->>Processor: Generated summary

    alt Processing successful
        Processor->>Lecture: Store summary and completed status
        Processor->>Storage: Delete temporary recording
        Processor->>Socket: Broadcast completed status
        Socket-->>Student: Update recording information
        Socket-->>Lecturer: Update recording information
        Student->>UI: Open generated summary
        UI-->>Student: Display summary
    else Processing failed
        Processor->>Lecture: Store error and failed status
        Processor->>Socket: Broadcast failed status
        Socket-->>Lecturer: Display processing failure
        Lecturer->>UI: Retry processing
        UI->>API: Submit retry request
        API->>Processor: Restart processing
    end
```

**Main steps:**

1. The lecturer selects an audio or video recording.
2. The frontend uploads the file using the HTTP API.
3. Multer receives and temporarily stores the uploaded file.
4. The server creates recording metadata and returns an HTTP 202 response.
5. The recording processor begins processing in the background.
6. The backend uploads the recording to the Gemini API.
7. Gemini processes the recording and generates a structured summary.
8. The backend stores the summary and updates the recording status.
9. The server broadcasts the updated status to connected participants.
10. Students and lecturers can access the completed summary.
11. If processing fails, the failure is recorded and the lecturer can retry when the original file remains available.

---

## 4. Design Considerations and Limitations

The diagrams describe the logical design of the current LectureHub prototype.

The following implementation details should be considered:

- **In-memory data:** Lecture information, participants, messages, polls, votes, and attendance records are maintained in server memory. They are not persisted in a database.
- **Temporary media storage:** Uploaded recordings and attendance photographs use temporary server storage.
- **Prototype authentication:** Student and lecturer roles are not protected by a full authentication system. The current role checks should not be considered secure authorization.
- **Attendance verification:** Photo-based attendance records a student-selected position on the lecture hall photograph. It does not independently verify the student's identity or physical presence.
- **AI dependency:** Recording summarization depends on the availability of the external Gemini API.

The diagrams therefore represent the current application's logical behavior while acknowledging its prototype-level implementation.

## 5. Summary

The class diagram defines the main data entities and their relationships, including lectures, participants, messages, polls, attendance records, recordings, and AI-generated summaries.

The sequence diagrams illustrate the interactions between users, the React frontend, the Express and Socket.IO backend, temporary file storage, and the Gemini API.

Together, these diagrams provide a low-level view of LectureHub's structure and the execution of its main workflows.
