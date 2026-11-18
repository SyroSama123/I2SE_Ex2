# LectureHub

A starter university lecture companion with real-time lecture chat and live polls.

## Requirements
- Node.js 20.19+ or 22.12+
- npm

## Run locally
```bash
npm install
npm install --prefix server
npm install --prefix client
npm run dev
```
Open http://localhost:5173 in two or more browser tabs. Join the same lecture code in each tab to test real-time messaging and polls. Select Lecturer in one tab and Student in another.

## Features
- Separate lecture rooms by lecture code
- Real-time chat with Question, Suggestion and Message types
- Lecturer-only poll creation and closing
- Student voting, live result updates and one vote per socket session
- Live participant count
- Responsive UI

## Current prototype limitations
- No login or university identity integration yet. Role selection is only a development convenience and is NOT secure authorization.
- Chat, polls and votes are held in server memory and reset when the server restarts.
- One vote per connected socket; production should enforce one vote per authenticated student and poll in the database.
- No attendance functionality is included.

## Next production steps
1. Add university authentication and server-verified roles.
2. Persist courses, lectures, messages, polls and votes in PostgreSQL.
3. Add moderation, rate limiting, audit logs and deployment configuration.
4. Add attendance later as a separate module.

Socket.IO is used for room-based event broadcasting and real-time updates. See https://socket.io/docs/v4/
