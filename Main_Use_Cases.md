# 1. Main Use Cases (Client Stories)

LectureHub will support two primary user roles: **Lecturer** and **Student**. Each role will have access to different functionality depending on its responsibilities within a lecture session.

The following client stories describe the main interactions that the system is intended to support.

## 1.1 Student Use Cases

| ID | Client Story | Expected Behavior |
|---|---|---|
| US-01 | As a student, I want to join a lecture using its lecture code so that I can participate in the session. | The student selects their name from the available course roster, enters the lecture code, and joins the lecture. |
| US-02 | As a student, I want to communicate through a real-time chat so that I can ask questions and participate in lecture discussions. | The student can send messages and receive messages from other participants in the same lecture. |
| US-03 | As a student, I want to participate in polls so that I can respond to questions created by the lecturer. | The student can vote on an available poll and view the updated poll results. |
| US-04 | As a student, I want to mark my attendance on a photograph of the lecture hall so that my presence can be recorded. | The student selects their approximate position on the uploaded photograph and confirms their attendance. |
| US-05 | As a student, I want to view my attendance status so that I can verify that my attendance was successfully recorded. | The student can see their own attendance pin and the total number of students marked present. |
| US-06 | As a student, I want to access AI-generated lecture summaries so that I can review the material covered during the lecture. | The student can view completed summaries generated from recordings uploaded by the lecturer. |
| US-07 | As a student, I want to leave a lecture session so that I can exit the lecture workspace. | The student can log out and disconnect from the active lecture session. |

## 1.2 Lecturer Use Cases

| ID | Client Story | Expected Behavior |
|---|---|---|
| US-08 | As a lecturer, I want to join a lecture session so that I can manage its activities. | The lecturer enters their display name and the lecture code to access the lecture workspace. |
| US-09 | As a lecturer, I want to communicate with students through a real-time chat so that I can answer questions and provide information. | The lecturer can send messages that are immediately distributed to participants in the same lecture. |
| US-10 | As a lecturer, I want to create polls so that I can collect responses from students during a lecture. | The lecturer can create a poll with a question and multiple answer options. |
| US-11 | As a lecturer, I want to close active polls so that I can end voting and review the results. | The lecturer can close a poll, preventing additional votes. |
| US-12 | As a lecturer, I want to upload a photograph of the lecture hall so that students can mark their seating positions for attendance tracking. | The lecturer uploads a photograph that becomes available to students in the lecture session. |
| US-13 | As a lecturer, I want to view all student attendance pins and their associated names so that I can review who has marked themselves present. | The lecturer can see all attendance pins placed on the photograph, including the corresponding student names. |
| US-14 | As a lecturer, I want to manually mark a student as present so that I can record attendance without requiring the student to place a pin. | The lecturer can select a student from the course roster and manually mark them as present. |
| US-15 | As a lecturer, I want to remove an attendance record so that I can correct inaccurate attendance information. | The lecturer can remove an existing attendance record. |
| US-16 | As a lecturer, I want to export the attendance list so that I can retain an external record of student attendance. | The lecturer can download a CSV file containing the course roster and attendance information. |
| US-17 | As a lecturer, I want to upload a recording of my lecture so that students can receive an AI-generated summary. | The lecturer can upload a supported audio or video recording for processing. |
| US-18 | As a lecturer, I want to monitor the processing status of uploaded recordings so that I know whether a summary has been generated successfully. | The system displays the recording's status, including uploaded, processing, completed, or failed. |
| US-19 | As a lecturer, I want to retry failed recording processing so that I do not have to upload the same recording again. | The lecturer can request another processing attempt when the original uploaded file is still available. |
| US-20 | As a lecturer, I want to replace or remove the attendance photograph so that I can correct the photograph used for attendance tracking. | The lecturer can upload a replacement photograph or clear the existing one. |

## 1.3 Shared Use Cases

| ID | Client Story | Expected Behavior |
|---|---|---|
| US-21 | As a participant, I want to see the number of people currently connected to the lecture so that I know how many participants are attending. | The participant count is updated when users join or disconnect. |
| US-22 | As a participant, I want lecture information to update automatically so that I do not need to refresh the application. | The system distributes relevant changes, such as new messages, poll updates, attendance changes, and recording statuses, in real time. |

## 1.4 Summary

The main use cases cover the three primary areas of LectureHub:

1. **Lecture Interaction:** Real-time communication, interactive polls, and participant tracking.
2. **Attendance Management:** Photograph-based attendance marking, manual attendance correction, attendance overview, and CSV export.
3. **AI-Assisted Learning:** Lecture recording uploads, AI processing, summary generation, and summary access.
