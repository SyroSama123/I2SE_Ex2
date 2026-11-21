# Main Software Components – LectureHub

## 1. Introduction

LectureHub is a web-based platform designed to support interaction between lecturers and students during university lectures. The system provides real-time communication, interactive polls, attendance management, and AI-generated summaries of recorded lectures.

The application is divided into three main architectural areas:

- **Frontend:** Provides the user interface and handles user interaction.
- **Backend:** Manages lecture sessions, communication, attendance, file uploads, and application data.
- **External AI Service:** Processes uploaded lecture recordings and generates summaries using Google's Gemini API.

The following sections describe the main software components and their responsibilities.

## 2. Frontend Components

### 2.1 Main Application Component

**Technology:** React

The main application component coordinates the frontend and manages the overall application state. It handles the transition between the lecture joining screen and the main lecture interface.

Its responsibilities include:

- Managing user information, including name, role, and lecture code.
- Establishing and maintaining the Socket.IO connection.
- Managing lecture data received from the backend.
- Coordinating the chat, polls, attendance, and recording interfaces.
- Providing logout functionality and resetting the application state when a user leaves a lecture.

### 2.2 Lecture Joining Component

**Technology:** React

This component provides the interface through which users enter a lecture.

Its responsibilities include:

- Allowing lecturers to enter their name and lecture code.
- Allowing students to select their name from the course roster.
- Retrieving the student roster from the backend.
- Submitting the joining request to the server.
- Displaying validation errors when the provided information is invalid.

### 2.3 Chat Component

**Technology:** React, Socket.IO Client

The chat component enables students and lecturers to communicate during an active lecture.

Its responsibilities include:

- Sending messages to the backend.
- Displaying messages received from other participants.
- Supporting different message types, including questions, suggestions, and regular messages.
- Updating the chat interface in real time without requiring a page refresh.

### 2.4 Poll Component

**Technology:** React, Socket.IO Client

The poll component provides interactive questions that lecturers can publish during a lecture.

Its responsibilities include:

- Allowing lecturers to create polls with multiple answer options.
- Allowing students to submit votes.
- Displaying voting results.
- Preventing students from voting more than once in the same poll.
- Allowing lecturers to close active polls.

### 2.5 Attendance Component

**Technology:** React, Socket.IO Client, HTTP API

The attendance component provides a photo-based attendance mechanism.

Its responsibilities include:

- Displaying the photograph of the lecture hall uploaded by the lecturer.
- Allowing students to select their approximate position on the photograph and confirm their attendance.
- Displaying the student's own attendance status.
- Allowing lecturers to view attendance positions and associated student names.
- Allowing lecturers to manually mark students as present or remove attendance records.
- Supporting replacement and deletion of the attendance photograph.
- Allowing lecturers to export attendance information as a CSV file.

### 2.6 Recording and Summary Interface

**Technology:** React, HTTP API

This component provides the interface for uploading lecture recordings and accessing their AI-generated summaries.

Its responsibilities include:

- Allowing lecturers to select and upload audio or video recordings.
- Displaying recording information and processing status.
- Showing generated summaries when processing is complete.
- Displaying errors when processing fails.
- Allowing lecturers to retry processing when the original recording is still available.

## 3. Backend Components

### 3.1 HTTP API and Application Server

**Technology:** Node.js, Express.js

The backend server provides the HTTP API used by the frontend and coordinates server-side operations.

Its responsibilities include:

- g endExposinpoints for retrieving the student roster.
- Handling lecture recording uploads.
- Handling attendance photograph uploads and deletion.
- Providing access to the attendance photograph.
- Generating and exporting attendance reports in CSV format.
- Handling recording-processing retry requests.
- Validating incoming requests and returning appropriate responses.

### 3.2 Real-Time Communication Component

**Technology:** Socket.IO

This component manages real-time communication between connected users and the server.

Its responsibilities include:

