# LectureHub

LectureHub is a university lecture companion application that provides real-time communication between lecturers and students. It includes lecture chat, live polls, participant tracking, lecture recording uploads, AI-generated lecture summaries, and AI-powered assignment reviews.

## Demo

[Watch LectureHub Demo](LectureHub_Demo.mp4)

## Table of Contents

- [Project documentation](#project-documentation)
- [Features](#features)
  - [Lecture sessions and communication](#lecture-sessions-and-communication)
  - [Attendance management](#attendance-management)
  - [AI-assisted learning and assignments](#ai-assisted-learning-and-assignments)
  - [Platform and quality](#platform-and-quality)
- [Requirements](#requirements)
- [Installation](#installation)
  - [Windows 10 / 11](#windows-10--11)
  - [Linux](#linux)
- [Running LectureHub](#running-lecturehub)
- [Accessing from other devices](#accessing-from-other-devices)
- [Testing and verification](#testing-and-verification)
- [Production build](#production-build)
- [Technology stack and references](#technology-stack-and-references)
- [Troubleshooting](#troubleshooting)
- [Prototype limitations](#prototype-limitations)

## Project documentation

The following documents provide additional information about LectureHub's requirements, design, implementation technologies, and testing approach:

| Document | Description |
|---|---|
| [Software Requirements Specification (SRS)](SRS.md) | Revised system requirements, constraints, and acceptance criteria. |
| [Technical Tools Report](Technical_Tools_Report.md) | Technologies, development tools, integrations, and architecture. |
| [Scope of Work (SOW)](SOW.md) | Project objectives, functional scope, deliverables, constraints, and acceptance criteria. |
| [Class and Sequence Diagrams](Class_Sequence_Diagrams.md) | Low-level data model and interaction sequences for major workflows. |
| [Main Software Components](Main_Software_Components.md) | Frontend, backend, storage, and external AI components and their responsibilities. |
| [Main Use Cases](Main_Use_Cases.md) | Lecturer, student, and shared client stories. |
| [Testing Strategy](Testing_Strategy.md) | Testing methodology, automated coverage, limitations, and planned tests. |

These relative links assume the documentation files are located in the same directory as `README.md`.

---

## Features

### Lecture sessions and communication

- **Lecture rooms:** Separate rooms identified by a lecture code.
- **Separate real-time chats:** A **Messages** channel for general discussion and a **Questions & Suggestions** channel for lecture-related questions and suggestions. Students can choose to post anonymously in Questions & Suggestions; general messages cannot be anonymous.
- **Live polls:** Lecturers can create and close polls; students can vote. Lecturers see live results; students see results after voting or when the poll closes.
- **Participant count:** Live updates showing the number of connected participants.
- **Class roster sign-in:** Lecturers enter their name; students pick their name from the course roster (`server/data/students.json`).
- **Bidirectional text support:** Handles Hebrew, English, and mixed-direction messages.

### Attendance management

- **Photo attendance:** Lecturers upload a photo of the lecture hall. Students tap their face on the photo and confirm to mark themselves present, in real time; each student sees only their own pin. Lecturers see every pin with the student's name, can remove pins, and can mark students present manually from the class list. Saving the day's attendance deletes the photo, which is only ever held in server memory. A date navigator and calendar open past saved days as a searchable, editable record with CSV export.

### AI-assisted learning and assignments

- **Lecture recordings:** Lecturers can upload audio or video recordings of their lectures.
- **AI summaries:** Uploaded recordings are processed using the Google Gemini API to generate structured summaries, including:
  - Lecture overview
  - Key points
  - Important definitions
  - Timestamped sections
  - Study points
- **AI assignment reviews:** Lecturers can create assignments with an ID, title, description, and official instructions. Students can submit PDF, readable text/source files, or ZIP project archives and receive a private AI review with an overview, strengths, weaknesses, and actionable tips.
- **Assignment deletion:** Lecturers can confirm permanent deletion of assignments, saved reviews and shared notes. Deletion is blocked while the assignment review queue is occupied.
- **Project submissions:** PDFs up to 10 MiB are sent inline; larger PDFs use the Gemini Files API with upload retries. Other standalone files are decoded as text regardless of source extension; ZIP files are converted to a JSON manifest of paths/statuses and readable file contents by `server/assignment-content.js` using `yauzl`. Gemini is instructed to consider architecture and cross-file relationships, cite paths where useful, and not claim to execute code or inspect excluded files.
- **Submission limits:** Uploads are limited to 25 MiB; standalone readable text and combined ZIP text to 1 MiB (UTF-8 byte count); ZIP archives to 100 MiB declared expanded size and 3,000 entries. Text must be valid UTF-8 or BOM-marked UTF-16 without disallowed control characters. ZIP entries are read without extracting to disk; unsafe or duplicate paths are rejected, and symlinks, selected dependency/metadata directories, `.env` variants and selected key-file extensions are excluded. Entries with binary content or unsupported encoding are listed but not sent as content. Encrypted entries that would otherwise be read are rejected; excluded entries and directory entries are skipped before that check. These checks are not comprehensive binary or secret detection.

- **Shared assignment knowledge:** Each assignment has a persistent `<assignment-id>_notes.txt` file. After a successful review, Gemini is instructed to extract general, non-identifying learning tips for future reviews. Review metadata and feedback are stored separately by student ID; original assignment uploads are temporary. The intended workflow does not expose another student’s reviews. Assignment review privacy refers to the intended student-specific workflow, not secure authentication or protection against impersonation. Shared notes are intended to omit identifying information, but AI output and filtering do not guarantee this.

### Platform and quality

- **Automated tests:** 49 passing tests across nine files cover utilities, HTTP and Socket.IO workflows, attendance, assignments, archive processing and request validation.
- **Responsive interface:** Supports desktop and mobile browsers.

---

## Requirements

- **Node.js:** 20.19+ or 22.12+
- **npm:** Included with Node.js
- **Google Gemini API key:** Required for AI lecture summaries and AI assignment reviews

Download Node.js from [https://nodejs.org/](https://nodejs.org/).

To verify your installation:

```bash
node --version
npm --version
```

---

## Installation

The following instructions assume you have downloaded or cloned the project and are running commands from its root directory.

### 1. Clone the repository

If you are using Git:

```bash
git clone <repository-url>
cd I2SE_Ex2
```

If you already have the project on your computer, simply open its root directory in your terminal.

### 2. Install dependencies

Run the following commands from the project root:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

These commands install dependencies for:

- The root project, including `concurrently`.
- The Express and Socket.IO backend, including the Gemini SDK and `yauzl` for ZIP processing.
- The React and Vite frontend.

You only need to perform this installation once, or again when dependencies change.

### 3. Configure the Gemini API key

Lecture recording analysis and AI assignment reviews require a Google Gemini API key.

1. Visit [Google AI Studio](https://aistudio.google.com/apikey).
2. Sign in with your Google account.
3. Create an API key.
4. Create a file named `.env` inside the `server` directory.

The resulting project structure should look like this:

```text
I2SE_Ex2/
├── client/
├── server/
│   ├── .env
│   ├── index.js
│   ├── assignment-content.js
│   ├── data/
│   │   └── students.json
│   └── package.json
├── package.json
└── README.md
```

Keep the existing `server/data/` directory when updating the project; `students.json` is required at backend startup. Merge replacement files rather than replacing the entire server directory.

Add the following configuration to `server/.env`:

```env
GEMINI_API_KEY=your_api_key_here

# Optional: Override the default Gemini model.
GEMINI_MODEL=gemini-3.8-flash

# Optional: Backend port (defaults to 4000).
PORT=4000
```

Replace `your_api_key_here` with your actual API key.

The `GEMINI_MODEL` value is optional. If you specify a model, make sure its ID is supported by the Gemini API and available to your account. Otherwise, the backend uses its configured default and fallback models.

**Important:** Never commit your API key to GitHub or share your `.env` file. The repository's `.gitignore` excludes environment files.

### Windows 10 / 11

These instructions are for Windows 10 and Windows 11 using PowerShell.

#### 1. Install Node.js

1. Download the Windows installer from [https://nodejs.org/](https://nodejs.org/).
2. Run the installer.
3. Keep the option to add Node.js to PATH enabled.
4. Open a new PowerShell window.

Verify the installation:

```powershell
node --version
npm --version
```

#### 2. Open the project directory

Navigate to the project directory:

```powershell
cd "C:\path\to\I2SE_Ex2"
```

Replace the path with the actual location of your project.

#### 3. Install dependencies

```powershell
npm install
npm install --prefix server
npm install --prefix client
```

#### 4. Configure the API key

Create the environment file:

```powershell
notepad server\.env
```

Add:

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.8-flash
PORT=4000
```

Save and close the file.

#### 5. Start LectureHub

From the project root:

```powershell
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### Linux

These instructions cover Fedora and Ubuntu/Debian-based distributions.

#### Fedora

##### 1. Install Node.js and npm

One option is to use Fedora's package manager:

```bash
sudo dnf install nodejs npm
```

Check the installed versions:

```bash
node --version
npm --version
```

Make sure your Node.js version satisfies the requirements listed above. If the distribution package is too old, install a newer supported version from [https://nodejs.org/](https://nodejs.org/).

##### 2. Navigate to the project

```bash
cd /path/to/I2SE_Ex2
```

##### 3. Install dependencies

```bash
npm install
npm install --prefix server
npm install --prefix client
```

##### 4. Configure the API key

Create the environment file:

```bash
nano server/.env
```

Add:

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.8-flash
PORT=4000
```

Save with `Ctrl+O`, press Enter, and exit with `Ctrl+X`.

##### 5. Start LectureHub

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

#### Ubuntu / Debian

##### 1. Install Node.js and npm

First, update the package list:

```bash
sudo apt update
```

Install Node.js and npm:

```bash
sudo apt install nodejs npm
```

Verify the versions:

```bash
node --version
npm --version
```

If the installed Node.js version does not meet the project requirements, install a newer supported version from [https://nodejs.org/](https://nodejs.org/).

##### 2. Navigate to the project

```bash
cd /path/to/I2SE_Ex2
```

##### 3. Install dependencies

```bash
npm install
npm install --prefix server
npm install --prefix client
```

##### 4. Configure the API key

```bash
nano server/.env
```

Add:

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.8-flash
PORT=4000
```

Save and exit.

##### 5. Start LectureHub

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Running LectureHub

From the project root, run:

```bash
npm run dev
```

This starts both services:

| Service | Default address |
|---|---|
| React frontend (Vite) | http://localhost:5173 |
| Express backend | http://localhost:4000 |

Open [http://localhost:5173](http://localhost:5173) in your browser.

To test the application:

1. Open the application in two or more browser tabs.
2. Join the same lecture code in each tab.
3. Select **Lecturer** in one tab (and type a name) and **Student** in another (and pick a name from the list).
4. Send a regular message in **Messages**, then switch to **Questions & Suggestions** and submit a question or suggestion. Verify that the two feeds remain separate.
5. As a student, enable **Send anonymously** in Questions & Suggestions and verify that the post displays as **Anonymous Student**. The option is not available in Messages.
6. As a lecturer, create a poll and inspect live results; as a student, verify results are hidden before voting, vote, inspect results, and verify that a second vote on the same connection is rejected. Close the poll as lecturer and verify results are visible to students who did not vote.
7. As a lecturer, upload a lecture hall photograph; as a student, select your position and confirm attendance. Check lecturer visibility and manual attendance controls.
8. As a lecturer, save attendance, then reopen the saved date from the attendance history and inspect or export the records.
9. As a lecturer, upload a lecture recording and inspect the AI summary when processing finishes.
10. As a lecturer, create an assignment (for example, `ex1`) with official instructions.
11. As a student, select the assignment, upload a PDF, readable text/source file, or ZIP project archive, and review the private AI feedback.
12. As a lecturer, download the assignment's shared notes file to inspect the generalized learning tips collected from successful reviews.
13. As a lecturer, delete a disposable assignment after confirming the warning; verify that it is no longer listed and its saved notes/reviews are removed.

You can check whether the backend is running by opening:

[http://localhost:4000/health](http://localhost:4000/health)

A successful response should look like:

```json
{
  "ok": true,
  "service": "lecturehub"
}
```

### Running services separately

If you want to run the frontend and backend in separate terminals:

**Terminal 1 — Backend:**

```bash
npm run dev --prefix server
```

**Terminal 2 — Frontend:**

```bash
npm run dev --prefix client
```

---

## Accessing from other devices

LectureHub can be accessed from other devices connected to the same local network, such as a phone or another computer.

The Vite development server is configured to listen on `0.0.0.0`, allowing connections from other devices.

### 1. Find your computer's local IP address

**Windows:**

```powershell
ipconfig
```

Look for the IPv4 address of your active network connection.

**Linux:**

```bash
hostname -I
```

For example, your local IP might be `192.168.1.100`.

### 2. Open the application on another device

If your computer's IP address is `192.168.1.100`, open:

```text
http://192.168.1.100:5173
```

The frontend automatically connects to the backend using the same hostname on port `4000`.

### 3. Allow connections through the firewall

If other devices cannot connect, make sure ports `5173` and `4000` are allowed through your computer's firewall.

**Fedora (firewalld):**

```bash
sudo firewall-cmd --add-port=5173/tcp --permanent
sudo firewall-cmd --add-port=4000/tcp --permanent
sudo firewall-cmd --reload
```

**Ubuntu (UFW):**

```bash
sudo ufw allow 5173/tcp
sudo ufw allow 4000/tcp
```

**Windows (PowerShell as Administrator):**

```powershell
New-NetFirewallRule -DisplayName "LectureHub Frontend" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow
New-NetFirewallRule -DisplayName "LectureHub Backend" -Direction Inbound -Protocol TCP -LocalPort 4000 -Action Allow
```

Only expose these ports on trusted networks. These firewall rules are intended for local development, not public deployment.

---

## Testing and verification

From the project root, install dependencies and run the automated tests:

```bash
npm install
npm install --prefix server
npm install --prefix client
npm test
```

To rerun tests automatically as files change:

```bash
npm run test:watch
```

The test suite uses the built-in **Node.js test runner** (`node --test tests/*.test.js`). Test files are located in `tests/`:

| Test file | Coverage |
|---|---|
| `bidi.test.js` | Hebrew/English text direction and mixed-direction token handling |
| `server.integration.test.js` | Health endpoint, student roster, lecture-code validation, attendance export access control |
| `realtime.integration.test.js` | Lecture joining, chat validation and channel separation, anonymous posting restrictions, poll authorization and voting rules |
| `assignment-content.test.js` | Readable text and ZIP project processing (17 tests) |
| `archive-boundaries.test.js` | Archive and encoding boundaries (4 tests) |
| `assignments.integration.test.js` | Assignment creation, deletion and isolation (4 tests) |
| `assignment-validation.integration.test.js` | Review retrieval, submission and recording validation (5 tests) |
| `attendance.integration.test.js` | Attendance lifecycle, history and permissions (5 tests) |
| `lecture-isolation.integration.test.js` | Room isolation and participant lifecycle (2 tests) |

**Verified baseline (November 30, 2026):** The local `npm test` execution passed all 49 tests across nine files, with 0 failures, 0 skipped, and 0 cancelled (1061.417702 ms). A previous frontend build succeeded; the latest build was not reverified. Successful AI generation, concurrent review/deletion protection, and browser-based workflows remain unverified by this suite.

For test objectives, coverage gaps, and recommended next steps, see [Testing Strategy](Testing_Strategy.md). Important remaining areas include browser-based end-to-end tests, successful AI-backed submissions and recordings, Gemini response and retry tests with mocked external responses, concurrent review/deletion protection, and additional persistence and export checks.

---

## Production build

To create a production build of the frontend:

```bash
npm run build
```

The generated files will be located in:

```text
client/dist/
```

The backend can be started separately using:

```bash
npm start
```

The production build must be served by a web server or hosting service configured to serve the frontend and route API and Socket.IO traffic to the backend.

---

## Technology stack and references

| Component | Technology |
|---|---|
| Frontend | React 18 |
| Build tool | Vite |
| Backend | Node.js and Express |
| Real-time communication | Socket.IO |
| AI processing | Google Gemini API (`@google/genai`) |
| File uploads | Multer |
| Icons | Lucide React |
| Testing | Node.js built-in test runner (`node --test`) |
| Development process management | concurrently |
| Saved attendance | Local JSON file |
| Assignments and reviews | Local filesystem and JSON |

Useful documentation:

- [Node.js](https://nodejs.org/)
- [npm](https://docs.npmjs.com/)
- [React](https://react.dev/)
- [Vite](https://vite.dev/)
- [Express](https://expressjs.com/)
- [Socket.IO](https://socket.io/docs/v4/)
- [Google Gemini API](https://ai.google.dev/gemini-api/docs)

---

## Troubleshooting

### `npm: command not found` or `npm is not recognized`

Node.js and npm are either not installed or not available in your system PATH.

Install Node.js, reopen your terminal, and verify:

```bash
node --version
npm --version
```

### `npm install` fails

Make sure you are running the commands from the project root and that Node.js meets the required version.

If dependencies are missing, run:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

### The frontend cannot connect to the backend

Check that:

- Both frontend and backend processes are running.
- The backend is listening on port `4000`.
- The frontend is accessible on port `5173`.
- Your firewall allows the required connections.
- Both devices are connected to the same network when testing over LAN.

### AI summary generation fails

Check the following:

- `server/.env` exists.
- `GEMINI_API_KEY` contains a valid API key.
- The API key has access to the selected Gemini model.
- The configured model ID is valid.
- Your network connection is working.

If the Gemini API returns HTTP `429` or `503`, the request may be affected by rate limits, service availability, or temporary capacity issues. Try again later and check the Google AI Studio/API status.

### Port already in use

If port `4000` or `5173` is already being used by another process, stop that process or configure an available port. If you change the backend port, ensure the frontend is configured to connect to the new backend address.

---

## Prototype limitations

- **No authentication:** There is no university login or identity integration. Users select their own roles when joining.
- **Insecure role verification:** Lecturer authorization currently relies on a client-provided role header. This is suitable only for a prototype and must be replaced with server-verified authentication before production.
- **In-memory data:** Lectures, participants, chat messages, polls, votes, and recording metadata are stored in server memory and are lost when the server restarts.
- **Temporary recording storage:** Uploaded recordings are temporarily stored on the server for processing. Successfully processed recordings are removed after processing; failed uploads may remain available for retry.
- **Vote restrictions:** The current implementation limits voting to one vote per socket session. Production should enforce voting restrictions using authenticated student identities and persistent storage.
- **Attendance is self-reported:** Students pick their own name from the roster without logging in, so one person could tag on behalf of another. The lecturer's review of the named pins is the safeguard. Hall photos are held in server memory only and are lost on restart. Saved attendance, including student emails, is stored in `server/data/attendance-history.json`, which is excluded from git; unsaved marks are lost on restart.
- **AI processing:** Lecture recordings and assignment submissions are sent to Google's Gemini API for analysis. Consider privacy, consent, and institutional data-handling requirements before uploading student work or recordings containing students' voices or personal information.
- **Assignment data:** Assignment instructions, shared notes, and private review JSON files are stored under `server/data/assignments/` on the server filesystem. This data is not database-backed and is local to the server instance. The shared notes are intended to contain only generalized tips; individual reviews are stored in per-student folders and are available to the corresponding student through the intended student-facing API. Prototype identity checks are not secure authentication.
- **Prototype identity:** Student submissions identify the student using the roster ID sent by the client. This is not secure authentication and must be replaced before production use.
- **Anonymous Q&A:** Anonymous questions and suggestions display as **Anonymous Student** to participants, but this is presentation-level anonymity, not a guarantee of anonymity from the server or its operators.
- **Test coverage:** Automated tests cover selected utility, HTTP, and Socket.IO behavior; they do not yet exercise every UI workflow or live Gemini response.
