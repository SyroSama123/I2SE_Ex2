# Technical Tools Report – LectureHub

## 1. Introduction

LectureHub is a web-based lecture companion system designed to improve communication and interaction between lecturers and students during academic lectures. The system is intended to provide real-time messaging, interactive polls, participant monitoring, and AI-powered lecture summarization.

To implement the system, a combination of frontend and backend technologies, communication protocols, development tools, and external AI services will be required. The selected technologies aim to provide a responsive user experience, efficient development, real-time functionality, and compatibility with both desktop and mobile devices.

This report presents the tools and technologies planned for the development of LectureHub and explains their intended role within the system.

---

## 2. Frontend Technologies

### 2.1 React

**React** will be used as the primary frontend library for building the application's user interface.

The application will contain multiple interactive components, including lecture rooms, chat messages, polls, voting interfaces, participant lists, and recording management interfaces. React's component-based architecture will allow these elements to be developed independently and reused throughout the application.

React will also allow the interface to update dynamically in response to incoming messages, poll results, participant changes, and recording-processing statuses without requiring page reloads.

### 2.2 JavaScript

JavaScript will serve as the main programming language throughout the frontend and backend development.

Using JavaScript on both sides of the application will allow consistent handling of data structures, communication events, and application logic. It will also simplify development by allowing the same language and general programming concepts to be used across the entire project.

### 2.3 HTML and CSS

HTML will provide the structural foundation of the web application, while CSS will be used to control its appearance and layout.

CSS will be responsible for creating a responsive interface that adapts to different screen sizes, particularly desktop computers, tablets, and mobile phones. This is important because students may access the system using their personal phones during lectures.

The design will aim to provide a clear separation between different application sections, readable text, accessible controls, and a consistent visual appearance.

### 2.4 Vite

**Vite** will be used as the frontend development and build tool.

It provides a fast development server and an efficient build process for the React application. Vite will enable rapid development through hot module replacement, allowing changes to the frontend code to appear immediately in the browser without restarting the entire application.

It will also be used to generate the optimized frontend production build.

---

## 3. Backend Technologies

### 3.1 Node.js

**Node.js** will be used as the runtime environment for the backend.

It allows JavaScript code to run outside the browser and provides the foundation for handling server-side logic, API requests, file uploads, and real-time communication.

Its asynchronous, event-driven architecture makes it suitable for an application in which many users may simultaneously send messages, vote in polls, join lecture rooms, or upload recordings.

### 3.2 Express.js

**Express.js** will be used as the backend web framework.

Express will provide the infrastructure for handling HTTP requests and implementing API endpoints. It will be responsible for tasks such as health checks, recording uploads, recording processing requests, and retrying failed processing operations.

Its lightweight structure will allow the backend to remain relatively simple while supporting the application's required functionality.

### 3.3 Socket.IO

**Socket.IO** will be used to implement real-time communication between users and the server.

Unlike traditional HTTP communication, in which clients typically send requests and wait for responses, Socket.IO will allow the server and clients to exchange events continuously over persistent connections.

This technology will be used for:

- Sending and receiving chat messages in real time.
- Broadcasting new polls to participants.
- Updating poll results after votes are submitted.
- Updating the number of participants in a lecture.
- Separating users into lecture-specific communication rooms.

Socket.IO will enable students and lecturers to interact without manually refreshing the page.

---

## 4. Artificial Intelligence Tools

### 4.1 Google Gemini API

The Google Gemini API will be integrated into the backend to provide artificial intelligence functionality, specifically the automatic summarization of recorded lectures.

When a lecturer uploads an audio or video recording, the backend will send the recording to the Gemini API for analysis. The AI will be instructed to produce a structured summary containing relevant information from the lecture.

The intended output will include:

- A general overview of the lecture.
- Important key points.
- Definitions of relevant concepts.
- Sections organized by topic, optionally including timestamps.
- Study points to assist students in reviewing the material.

The AI-generated response will be structured in a format that the frontend can process and display consistently.

Using an external AI service will eliminate the need to develop and maintain a separate machine-learning model for transcription, content understanding, and summarization.

### 4.2 Google AI Studio

Google AI Studio will be used as the platform for obtaining and managing the API key required to access the Gemini API during development.

