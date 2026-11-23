import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  GraduationCap, Radio, Users, MessageCircle, BarChart3, Send, Plus,
  CircleHelp, Lightbulb, MessageSquare, Wifi, WifiOff, X, Check,
  Presentation, BookOpen, Sparkles, LogOut, Upload, FileAudio,
  FileVideo, Clock, AlertCircle, ChevronDown, ChevronUp, FileText, Camera, ClipboardList
} from "lucide-react";
import "./join.css";
import "./tabs.css";
import AttendancePanel from "./Attendance.jsx";
import LectureSummary from "./LectureSummary.jsx";
import AssignmentsPanel from "./Assignments.jsx";

const SERVER =
  import.meta.env.VITE_SERVER_URL ||
  `${window.location.protocol}//${window.location.hostname}:4000`;

const socket = io(SERVER, { autoConnect: false });

const initialForm = {
  code: "CS101",
  role: "Student",
  name: "",
  studentId: "",
};

const initialState = {
  messages: [],
  questionMessages: [],
  poll: null,
  participants: 0,
  recordings: [],
  attendance: null,
};

const timeLabel = (iso) =>
  new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

const formatFileSize = (bytes) => {
  if (!bytes) return "Unknown size";
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function App() {
  const [form, setForm] = useState(initialForm);
  const [joined, setJoined] = useState(false);
  const [connected, setConnected] = useState(false);

  const [state, setState] = useState(initialState);

  const [message, setMessage] = useState("");
  const [kind, setKind] = useState("question");
  const [chatChannel, setChatChannel] = useState("qa");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [pollOpen, setPollOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState(
    "Which topic should we review?"
  );
  const [pollOptions, setPollOptions] = useState(
    "Binary trees,Sorting algorithms,Big-O notation"
  );

  const [voted, setVoted] = useState(false);
  const [activeTab, setActiveTab] = useState("lecture");

  // Recording feature state.
  const [selectedRecording, setSelectedRecording] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [expandedRecordings, setExpandedRecordings] = useState([]);

  // Course roster for the student sign-in dropdown.
  const [roster, setRoster] = useState([]);
  const [rosterError, setRosterError] = useState("");

  useEffect(() => {
    fetch(`${SERVER}/api/students`)
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => setRoster(data.students ?? []))
      .catch(() =>
        setRosterError("Could not load the student list. Is the server running?")
      );
  }, []);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    const onState = (next) =>
      setState({
        ...initialState,
        ...next,
        recordings: next.recordings ?? [],
        questionMessages: next.questionMessages ?? [],
      });

    const onNew = (item) => {
      setState((s) => item.chatChannel === "qa"
        ? { ...s, questionMessages: [...s.questionMessages, item].slice(-300) }
        : { ...s, messages: [...s.messages, item].slice(-300) });
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("lecture:state", onState);
    socket.on("chat:new", onNew);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("lecture:state", onState);
      socket.off("chat:new", onNew);
    };
  }, []);

  useEffect(() => {
    setVoted(false);
  }, [state.poll?.id]);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  // Leave the lecture and return to the join screen.
  const leaveLecture = () => {
    socket.disconnect();

    setJoined(false);
    setConnected(false);
    setState(initialState);

    setVoted(false);
    setMessage("");
    setError("");
    setToast("");
    setPollOpen(false);
    setActiveTab("lecture");

    setSelectedRecording(null);
    setUploading(false);
    setExpandedRecordings([]);
  };

  const join = () => {
    setError("");
    socket.connect();

    const doJoin = () =>
      socket.emit("lecture:join", form, (res) => {
        if (!res?.ok) {
          return setError(res?.error || "Could not join lecture.");
        }

        setState({
          ...initialState,
          ...res.state,
          recordings: res.state?.recordings ?? [],
          questionMessages: res.state?.questionMessages ?? [],
        });

        // Students' display names come from the roster on the server.
        setForm((f) => ({ ...f, name: res.name ?? f.name }));
        setJoined(true);
        setVoted(false);
      });

    if (socket.connected) {
      doJoin();
    } else {
      socket.once("connect", doJoin);
    }
  };

  const sendMessage = (e) => {
    e.preventDefault();

    if (!message.trim()) return;

    socket.emit("chat:send", { kind: chatChannel === "qa" ? kind : "message", body: message, chatChannel, anonymous: chatChannel === "qa" && anonymous }, (res) => {
      if (!res?.ok) {
        setToast(res?.error || "Message could not be sent.");
      } else {
        setMessage("");
        setAnonymous(false);
      }
    });
  };

  const createPoll = (e) => {
    e.preventDefault();

    const options = pollOptions
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

    socket.emit("poll:create", { question: pollQuestion, options }, (res) => {
      if (!res?.ok) {
        return setToast(res?.error || "Could not create poll.");
      }

      setPollOpen(false);
      setVoted(false);
      setToast("Poll published to the lecture.");
    });
  };

  const vote = (index) => {
    if (!state.poll) return;

    socket.emit(
      "poll:vote",
      { pollId: state.poll.id, optionIndex: index },
      (res) => {
        if (!res?.ok) {
          setToast(res?.error || "Vote could not be submitted.");
        } else {
          setVoted(true);
          setToast("Your vote has been recorded.");
        }
      }
    );
  };

  const closePoll = () =>
    socket.emit("poll:close", {}, (res) => {
      if (!res?.ok) {
        setToast(res?.error || "Could not close poll.");
      } else {
        setToast("Poll closed.");
      }
    });

  // Upload a lecture recording to the backend.
  const uploadRecording = async (e) => {
    e.preventDefault();

    if (!selectedRecording) {
      setToast("Please select a recording first.");
      return;
    }

    if (
      !selectedRecording.type.startsWith("audio/") &&
      !selectedRecording.type.startsWith("video/")
    ) {
      setToast("Please select a valid audio or video file.");
      return;
    }

    setUploading(true);

    try {
      const data = new FormData();
      data.append("recording", selectedRecording);

      const response = await fetch(
        `${SERVER}/api/lectures/${encodeURIComponent(form.code)}/recordings`,
        {
          method: "POST",
          headers: {
            "x-user-role": form.role,
          },
          body: data,
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.error || "The recording could not be uploaded."
        );
      }

      setSelectedRecording(null);
      setToast("Recording uploaded. AI processing has started.");

      // The backend broadcasts recording status updates through Socket.IO.
    } catch (err) {
      setToast(err.message || "Recording upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const toggleRecording = (id) => {
    setExpandedRecordings((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const totalVotes = state.poll?.totalVotes || 0;
  const myRole = form.role;

  const showPollResults =
    myRole === "Lecturer" ||
    voted ||
    state.poll?.active === false;

  if (!joined) {
    return (
      <div className="join-page">
        <div className="join-glow glow-one" />
        <div className="join-glow glow-two" />

        <div className="join-card">
          <div className="brand-mark">
            <GraduationCap size={27} />
          </div>

          <div className="eyebrow">UNIVERSITY LEARNING PLATFORM</div>

          <h1>
            Make every lecture
            <br />
            <span>interactive.</span>
          </h1>

          <p className="join-copy">
            Ask questions, share ideas and participate in live polls
            — all in one place.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();

              if (form.role === "Student" && !form.studentId) {
                setError("Pick your name from the list.");
                return;
              }

              join();
            }}
            className="join-form"
          >
            <label>
              Lecture code
              <input
                value={form.code}
                onChange={(e) =>
                  setForm({
                    ...form,
                    code: e.target.value.toUpperCase(),
                  })
                }
                required
                maxLength={24}
                placeholder="CS101"
              />
            </label>

            <div className="join-role">
              <span className="join-role-label">I am a</span>
              <div className="role-toggle" role="radiogroup" aria-label="Join as">
                {["Student", "Lecturer"].map((role) => (
                  <button
                    key={role}
                    type="button"
                    role="radio"
                    aria-checked={form.role === role}
                    className={form.role === role ? "selected" : ""}
                    onClick={() => {
                      setError("");
                      setForm({ ...form, role });
                    }}
                  >
                    {role === "Student" ? (
                      <GraduationCap size={15} />
                    ) : (
                      <Presentation size={15} />
                    )}
                    {role}
                  </button>
                ))}
              </div>
            </div>

            {form.role === "Lecturer" ? (
              <label>
                Your name
                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  required
                  maxLength={40}
                  placeholder="e.g. Dr. Cohen"
                />
              </label>
            ) : (
              <div className="join-field">
                <label htmlFor="student-picker">Select your name</label>
                <StudentPicker
                  roster={roster}
                  value={form.studentId}
                  onChange={(studentId) => {
                    setError("");
                    setForm((f) => ({ ...f, studentId }));
                  }}
                />
                {rosterError && <span className="error-text">{rosterError}</span>}
              </div>
            )}

            <button className="primary join-button" type="submit">
              Enter lecture <span>→</span>
            </button>

            {error && <div className="error-text">{error}</div>}
          </form>

          <div className="join-foot">
            <span>
              <span className="dot" /> Live lecture rooms
            </span>
            <span>Photo attendance</span>
          </div>
        </div>

        <div className="join-caption">
          LECTUREHUB <span>·</span> LEARN TOGETHER
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="side-brand">
          <div className="brand-mark small">
            <GraduationCap size={21} />
          </div>
          <span>
            Lecture<span className="brand-accent">Hub</span>
          </span>
        </div>

        <div className="side-label">WORKSPACE</div>

        <div className="nav-item active">
          <BookOpen size={17} /> Current lecture
        </div>

        <div className="lecture-mini">
          <span className="mini-live" />
          {form.code}
          <small>Live session</small>
        </div>

        <div className="side-bottom">
          <div className="side-label">SIGNED IN AS</div>

          <div className="profile">
            <div className="avatar">
              {form.name.slice(0, 1).toUpperCase()}
            </div>

            <div>
              <b>{form.name}</b>
              <small>{myRole}</small>
            </div>

            <button
              className="icon-btn"
              title="Leave lecture"
              aria-label="Leave lecture"
              onClick={leaveLecture}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            My workspace <span>/</span> <b>{form.code}</b>
          </div>

          <div className="top-actions">
            <div className={`connection ${connected ? "online" : ""}`}>
              {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
              {connected ? "Connected" : "Reconnecting"}
            </div>

            <button
              className="icon-btn"
              title="Leave lecture"
              aria-label="Leave lecture"
              onClick={leaveLecture}
            >
              <LogOut size={17} />
            </button>

            <div className="top-avatar">
              {form.name.slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">
                LIVE CLASSROOM <span className="live-pulse" />
              </div>

              <h2>
                {form.code}{" "}
                <span className="course-muted">· Lecture room</span>
              </h2>

              <p>
                Welcome in. Join the discussion and make your voice heard.
              </p>
            </div>

            <div className="live-pill">
              <Radio size={14} /> LIVE SESSION
            </div>
          </section>

          <LectureTabs
            active={activeTab}
            onChange={setActiveTab}
            count={
              !state.attendance?.photo
                ? null
                : myRole === "Lecturer"
                  ? state.attendance.presentCount
                  : state.attendance.openRecords
            }
            countLabel={myRole === "Lecturer" ? "present" : "open"}
          />

          {/* Both tabs stay mounted so drafts, zoom and scroll survive switching. */}
          <div
            id="tabpanel-lecture"
            role="tabpanel"
            aria-labelledby="tab-lecture"
            hidden={activeTab !== "lecture"}
          >
          <section className="stats-grid">
            <Stat
              icon={<Users />}
              label="Participants"
              value={state.participants}
              note="In this lecture"
            />

            <Stat
              icon={<MessageCircle />}
              label="Messages"
              value={state.messages.length + state.questionMessages.length}
              note="In this session"
            />

            <Stat
              icon={<BarChart3 />}
              label="Live poll"
              value={
                state.poll
                  ? state.poll.active
                    ? "Active"
                    : "Closed"
                  : "—"
              }
              note={
                state.poll
                  ? `${totalVotes} votes submitted`
                  : "No active poll"
              }
            />
          </section>

          <div className="workspace-grid">
            <section className="panel chat-panel">
              <div className="panel-head">
                <div>
                  <h3>{chatChannel === "qa" ? "Questions & Suggestions" : "Messages"}</h3>
                  <p>{chatChannel === "qa" ? "Ask questions or share suggestions, anonymously if you prefer" : "General conversation between students and lecturer"}</p>
                </div>

                <div className="member-count">
                  <span className="green-dot" />
                  {state.participants} online
                </div>
              </div>

              <div className="chat-stream">
                {(chatChannel === "qa" ? state.questionMessages : state.messages).length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <MessageSquare />
                    </div>
                    <b>Start the conversation</b>
                    <p>
                      {chatChannel === "qa" ? "Be the first to ask a question or share an idea." : "Start a conversation."}
                    </p>
                  </div>
                ) : (
                  (chatChannel === "qa" ? state.questionMessages : state.messages).map((item) => (
                    <ChatMessage key={item.id} item={item} />
                  ))
                )}
              </div>

              <form className="composer" onSubmit={sendMessage}>
                <div className="chat-channel-switch">
                  <button type="button" className={`chat-channel-tab ${chatChannel === "qa" ? "active" : ""}`} onClick={() => { setChatChannel("qa"); setKind("question"); setAnonymous(false); }}>
                    <CircleHelp size={14} /> Questions & Suggestions
                  </button>
                  <button type="button" className={`chat-channel-tab ${chatChannel === "messages" ? "active" : ""}`} onClick={() => { setChatChannel("messages"); setKind("message"); setAnonymous(false); }}>
                    <MessageSquare size={14} /> Messages
                  </button>
                </div>
                {chatChannel === "qa" && <div className="composer-tools">
                  <button type="button" className={`type-chip ${kind === "question" ? "selected" : ""}`} onClick={() => setKind("question")}><CircleHelp size={14} /> Question</button>
                  <button type="button" className={`type-chip ${kind === "suggestion" ? "selected" : ""}`} onClick={() => setKind("suggestion")}><Lightbulb size={14} /> Suggestion</button>
                </div>}
                {chatChannel === "qa" && form.role === "Student" && <label className="anonymous-toggle"><input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} /> Send anonymously <span>Your name will be hidden from the chat</span></label>}

                <div className="composer-input">
                  <input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={chatChannel === "qa" ? (kind === "question" ? "Ask a question..." : "Share a suggestion...") : "Write a message..."}
                    maxLength={1000}
                  />

                  <button
                    className="send-btn"
                    type="submit"
                    disabled={!message.trim()}
                  >
                    <Send size={16} />
                  </button>
                </div>

                <div className="composer-hint">
                  {chatChannel === "qa" ? (anonymous ? "Your post will appear as Anonymous Student." : "Questions and suggestions are visible to everyone in this lecture.") : "Messages are visible to everyone in this lecture."}
                </div>
              </form>
            </section>

            <aside className="right-column">
              <section className="panel poll-panel">
                <div className="panel-head">
                  <div>
                    <h3>Live poll</h3>
                    <p>Participate in the lecture</p>
                  </div>

                  <div className={`poll-status ${state.poll?.active ? "active" : ""}`}>
                    <span />
                    {state.poll
                      ? state.poll.active
                        ? "LIVE"
                        : "CLOSED"
                      : "WAITING"}
                  </div>
                </div>

                {!state.poll ? (
                  <div className="poll-empty">
                    <div className="poll-empty-icon">
                      <BarChart3 />
                    </div>
                    <b>No active poll</b>
                    <p>
                      When your lecturer launches a poll, it will appear here.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="poll-question">
                      {state.poll.question}
                    </div>

                    <div className="poll-options">
                      {state.poll.options.map((option, i) => {
                        const votes = state.poll.votes?.[i] ?? 0;

                        const percent = totalVotes
                          ? Math.round((votes / totalVotes) * 100)
                          : 0;

                        return (
                          <button
                            key={i}
                            className={`poll-option ${showPollResults ? "results" : ""}`}
                            disabled={
                              !state.poll.active ||
                              myRole !== "Student" ||
                              voted
                            }
                            onClick={() => vote(i)}
                          >
                            <span className="option-label">
                              {option}

                              {showPollResults && (
                                <small>
                                  {percent}% ({votes})
                                </small>
                              )}
                            </span>

                            {showPollResults && (
                              <span className="result-track">
                                <span style={{ width: `${percent}%` }} />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="poll-foot">
                      <span>
                        {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
                      </span>

                      {state.poll.active ? (
                        myRole === "Student" ? (
                          voted ? (
                            <span className="voted">
                              <Check size={13} /> Vote submitted
                            </span>
                          ) : (
                            <span>Select an answer</span>
                          )
                        ) : (
                          <span>
                            Live results · {totalVotes}{" "}
                            {totalVotes === 1 ? "vote" : "votes"}
                          </span>
                        )
                      ) : (
                        <span>Voting closed</span>
                      )}
                    </div>
                  </>
                )}

                {myRole === "Lecturer" && (
                  <div className="lecturer-tools">
                    <button
                      className="primary full"
                      onClick={() => setPollOpen(true)}
                    >
                      <Plus size={16} /> Create a poll
                    </button>

                    {state.poll?.active && (
                      <button
                        className="subtle-button full"
                        onClick={closePoll}
                      >
                        Close current poll
                      </button>
                    )}
                  </div>
                )}
              </section>

              {/* Lecture recordings and AI summaries */}
              <section className="panel recordings-panel">
                <div className="panel-head">
                  <div>
                    <h3>Lecture recordings</h3>
                    <p>Recordings and AI-generated summaries</p>
                  </div>

                  <div className="recording-count">
                    <FileText size={14} />
                    {state.recordings.length}
                  </div>
                </div>

                {myRole === "Lecturer" && (
                  <form
                    className="recording-upload"
                    onSubmit={uploadRecording}
                  >
                    <label
                      className={`recording-dropzone ${selectedRecording ? "has-file" : ""}`}
                    >
                      <input
                        type="file"
                        accept="audio/*,video/*"
                        onChange={(e) =>
                          setSelectedRecording(e.target.files?.[0] || null)
                        }
                        disabled={uploading}
                      />

                      <div className="recording-upload-icon">
                        <Upload size={21} />
                      </div>

                      <b>
                        {selectedRecording
                          ? selectedRecording.name
                          : "Upload a lecture recording"}
                      </b>

                      <span>
                        {selectedRecording
                          ? formatFileSize(selectedRecording.size)
                          : "Choose an audio or video file"}
                      </span>
                    </label>

                    <button
                      type="submit"
                      className="primary full"
                      disabled={!selectedRecording || uploading}
                    >
                      {uploading ? (
                        <>
                          <span className="upload-spinner" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Sparkles size={16} />
                          Upload and generate summary
                        </>
                      )}
                    </button>

                    <p className="recording-upload-hint">
                      AI will transcribe and summarize the recording.
                    </p>
                  </form>
                )}

                {state.recordings.length === 0 ? (
                  <div className="recordings-empty">
                    <FileAudio size={23} />
                    <b>No recordings yet</b>
                    <p>
                      {myRole === "Lecturer"
                        ? "Upload a recording to create an AI-powered lecture summary."
                        : "Your lecturer's uploaded recordings and summaries will appear here."}
                    </p>
                  </div>
                ) : (
                  <div className="recording-list">
                    {state.recordings.map((recording) => {
                      const expanded = expandedRecordings.includes(recording.id);
                      const summary = recording.summary;

                      return (
                        <article
                          className="recording-item"
                          key={recording.id}
                        >
                          <div className="recording-item-head">
                            <div className="recording-file-icon">
                              {recording.mimeType?.startsWith("video/") ? (
                                <FileVideo size={19} />
                              ) : (
                                <FileAudio size={19} />
                              )}
                            </div>

                            <div className="recording-file-info">
                              <b title={recording.filename}>
                                <bdi>{recording.filename}</bdi>
                              </b>
                              <small>
                                {formatFileSize(recording.size)}
                              </small>
                            </div>
                          </div>

                          <div className={`recording-status ${recording.status}`}>
                            {recording.status === "completed" ? (
                              <Check size={14} />
                            ) : recording.status === "failed" ? (
                              <AlertCircle size={14} />
                            ) : (
                              <Clock size={14} />
                            )}

                            {recording.status === "completed"
                              ? "Summary ready"
                              : recording.status === "failed"
                                ? "Processing failed"
                                : recording.status === "processing"
                                  ? "Generating AI summary..."
                                  : "Uploaded"}
                          </div>

                          {recording.status === "failed" && recording.error && (
                            <p className="recording-error">
                              {recording.error}
                            </p>
                          )}

                          {recording.status === "completed" && summary && (
                            <>
                              <button
                                className="summary-toggle"
                                onClick={() => toggleRecording(recording.id)}
                              >
                                <FileText size={15} />
                                {expanded ? "Hide summary" : "View AI summary"}
                                {expanded ? (
                                  <ChevronUp size={15} />
                                ) : (
                                  <ChevronDown size={15} />
                                )}
                              </button>

                              {expanded && (
                                <LectureSummary summary={summary} />
                              )}
                            </>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="tip-card">
                <div className="tip-icon">
                  <Sparkles size={17} />
                </div>
                <div>
                  <b>A better way to learn</b>
                  <p>
                    Ask questions as they come up. Your lecturer can address
                    them during the session.
                  </p>
                </div>
              </section>

              <div className="room-info">
                <span>LECTURE CODE</span>
                <b>{form.code}</b>
                <button
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(form.code)
                      .then(() => setToast("Lecture code copied."))
                      .catch(() => setToast("Could not copy lecture code."))
                  }
                >
                  Copy code
                </button>
              </div>
            </aside>
          </div>
          </div>

          <div
            id="tabpanel-attendance"
            role="tabpanel"
            aria-labelledby="tab-attendance"
            hidden={activeTab !== "attendance"}
          >
            {state.attendance && (
              <AttendancePanel
                socket={socket}
                server={SERVER}
                code={form.code}
                role={myRole}
                attendance={state.attendance}
                roster={roster}
                onToast={setToast}
              />
            )}
          </div>

          <div
            id="tabpanel-assignments"
            role="tabpanel"
            aria-labelledby="tab-assignments"
            hidden={activeTab !== "assignments"}
          >
            <AssignmentsPanel
              server={SERVER}
              code={form.code}
              role={myRole}
              studentId={form.studentId}
            />
          </div>

          <footer className="footer">
            LectureHub <span>·</span> Built for better learning
            {myRole === "Lecturer" && (
              <span className="footer-right">
                {state.attendance?.presentCount ?? 0} students marked present
              </span>
            )}
          </footer>
        </div>
      </main>

      {pollOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setPollOpen(false)}
        >
          <form
            className="modal"
            onSubmit={createPoll}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <div className="eyebrow">LECTURER TOOLS</div>
                <h3>Create a live poll</h3>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setPollOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <label>
              Question
              <input
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                required
                maxLength={240}
              />
            </label>

            <label>
              Answer options
              <small>Separate each option with a comma</small>
              <textarea
                rows={4}
                value={pollOptions}
                onChange={(e) => setPollOptions(e.target.value)}
                required
              />
            </label>

            <div className="modal-note">
              Your poll will immediately appear for everyone in this lecture.
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="subtle-button"
                onClick={() => setPollOpen(false)}
              >
                Cancel
              </button>

              <button className="primary" type="submit">
                Publish poll <Send size={15} />
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="toast">
          <Check size={15} />
          {toast}
        </div>
      )}
    </div>
  );
}

const studentLabel = (student) => `${student.lastName} ${student.firstName}`;

const normalize = (text) => text.toLowerCase().replace(/\s+/g, " ").trim();

// Type-to-filter picker. Typing only narrows the list; a student must
// still be chosen from it, so free text never becomes the selected value.
function StudentPicker({ roster, value, onChange }) {
  const selected = roster.find((student) => student.id === value) ?? null;

  const [query, setQuery] = useState(selected ? studentLabel(selected) : "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef(null);

  const matches = useMemo(() => {
    const q = normalize(query);

    // Showing the selected name in the box should not filter the list.
    if (!q || (selected && query === studentLabel(selected))) return roster;

    return roster.filter((student) =>
      normalize(`${student.lastName} ${student.firstName}`).includes(q) ||
      normalize(`${student.firstName} ${student.lastName}`).includes(q)
    );
  }, [roster, query, selected]);

  // Keep the highlighted option scrolled into view.
  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const choose = (student) => {
    onChange(student.id);
    setQuery(studentLabel(student));
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => Math.min(Math.max(i + step, 0), matches.length - 1));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      if (matches[active]) choose(matches[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const loading = roster.length === 0;

  return (
    <div className="student-picker">
      <input
        id="student-picker"
        role="combobox"
        aria-expanded={open}
        aria-controls="student-picker-list"
        aria-autocomplete="list"
        aria-activedescendant={open && matches[active] ? `student-${matches[active].id}` : undefined}
        autoComplete="off"
        dir="auto"
        disabled={loading}
        placeholder={loading ? "Loading class list..." : "Type to search the class list"}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
          // Editing the text clears the choice until a name is picked again.
          if (value) onChange("");
        }}
        onFocus={(e) => {
          e.target.select();
          setActive(Math.max(0, roster.findIndex((s) => s.id === value)));
          setOpen(true);
        }}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          // Leaving the box restores the chosen name, or clears stray text.
          setQuery(selected ? studentLabel(selected) : "");
        }}
        onKeyDown={onKeyDown}
      />

      <ChevronDown size={16} className="student-picker-caret" aria-hidden="true" />

      {open && (
        <ul
          id="student-picker-list"
          role="listbox"
          className="student-picker-list"
          ref={listRef}
          // Keep focus in the input so the click registers before blur.
          onMouseDown={(e) => e.preventDefault()}
        >
          {matches.length === 0 ? (
            <li className="student-picker-empty">No matching names</li>
          ) : (
            matches.map((student, index) => (
              <li
                key={student.id}
                id={`student-${student.id}`}
                data-index={index}
                role="option"
                aria-selected={student.id === value}
                className={[
                  index === active ? "active" : "",
                  student.id === value ? "selected" : "",
                ].join(" ")}
                dir="auto"
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(student)}
              >
                {studentLabel(student)}
                {student.id === value && <Check size={14} />}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

function Stat({ icon, label, value, note }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div className="stat-copy">
        <span>{label}</span>
        <b>{value}</b>
        <small>{note}</small>
      </div>
    </div>
  );
}

function ChatMessage({ item }) {
  const isLecturer = item.role === "Lecturer";

  const icon =
    item.kind === "question" ? (
      <CircleHelp size={14} />
    ) : item.kind === "suggestion" ? (
      <Lightbulb size={14} />
    ) : (
      <MessageSquare size={14} />
    );

  return (
    <article className="chat-message">
      <div className={`message-avatar ${isLecturer ? "lecturer" : ""}`}>
        {isLecturer ? (
          <Presentation size={17} />
        ) : (
          item.anonymous ? "A" : item.author.slice(0, 1).toUpperCase()
        )}
      </div>

      <div className="message-body">
        <div className="message-meta">
          <b>{item.anonymous ? "Anonymous Student" : item.author}</b>

          {isLecturer && (
            <span className="lecturer-tag">LECTURER</span>
          )}

          <span className={`kind-tag ${item.kind}`}>
            {icon}
            {item.kind}
          </span>

          <time>{timeLabel(item.createdAt)}</time>
        </div>

        <p>{item.body}</p>
      </div>
    </article>
  );
}

const LECTURE_TABS = [
  { id: "lecture", label: "Lecture", Icon: BookOpen },
  { id: "attendance", label: "Attendance", Icon: Camera },
  { id: "assignments", label: "Assignments", Icon: ClipboardList },
];

function LectureTabs({ active, onChange, count, countLabel }) {
  const onKeyDown = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const index = LECTURE_TABS.findIndex((tab) => tab.id === active);
    const next =
      LECTURE_TABS[(index + step + LECTURE_TABS.length) % LECTURE_TABS.length];
    onChange(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  };

  return (
    <div className="lecture-tabs" role="tablist" aria-label="Lecture sections">
      {LECTURE_TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          id={`tab-${id}`}
          type="button"
          role="tab"
          aria-selected={active === id}
          aria-controls={`tabpanel-${id}`}
          tabIndex={active === id ? 0 : -1}
          className={active === id ? "active" : ""}
          onClick={() => onChange(id)}
          onKeyDown={onKeyDown}
        >
          <Icon size={15} /> {label}
          {id === "attendance" && count !== null && (
            <span className="tab-count" aria-label={`${count} ${countLabel}`}>
              {count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
