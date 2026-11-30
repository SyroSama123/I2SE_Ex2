# 1. Main Use Cases (Client Stories)

LectureHub supports two primary user roles: **Lecturer** and **Student**. Both roles can participate in a lecture using a lecture code, but lecturer-specific actions and student-specific information are handled differently. The following stories describe the current prototype's functionality, including its two chat channels, attendance history, and AI-assisted assignment reviews.

## 1.1 Student Use Cases

| ID | Client Story | Expected Behavior |
|---|---|---|
| US-01 | As a student, I want to join a lecture using its lecture code so that I can participate in the session. | I select my identity from the course roster, enter a valid lecture code, and join the lecture workspace. Invalid joining details are rejected. |
| US-02 | As a student, I want to use a real-time general messages chat so that I can participate in lecture discussions. | I can send and receive regular messages in the **Messages** channel, independently of questions and suggestions. |
| US-03 | As a student, I want to participate in polls so that I can respond to questions created by the lecturer. | I can select an option in an active poll and see results after voting or when the poll closes. The server prevents a second vote from the same socket connection in the same poll. |
| US-04 | As a student, I want to mark attendance on a lecture hall photograph so that my presence can be recorded. | I select my approximate position on the current photograph and submit an attendance record associated with my roster identity. |
| US-05 | As a student, I want to view my attendance status so that I can confirm my submission. | I can view my own attendance status and pin, as well as the attendance count, without receiving other students' detailed positions. |
| US-06 | As a student, I want to access AI-generated lecture summaries so that I can review lecture material. | I can view completed structured summaries for recordings uploaded and processed by the lecturer. |
| US-07 | As a student, I want to leave a lecture session so that I can exit the workspace. | I can log out, disconnect from the active lecture, and return to the joining interface. |
| US-23 | As a student, I want a dedicated Questions & Suggestions channel so that academic questions are not mixed with general conversation. | I can switch between **Questions & Suggestions** and **Messages**; each displays its corresponding content. |
| US-24 | As a student, I want to submit a question or suggestion anonymously so that I can participate without showing my name to other participants. | I can enable **Send anonymously** in Questions & Suggestions. The message appears as **Anonymous Student**. The option is unavailable for general messages. |
| US-25 | As a student, I want to view assignments for my lecture so that I know what work is available. | I can browse assignments and read their titles, descriptions, and instructions. |
| US-26 | As a student, I want to upload my assignment file for AI feedback so that I can identify areas to improve. | I select an assignment and upload a PDF, readable text/source file, or ZIP project; the server validates and prepares it for AI review. |
| US-27 | As a student, I want to see my assignment review and earlier reviews so that I can track feedback on my submissions. | I can view returned AI feedback and retrieve my saved review history for the selected assignment. |
| US-34 | As a student, I want to submit a ZIP project so that feedback considers the project as a whole. | The server provides readable files and relative paths together with a project manifest; excluded files are not analyzed as content and invalid or oversized archives are rejected. |

## 1.2 Lecturer Use Cases

| ID | Client Story | Expected Behavior |
|---|---|---|
| US-08 | As a lecturer, I want to join a lecture session so that I can manage its activities. | I enter a display name and valid lecture code to enter the lecturer workspace. |
| US-09 | As a lecturer, I want to communicate with students in real time so that I can answer questions and provide information. | I can send general messages, read questions and suggestions, and receive updates without refreshing. |
| US-10 | As a lecturer, I want to create polls so that I can collect responses during a lecture. | I can publish a poll containing a question and multiple answer options. |
| US-11 | As a lecturer, I want to close an active poll so that voting ends and results can be reviewed. | I can close the poll; the server rejects further votes. |
| US-12 | As a lecturer, I want to upload a lecture hall photograph so that students can mark seating positions. | I can upload a supported image and make it available to students in the current attendance session. |
| US-13 | As a lecturer, I want to see attendance pins and associated names so that I can review recorded attendance. | I can see student identities, marked positions, and attendance counts in the lecturer view. |
| US-14 | As a lecturer, I want to mark a student present manually so that I can record attendance without a photo pin. | I can select a roster student and add a manual attendance record. |
| US-15 | As a lecturer, I want to remove an attendance record so that I can correct inaccurate information. | I can remove a student's attendance entry from the relevant session. |
| US-16 | As a lecturer, I want to export attendance data so that I can retain an external report. | I can download a CSV report containing student roster and attendance information. |
| US-17 | As a lecturer, I want to upload a lecture recording so that an AI-generated summary can be shared. | I can upload a supported audio or video file for asynchronous Gemini processing. |
| US-18 | As a lecturer, I want to monitor recording processing so that I know whether a summary is available. | I can see uploaded, processing, completed, or failed states and any reported error. |
| US-19 | As a lecturer, I want to retry a failed recording so that I can recover from a temporary processing error. | I can retry processing when the original uploaded file is still retained by the server. |
| US-20 | As a lecturer, I want to replace or remove the attendance photograph so that I can correct the image in use. | I can upload a replacement or clear the active photograph; photo-related attendance records are handled according to the server's reset rules. |
| US-28 | As a lecturer, I want to save attendance for a specific date so that I can keep a record after the lecture. | I can save an attendance session to server-side history associated with the lecture and date. |
| US-29 | As a lecturer, I want to browse and reopen past attendance sessions so that I can review or correct historical records. | I can select a saved date, reopen its attendance records, make supported changes, and close the reopened session. |
| US-30 | As a lecturer, I want to create assignments so that students have work to submit for review. | I can create a lecture-specific assignment with an identifier, title, description, and instructions. |
| US-31 | As a lecturer, I want students to receive AI-generated assignment feedback so that they can improve their work. | The system accepts eligible student submissions, requests Gemini feedback, and stores review results for later retrieval. |
| US-35 | As a lecturer, I want to delete an assignment that is no longer needed. | I confirm permanent deletion of the assignment, saved reviews and notes; deletion is rejected while its review queue is occupied. |

