# Scope of Work – LectureHub

## 1. Project Overview

LectureHub will be developed as a web-based application designed to improve interaction, engagement, and attendance management during academic lectures. The system will provide lecturers and students with a shared digital environment for real-time communication, participation in interactive activities, attendance verification, and access to AI-generated lecture summaries.

The application will be accessible through a web browser on both desktop and mobile devices, without requiring users to install dedicated software.

## 2. Functional Scope

The project will include the development of the following core features:

### 2.1 User Access and Lecture Sessions

- Provide a login interface in which users will enter their display name, select their role, and provide a lecture code.
- Support two user roles: Lecturer and Student.
- Allow users to join an existing lecture session using its unique lecture code.
- Provide the ability to leave a lecture session and return to the login interface.

### 2.2 Real-Time Chat

- Provide a chat interface for communication between participants in the same lecture.
- Enable users to send and receive messages in real time.
- Display message content and the sender's name.
- Ensure that messages are associated with the relevant lecture session.

### 2.3 Interactive Polls

- Allow lecturers to create polls containing a question and multiple answer options.
- Display active polls to students participating in the lecture.
- Allow students to submit votes.
- Display updated voting results to participants.
- Allow lecturers to close active polls.

### 2.4 Participant Management

- Display the number of participants currently connected to a lecture.
- Update the participant count when users join or leave.
- Provide lecturers with a real-time indication of lecture participation.

### 2.5 Lecture Recording and AI Summarization

- Allow lecturers to upload audio or video recordings of lectures.
- Support common recording formats.
- Process uploaded recordings through an AI-powered service.
- Generate structured summaries containing a general overview, key points, important definitions, lecture sections, and study recommendations.
- Display the processing status of uploaded recordings.
- Allow students to access completed summaries through the application.

### 2.6 Attendance Verification

The system will include an attendance verification mechanism designed to help lecturers verify that students marking themselves present are actually participating from the lecture environment.

The feature will:

- Allow lecturers to initiate an attendance verification session.
- Allow students to submit an attendance confirmation through the web application.
- Use browser-accessible information and verification mechanisms to make remote or fraudulent attendance submissions more difficult.
- Provide lecturers with an overview of students who successfully completed the verification process.

The solution will be designed to operate through a standard web browser without requiring dedicated external hardware.

## 3. Technical Scope

The project will use the following technologies and architectural components:

- **Frontend:** React will be used to develop the user interface and manage application state.
- **Frontend tooling:** Vite will be used as the development server and build tool.
- **Backend:** Node.js and Express.js will provide the server-side application and HTTP API.
- **Real-time communication:** Socket.IO will handle real-time messaging, poll updates, and participant information.
- **Artificial intelligence:** Google's Gemini API will be integrated to analyze lecture recordings and generate summaries.
- **File uploads:** Multer will handle incoming recording uploads on the backend.
- **Data exchange:** HTTP requests and JSON will be used for communication between the frontend and backend.
- **Version control:** Git and GitHub will be used to manage source code and project development.

## 4. User Interface and Compatibility

The application will provide a responsive interface intended for use on different screen sizes.

The interface will include:

- A login and lecture-joining screen.
- A lecture workspace containing the chat and participant information.
- Poll creation and voting interfaces.
- An attendance verification interface allowing lecturers to initiate attendance checks and students to confirm their attendance.
- An attendance overview for lecturers displaying the verification results.
- A recording upload interface for lecturers.
- A summary viewing interface for students.

The application will be designed to work with modern web browsers on desktop and mobile devices. 
Attendance verification will be accessible directly through the web application without requiring dedicated external hardware.

## 5. Out of Scope

The following capabilities will not be included in the initial project scope:

- Full user authentication, registration, and account management.
- Persistent database storage for users, messages, polls, and lecture sessions.
- Permanent cloud storage and long-term management of lecture recordings.
- Automatic lecture recording through the user's microphone or camera.
- Automatic attendance verification or prevention of fraudulent attendance.
- Integration with external learning management systems such as Moodle or Canvas.
- Native Android or iOS applications.
- Advanced administrative dashboards and institution-wide management.
- Payment processing or subscription management.

These features may be considered for future versions but will not be part of the initial implementation.

## 6. Deliverables

The project is expected to produce the following deliverables:

1. **Web Application:** A functional and responsive LectureHub application supporting the defined user roles and features, including real-time communication, interactive polls, attendance verification, and AI-generated lecture summaries.
2. **Backend Server:** A server-side application providing the required APIs, real-time communication capabilities, attendance verification processing, and recording upload handling.
3. **AI Integration:** Integration with Google's Gemini API for processing lecture recordings and generating structured summaries.
4. **Attendance Verification System:** A browser-based attendance verification mechanism allowing lecturers to initiate attendance checks and review student verification results, without requiring dedicated external hardware.
5. **Source Code:** Organized frontend and backend source code maintained in a Git repository.
6. **Documentation:** Technical documentation describing the system, its architecture, installation requirements, and execution instructions.
7. **Build and Deployment Instructions:** Instructions for installing dependencies, configuring the application, and running it in a development environment.

## 7. Project Constraints and Assumptions

The project will be developed under the following assumptions and constraints:

- Users will have access to a stable internet connection.
- The application will require a running backend server to provide its functionality.
- AI summarization will depend on the availability of the external Gemini API and a valid API key.
- The processing time for recordings will depend on recording length, file size, and the availability of the AI service.
- Attendance verification will rely on browser-accessible capabilities and information, without requiring dedicated external hardware.
- Attendance verification will be designed to make fraudulent attendance submissions more difficult, but will not guarantee proof of a student's physical presence.
- Lecture session data will initially be maintained in server memory and may not survive a server restart.
- The initial implementation will prioritize the core functionality described in this document over scalability and production-level security.

## 8. Acceptance Criteria

The project will be considered complete when the following conditions are met:

- Students and lecturers can enter the application and join a lecture using a lecture code.
- Participants in the same lecture can exchange messages in real time.
- Lecturers can create polls, and students can vote in them.
- Poll results are updated and displayed to participants.
- The participant count reflects users currently connected to a lecture.
- Lecturers can initiate attendance verification sessions.
- Students can submit attendance confirmations through the web application.
- The attendance verification mechanism validates submissions according to the implemented verification rules.
- Lecturers can view the results of attendance verification for their lecture sessions.
- Lecturers can upload supported lecture recordings.
- Uploaded recordings can be processed by the AI service to generate structured summaries.
- Students can view summaries generated from uploaded recordings.
- The application can be accessed through desktop and mobile web browsers.
- The project can be installed and executed by following the provided documentation.

## 9. Scope Summary

The initial scope of LectureHub will focus on delivering a functional web-based lecture companion that combines real-time interaction tools, attendance verification, and AI-assisted learning capabilities.

The implementation will prioritize the lecturer-student experience, ease of access, and integration between the frontend, backend, real-time communication services, attendance verification mechanisms, and AI processing. Additional features and production-level capabilities may be considered in future development stages.
