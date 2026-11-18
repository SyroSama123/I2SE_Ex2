
import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import {
  GraduationCap, Radio, Users, MessageCircle, BarChart3, Send, Plus,
  CircleHelp, Lightbulb, MessageSquare, Wifi, WifiOff, X, Check,
  Presentation, BookOpen, ChevronDown, Sparkles
} from "lucide-react";

const SERVER =
  import.meta.env.VITE_SERVER_URL ||
  `${window.location.protocol}//${window.location.hostname}:4000`;

const socket = io(SERVER, { autoConnect: false });

const initialForm = {
  name: "Alex Student",
  role: "Student",
  code: "CS101",
};

const timeLabel = (iso) =>
  new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

export default function App() {
  const [form, setForm] = useState(initialForm);
  const [joined, setJoined] = useState(false);
  const [connected, setConnected] = useState(false);

  const [state, setState] = useState({
    messages: [],
    poll: null,
    participants: 0,
  });

  const [message, setMessage] = useState("");
  const [kind, setKind] = useState("question");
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

  // Socket event listeners.
  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    const onState = (next) => {
      setState(next);
    };

    const onNew = (item) => {
      setState((s) => ({
        ...s,
        messages: [...s.messages, item].slice(-300),
      }));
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

  // Reset the local voting state whenever a new poll is created.
  useEffect(() => {
    setVoted(false);
  }, [state.poll?.id]);

  // Automatically clear toast notifications.
  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 2600);

    return () => clearTimeout(timer);
  }, [toast]);

  // Join a lecture.
  const join = () => {
    setError("");
    socket.connect();

    const doJoin = () =>
      socket.emit("lecture:join", form, (res) => {
        if (!res?.ok) {
          return setError(res?.error || "Could not join lecture.");
        }

        setState(res.state);
        setJoined(true);
        setVoted(false);
      });

    if (socket.connected) {
      doJoin();
    } else {
      socket.once("connect", doJoin);
    }
  };

  // Send a chat message.
  const sendMessage = (e) => {
    e.preventDefault();

    if (!message.trim()) return;

    socket.emit(
      "chat:send",
      { kind, body: message },
      (res) => {
        if (!res?.ok) {
          setToast(res?.error || "Message could not be sent.");
        } else {
          setMessage("");
        }
      }
    );
  };

  // Create a poll.
  const createPoll = (e) => {
    e.preventDefault();

    const options = pollOptions
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

    socket.emit(
      "poll:create",
      { question: pollQuestion, options },
      (res) => {
        if (!res?.ok) {
          return setToast(res?.error || "Could not create poll.");
        }

        setPollOpen(false);
        setVoted(false);
        setToast("Poll published to the lecture.");
      }
    );
  };

  // Submit a student vote.
  const vote = (index) => {
    if (!state.poll) return;

    socket.emit(
      "poll:vote",
      {
        pollId: state.poll.id,
        optionIndex: index,
      },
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

  // Close the current poll.
  const closePoll = () => {
    socket.emit("poll:close", {}, (res) => {
      if (!res?.ok) {
        setToast(res?.error || "Could not close poll.");
      } else {
        setToast("Poll closed.");
      }
    });
  };

  const totalVotes = state.poll?.totalVotes || 0;
  const myRole = form.role;

  // Lecturers always see results.
  // Students see results after voting or after the poll closes.
  const showPollResults =
    myRole === "Lecturer" ||
    voted ||
    state.poll?.active === false;

  // Join screen.
  if (!joined) {
    return (
      <div className="join-page">
        <div className="join-glow glow-one" />
        <div className="join-glow glow-two" />

        <div className="join-card">
          <div className="brand-mark">
            <GraduationCap size={27} />
          </div>

          <div className="eyebrow">
            UNIVERSITY LEARNING PLATFORM
          </div>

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
              join();
            }}
            className="join-form"
          >
            <label>
              Your display name
              <input
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                required
                maxLength={40}
                placeholder="e.g. Alex Cohen"
              />
            </label>

            <div className="form-grid">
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

              <label>
                Join as
                <select
                  value={form.role}
                  onChange={(e) =>
                    setForm({ ...form, role: e.target.value })
                  }
                >
                  <option>Student</option>
                  <option>Lecturer</option>
                </select>
              </label>
            </div>

            <button
              className="primary join-button"
              type="submit"
            >
              Enter lecture <span>→</span>
            </button>

            {error && (
              <div className="error-text">{error}</div>
            )}
          </form>

          <div className="join-foot">
            <span>
              <span className="dot" /> Live lecture rooms
            </span>
            <span>Attendance not enabled</span>
          </div>
        </div>

        <div className="join-caption">
          LECTUREHUB <span>·</span> LEARN TOGETHER
        </div>
      </div>
    );
  }

  // Main lecture dashboard.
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
          <BookOpen size={17} />
          Current lecture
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
              onClick={() => {
                socket.disconnect();
                setJoined(false);
                setState({
                  messages: [],
                  poll: null,
                  participants: 0,
                });
                setVoted(false);
              }}
            >
              <ChevronDown size={16} />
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
              {connected ? (
                <Wifi size={14} />
              ) : (
                <WifiOff size={14} />
              )}

              {connected ? "Connected" : "Reconnecting"}
            </div>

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
                <span className="course-muted">
                  · Lecture room
                </span>
              </h2>

              <p>
                Welcome in. Join the discussion and make your
                voice heard.
              </p>
            </div>

            <div className="live-pill">
              <Radio size={14} /> LIVE SESSION
            </div>
          </section>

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
              value={state.messages.length}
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
            {/* CHAT */}
            <section className="panel chat-panel">
              <div className="panel-head">
                <div>
                  <h3>Lecture discussion</h3>
                  <p>Questions, ideas and conversation</p>
                </div>

                <div className="member-count">
                  <span className="green-dot" />
                  {state.participants} online
                </div>
              </div>

              <div className="chat-stream">
                {state.messages.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <MessageSquare />
                    </div>

                    <b>Start the conversation</b>

                    <p>
                      Be the first to ask a question or share
                      an idea.
                    </p>
                  </div>
                ) : (
                  state.messages.map((item) => (
                    <ChatMessage
                      key={item.id}
                      item={item}
                    />
                  ))
                )}
              </div>

              <form
                className="composer"
                onSubmit={sendMessage}
              >
                <div className="composer-tools">
                  <button
                    type="button"
                    className={`type-chip ${
                      kind === "question" ? "selected" : ""
                    }`}
                    onClick={() => setKind("question")}
                  >
                    <CircleHelp size={14} /> Question
                  </button>

                  <button
                    type="button"
                    className={`type-chip ${
                      kind === "suggestion" ? "selected" : ""
                    }`}
                    onClick={() => setKind("suggestion")}
                  >
                    <Lightbulb size={14} /> Suggestion
                  </button>

                  <button
                    type="button"
                    className={`type-chip ${
                      kind === "message" ? "selected" : ""
                    }`}
                    onClick={() => setKind("message")}
                  >
                    <MessageSquare size={14} /> Message
                  </button>
                </div>

                <div className="composer-input">
                  <input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write a message to the lecture..."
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
                  Keep it constructive. Your message is visible
                  to everyone in this lecture.
                </div>
              </form>
            </section>

            {/* POLL AND SUPPORTING CONTENT */}
            <aside className="right-column">
              <section className="panel poll-panel">
                <div className="panel-head">
                  <div>
                    <h3>Live poll</h3>
                    <p>Participate in the lecture</p>
                  </div>

                  <div
                    className={`poll-status ${
                      state.poll?.active ? "active" : ""
                    }`}
                  >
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
                      When your lecturer launches a poll, it
                      will appear here.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="poll-question">
                      {state.poll.question}
                    </div>

                    <div className="poll-options">
                      {state.poll.options.map((option, i) => {
                        const votes =
                          state.poll.votes?.[i] ?? 0;

                        const percent = totalVotes
                          ? Math.round(
                              (votes / totalVotes) * 100
                            )
                          : 0;

                        return (
                          <button
                            key={i}
                            className={`poll-option ${
                              showPollResults ? "results" : ""
                            }`}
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
                                <span
                                  style={{
                                    width: `${percent}%`,
                                  }}
                                />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="poll-foot">
                      <span>
                        {totalVotes}{" "}
                        {totalVotes === 1 ? "vote" : "votes"}
                      </span>

                      {state.poll.active ? (
                        myRole === "Student" ? (
                          voted ? (
                            <span className="voted">
                              <Check size={13} />
                              Vote submitted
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

              <section className="tip-card">
                <div className="tip-icon">
                  <Sparkles size={17} />
                </div>

                <div>
                  <b>A better way to learn</b>
                  <p>
                    Ask questions as they come up. Your lecturer
                    can address them during the session.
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
                      .catch(() =>
                        setToast("Could not copy lecture code.")
                      )
                  }
                >
                  Copy code
                </button>
              </div>
            </aside>
          </div>

          <footer className="footer">
            LectureHub <span>·</span> Built for better learning
            <span className="footer-right">
              Attendance feature is not enabled
            </span>
          </footer>
        </div>
      </main>

      {/* CREATE POLL MODAL */}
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
                onChange={(e) =>
                  setPollQuestion(e.target.value)
                }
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
                onChange={(e) =>
                  setPollOptions(e.target.value)
                }
                required
              />
            </label>

            <div className="modal-note">
              Your poll will immediately appear for everyone
              in this lecture.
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

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className="toast">
          <Check size={15} />
          {toast}
        </div>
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
      <div
        className={`message-avatar ${
          isLecturer ? "lecturer" : ""
        }`}
      >
        {isLecturer ? (
          <Presentation size={17} />
        ) : (
          item.author.slice(0, 1).toUpperCase()
        )}
      </div>

      <div className="message-body">
        <div className="message-meta">
          <b>{item.author}</b>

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