- Managing connections and disconnections.
- Adding participants to lecture-specific rooms.
- Broadcasting chat messages.
- Synchronizing poll creation, voting, and closing.
- Processing attendance updates.
- Updating the number of connected participants.
- Broadcasting lecture state changes to the relevant participants.

The component also provides role-aware lecture updates, so students and lecturers receive the attendance information appropriate to their roles.

### 3.3 Lecture and Participant Management Component

**Technology:** Node.js

This component manages the information associated with active lecture sessions and their connected participants.

Its responsibilities include:

- Maintaining lecture-specific data.
- Tracking connected participants.
- Storing chat messages and poll information.
- Maintaining voting results.
- Managing attendance records.
- Maintaining lecture recording metadata and processing statuses.
- Providing updated lecture state to connected clients.

### 3.4 Attendance Management Component

**Technology:** Node.js, Express.js, Socket.IO, Multer

This component implements the server-side attendance functionality.

Its responsibilities include:

- Managing the uploaded lecture hall photograph.
- Storing attendance records and student-selected image coordinates.
- Validating attendance requests.
- Preventing duplicate attendance records for the same student.
- Supporting manual attendance updates by lecturers.
- Removing photo-based attendance records when the photograph is replaced or deleted.
- Generating CSV attendance reports.

### 3.5 Recording Upload and Processing Component

**Technology:** Node.js, Express.js, Multer, Google GenAI SDK

This component handles the processing workflow for uploaded lecture recordings.

Its responsibilities include:

- Receiving audio and video files from lecturers.
- Validating file formats and upload sizes.
- Temporarily storing uploaded recordings.
- Sending recordings for AI processing.
- Managing processing states, including uploaded, processing, completed, and failed.
- Handling processing errors and retry attempts.
- Cleaning up temporary files after successful processing.

### 3.6 Data and Student Roster Component

**Technology:** JSON, Node.js

This component provides the student information used by the application.

Its responsibilities include:

- Loading the course roster from a JSON file.
- Providing student information to the frontend for the joining interface.
- Validating student selections when joining a lecture.
- Associating attendance records with student identifiers.

## 4. External AI Component

### 4.1 AI Lecture Summarization Service

**Technology:** Google Gemini API, Google GenAI SDK

The AI component processes uploaded lecture recordings and generates structured summaries.

Its responsibilities include:

- Receiving uploaded recordings through the backend processing workflow.
- Processing audio or video content using the Gemini API.
- Generating an overview of the lecture.
- Extracting important points and definitions.
- Producing topic-based sections with summaries.
- Generating study points for students.
- Returning structured summary data to the backend.

The backend stores the resulting summary in the lecture's recording information and makes it available to connected users.

## 5. Component Interaction

The main components interact through HTTP requests and Socket.IO events.

The frontend communicates with the backend in two primary ways:

- **HTTP API:** Used for operations such as retrieving the student roster, uploading files, managing attendance photographs, and exporting attendance reports.
- **Socket.IO:** Used for real-time operations such as joining lectures, sending messages, voting in polls, updating attendance, and synchronizing lecture information.

The backend also communicates with the external Gemini service when processing lecture recordings.

The following diagram illustrates the high-level component structure:

```text
                    LectureHub
                        |
          +-------------+-------------+
          |                           |
      Frontend                     Backend
       React                    Node.js / Express
          |                           |
    +-----+------+             +------+------+
    |     |      |             |      |      |
   Chat  Polls Attendance     HTTP  Socket  Lecture
    |     |      |             API   .IO    Management
    |     |      |              |     |      |
    +-----+------+--------------+-----+------+
                                  |
                         +--------+--------+
                         |                 |
                   Attendance        Recording
                   Management        Processing
                                         |
                                    Gemini API
```

## 6. Summary

LectureHub consists of frontend, backend, and external AI components that work together to provide an interactive lecture environment.

The frontend is responsible for user interaction and presentation. The backend manages lecture sessions, communication, attendance, and recording processing. The external Gemini service provides AI-based analysis of uploaded lecture recordings.

Together, these components support the platform's main functionality: real-time lecture interaction, attendance management, and AI-assisted learning.