## 1.3 Shared Use Cases

| ID | Client Story | Expected Behavior |
|---|---|---|
| US-21 | As a participant, I want to see how many people are connected so that I can understand current lecture participation. | The displayed participant count updates as connections join or leave. |
| US-22 | As a participant, I want lecture information to update automatically so that I do not need to refresh the page. | Socket.IO distributes relevant chat, poll, attendance, participant, and recording updates to connected clients. |
| US-32 | As a participant, I want to switch between general chat and Questions & Suggestions so that I can follow each discussion separately. | The interface keeps regular messages separate from questions and suggestions and updates the selected channel in real time. |
| US-33 | As a participant, I want the application to display Hebrew and English content correctly so that mixed-language text remains readable. | The interface applies text-direction handling to Hebrew, English, and mixed-language content. |

## 1.4 Functional Areas

The main use cases cover five functional areas:

1. **Lecture interaction:** Lecture joining, participant tracking, real-time general messages, dedicated Questions & Suggestions, optional anonymous student Q&A, and live polls.
2. **Attendance management:** Photo-based marking, manual corrections, role-aware attendance views, CSV export, and dated attendance history.
3. **AI lecture summaries:** Recording uploads, asynchronous processing, status tracking, retry when possible, and summary viewing.
4. **Assignments and AI feedback:** Lecturer creation and deletion, PDF/text/source/ZIP submissions, project-aware AI reviews, and saved review history.
5. **User experience:** Session exit, automatic state synchronization, and Hebrew/English text-direction support.

## 1.5 Implementation Considerations

- **Prototype authentication:** Lecturer roles and student identities are not verified by production-grade authentication. Role restrictions exist in application logic but are not a strong security boundary.
- **Limited anonymity:** Anonymous Q&A conceals the student's displayed name from other participants; it does not promise anonymity from the server or its operators.
- **Attendance is not physical verification:** A student-selected location on a photo does not prove presence in the lecture hall.
- **Storage:** Live lecture, chat, poll, and recording state are primarily in memory. Saved attendance history and assignment-related data use server-side files.
- **AI feedback:** Gemini-generated summaries and assignment reviews depend on an external service and may contain errors. Assignment reviews are feedback, not official grades.

- **Submission constraints:** Uploads are limited to 25 MiB; standalone readable text and combined ZIP text to 1 MiB (UTF-8 byte count); ZIP archives to 100 MiB declared expanded size and 3,000 entries. Text must be valid UTF-8 or BOM-marked UTF-16 without disallowed control characters. ZIP entries are read without extracting to disk; unsafe or duplicate paths are rejected, and symlinks, selected dependency/metadata directories, `.env` variants and selected key-file extensions are excluded. Entries with binary content or unsupported encoding are listed but not sent as content. Encrypted entries that would otherwise be read are rejected; excluded entries and directory entries are skipped before that check. These checks are not comprehensive binary or secret detection.

- **Review privacy and shared notes:** Assignment review privacy refers to the intended student-specific workflow, not secure authentication or protection against impersonation. Shared notes are intended to omit identifying information, but AI output and filtering do not guarantee this.

## 1.6 Summary

These client stories document LectureHub's current lecturer and student workflows, including the features added since the original use-case document. The original identifiers **US-01 through US-22** are preserved for traceability, and newly documented use cases use **US-23 through US-35**.