It will also serve as a useful environment for testing model availability, evaluating prompts, and determining which supported Gemini model is appropriate for the lecture summarization feature.

The API key will be stored in a backend environment configuration file rather than embedded in the frontend source code.

---

## 5. File Upload and Recording Processing Tools

### 5.1 Multer

**Multer** will be used as middleware for handling file uploads through the backend.

It will allow lecturers to upload audio and video recordings using multipart form data. The backend will validate incoming uploads, apply file-size restrictions, and temporarily store files for further processing.

Multer will simplify the implementation of the recording-upload functionality by integrating directly with Express.

### 5.2 File System and Temporary Storage

The Node.js file system utilities will be used to manage uploaded recordings and temporary files.

Recordings will be stored temporarily during the summarization process. Once the AI processing has completed successfully, temporary files will be removed to reduce unnecessary disk usage.

This approach will allow recordings to be processed without requiring a dedicated permanent media-storage system during the prototype stage.

---

## 6. Communication and Data Formats

### 6.1 HTTP and REST API

HTTP will be used for communication between the frontend and backend when performing operations that do not require continuous real-time updates.

REST-style endpoints will be implemented for tasks such as:

- Uploading lecture recordings.
- Requesting recording processing.
- Retrying failed summarization tasks.
- Checking backend availability.

This will provide a straightforward interface between the frontend and backend services.

### 6.2 JSON

JSON (JavaScript Object Notation) will be used as the primary data format for communication and data representation.

It will be used to exchange information such as chat messages, polls, votes, participant information, recording statuses, and AI-generated summaries.

JSON is particularly suitable for this project because it integrates naturally with JavaScript and allows structured data to be transmitted and processed efficiently.

---

## 7. Development and Management Tools

### 7.1 Visual Studio Code

Visual Studio Code will be used as the primary development environment.

It provides support for JavaScript, React, Node.js, terminal integration, debugging, extensions, and Git. Its lightweight design and extensibility make it suitable for working on both the frontend and backend within the same project.

### 7.2 npm

npm (Node Package Manager) will be used to manage project dependencies and scripts.

It will be responsible for installing and maintaining the external libraries required by the frontend and backend, including React, Vite, Express, Socket.IO, and the Gemini SDK.

npm scripts will also be used to simplify common development tasks, such as starting the application and building the frontend.

### 7.3 Git and GitHub

Git will be used for version control, allowing the development process to be tracked through incremental commits and making it possible to revert changes when necessary.

GitHub will be used as the remote repository and as a platform for storing, sharing, and maintaining the project source code.

Version control will also support collaboration, code review, and maintaining a history of development decisions.

---

## 8. Planned System Architecture

The system is expected to follow a client-server architecture, separating the user interface from server-side functionality and external AI processing.

The frontend will communicate with the backend using HTTP requests and Socket.IO events. The backend will handle application logic, maintain active lecture state, manage communication between participants, and interact with the Gemini API when a recording requires summarization.

The following diagram represents the planned architecture:

**Student / Lecturer Browser**

↓

**React + Vite Frontend**

↓

**Node.js + Express Backend**

↙　　　　　　　　　↘

**Socket.IO**　　　　 **HTTP API / Uploads**

↓　　　　　　　　　↓

**Live Chat & Polls**　 **Multer / Recording Processing**

　　　　　　　　　　　　 ↓

　　　　　　　　　**Google Gemini API**

　　　　　　　　　　　　 ↓

　　　　　　　　　**AI Lecture Summary**

　　　　　　　　　　　　 ↓

　　　　　　　 **Frontend Summary Display**

---

## 9. Summary

The selected technologies are intended to provide a relatively simple, efficient, and maintainable development environment for LectureHub.

React and Vite will provide the frontend foundation, while Node.js and Express will handle backend functionality. Socket.IO will support real-time interactions, and the Google Gemini API will provide automated lecture summarization. Multer and temporary file storage will support the recording-upload process, while Git, GitHub, VS Code, and npm will support the development workflow.

The combination of these tools is expected to allow the development of a functional lecture companion application while leaving room for future expansion, including authentication, persistent storage, improved security, and additional academic features.
