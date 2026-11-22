import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays, CalendarX2, ChevronLeft, ChevronRight, Download, History,
  Pencil, Search, X,
} from "lucide-react";
import "./attendance-history.css";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Dates are plain "YYYY-MM-DD" keys; UTC keeps the arithmetic free of DST shifts.
const toUtc = (key) => new Date(`${key}T00:00:00Z`);
const toKey = (date) => date.toISOString().slice(0, 10);

const addDays = (key, days) => {
  const date = toUtc(key);
  date.setUTCDate(date.getUTCDate() + days);
  return toKey(date);
};

const formatDate = (key, options) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(toUtc(key));

export const shortDate = (key) =>
  formatDate(key, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

const fullName = (student) => `${student.lastName} ${student.firstName}`;

export function matchesSearch(student, query) {
  const q = query.toLowerCase().replace(/\s+/g, " ").trim();

  return (
    !q ||
    fullName(student).toLowerCase().includes(q) ||
    `${student.firstName} ${student.lastName}`.toLowerCase().includes(q) ||
    (student.email ?? "").toLowerCase().includes(q)
  );
}

export function AttendanceControls({ query, onQuery, filter, onFilter, total, present }) {
  return (
    <>
      <div className="attendance-search">
        <Search size={14} />
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search students"
          aria-label="Search students"
          dir="auto"
        />
        {query && (
          <button type="button" aria-label="Clear search" onClick={() => onQuery("")}>
            <X size={13} />
          </button>
        )}
      </div>

      <div className="attendance-filters" role="group" aria-label="Filter by status">
        {[
          ["all", `All ${total}`],
          ["present", `Present ${present}`],
          ["absent", `Absent ${total - present}`],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            className={`type-chip ${filter === value ? "selected" : ""}`}
            onClick={() => onFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}

export function DateNavigator({ today, value, openDate, savedDates, onChange }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const onPointer = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="date-nav" ref={rootRef}>
      <button
        type="button"
        className="date-nav-step"
        aria-label="Previous day"
        onClick={() => onChange(addDays(value, -1))}
      >
        <ChevronLeft size={15} />
      </button>

      <button
        type="button"
        className="date-nav-current"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <CalendarDays size={14} />
        {value === today ? `Today, ${formatDate(value, { day: "numeric", month: "short" })}` : shortDate(value)}
        {value === openDate && <span className="date-open-pill">Open</span>}
      </button>

      <button
        type="button"
        className="date-nav-step"
        aria-label="Next day"
        disabled={value >= today}
        onClick={() => onChange(addDays(value, 1))}
      >
        <ChevronRight size={15} />
      </button>

      {open && (
        <CalendarPopover
          today={today}
          value={value}
          openDate={openDate}
          savedDates={savedDates}
          onPick={(date) => {
            onChange(date);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

function CalendarPopover({ today, value, openDate, savedDates, onPick }) {
  const [month, setMonth] = useState(value.slice(0, 7));
  const saved = useMemo(() => new Set(savedDates.map((d) => d.date)), [savedDates]);

  const first = toUtc(`${month}-01`);
  const year = first.getUTCFullYear();
  const monthIndex = first.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const days = Array.from(
    { length: daysInMonth },
    (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`
  );

  const shiftMonth = (step) =>
    setMonth(toKey(new Date(Date.UTC(year, monthIndex + step, 1))).slice(0, 7));

  return (
    <div className="calendar-popover" role="dialog" aria-label="Choose a date">
      <div className="calendar-head">
        <button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
          <ChevronLeft size={15} />
        </button>
        <b>{formatDate(`${month}-01`, { month: "long", year: "numeric" })}</b>
        <button
          type="button"
          aria-label="Next month"
          disabled={month >= today.slice(0, 7)}
          onClick={() => shiftMonth(1)}
        >
          <ChevronRight size={15} />
        </button>
      </div>

      <div className="calendar-grid calendar-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day.slice(0, 2)}</span>
        ))}
      </div>

      <div className="calendar-grid">
        {days.map((day, index) => {
          const classes = [
            "calendar-day",
            day === value && "selected",
            day === today && "today",
            saved.has(day) && "has-record",
            day === openDate && "open",
          ].filter(Boolean).join(" ");

          return (
            <button
              key={day}
              type="button"
              className={classes}
              style={index === 0 ? { gridColumnStart: first.getUTCDay() + 1 } : undefined}
              disabled={day > today}
              aria-current={day === today ? "date" : undefined}
              aria-label={`${shortDate(day)}${day === openDate ? ", open" : saved.has(day) ? ", attendance saved" : ""}`}
              onClick={() => onPick(day)}
            >
              {index + 1}
            </button>
          );
        })}
      </div>

      <div className="calendar-foot">
        <div className="calendar-legend">
          <span><i /> Saved</span>
          {openDate && <span><i className="open" /> Open</span>}
        </div>
        <button type="button" className="subtle-button" onClick={() => onPick(today)}>
          Today
        </button>
      </div>
    </div>
  );
}

export function HistoryView({
  baseUrl, role, date, version, exporting, onDownload, backLabel, onBackToToday,
  onReopen, reopenBlockedBy, reopening, onToast,
}) {
  const [record, setRecord] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | empty | error
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState(false);
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    setEditing(false);
    setRecord(null);
    setStatus("loading");
  }, [date]);

  useEffect(() => {
    let cancelled = false;

    fetch(`${baseUrl}/history/${date}`, { headers: { "x-user-role": role } })
      .then(async (response) => {
        if (cancelled) return;

        if (response.status === 404) {
          setRecord(null);
          setStatus("empty");
          return;
        }

        if (!response.ok) throw new Error();

        const data = await response.json();

        if (!cancelled) {
          setRecord(data);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [baseUrl, role, date, version]);

  const setStudentStatus = async (student, next) => {
    if (student.status === next) return;

    setSavingId(student.id);

    try {
      const response = await fetch(`${baseUrl}/history/${date}`, {
        method: "PATCH",
        headers: { "x-user-role": role, "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: student.id, status: next }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "The change could not be saved.");
      }

      setRecord(result);
    } catch (err) {
      onToast(err.message || "The change could not be saved.");
    } finally {
      setSavingId(null);
    }
  };

  const reopenButton = onReopen && (
    <button
      type="button"
      className="subtle-button history-reopen"
      disabled={reopening || Boolean(reopenBlockedBy)}
      title={
        reopenBlockedBy
          ? `Save or close ${shortDate(reopenBlockedBy)} first`
          : "Open this date to upload a photo and take attendance"
      }
      onClick={onReopen}
    >
      <History size={14} /> {status === "empty" ? "Open this date" : "Reopen date"}
    </button>
  );

  if (status !== "ready") {
    const content = {
      loading: { title: "Loading attendance...", text: "" },
      empty: {
        title: "No attendance saved",
        text: `Nothing was saved for ${shortDate(date)}.`,
      },
      error: {
        title: "Could not load this date",
        text: "Check that the server is running and try again.",
      },
    }[status];

    return (
      <div className="attendance-body">
        <div className="attendance-empty">
          <CalendarX2 size={24} />
          <b>{content.title}</b>
          {content.text && <p>{content.text}</p>}
          {status !== "loading" && (
            <div className="history-empty-actions">
              {status === "empty" && reopenButton}
              <button type="button" className="subtle-button" onClick={onBackToToday}>
                {backLabel}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const students = record.students;
  const present = students.filter((s) => s.status === "Present").length;
  const visible = students.filter(
    (student) =>
      (filter === "all" || student.status.toLowerCase() === filter) &&
      matchesSearch(student, query)
  );

  return (
    <div className="attendance-body history-view">
      <div className="history-summary">
        <div>
          <b>{formatDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</b>
          <small>
            Saved {new Date(record.savedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
            {record.editedAt ? " · edited" : ""}
          </small>
        </div>

        <div className="history-actions">
          {reopenButton}
          <button
            type="button"
            className={`subtle-button history-edit ${editing ? "active" : ""}`}
            aria-pressed={editing}
            onClick={() => setEditing((v) => !v)}
          >
            <Pencil size={13} /> {editing ? "Done editing" : "Edit attendance"}
          </button>
          <button
            type="button"
            className="subtle-button download-attendance"
            disabled={exporting}
            onClick={onDownload}
          >
            <Download size={14} /> {exporting ? "Preparing..." : "Download CSV"}
          </button>
        </div>
      </div>

      <div className="history-controls">
        <AttendanceControls
          query={query}
          onQuery={setQuery}
          filter={filter}
          onFilter={setFilter}
          total={students.length}
          present={present}
        />
      </div>

      <div className="history-table-wrap">
        <table className="history-table">
          <thead>
            <tr>
              <th scope="col">Full name</th>
              <th scope="col">Email</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={3} className="history-none">No matching students.</td>
              </tr>
            )}

            {visible.map((student) => (
              <tr key={student.id}>
                <td className="history-name" dir="auto">{fullName(student)}</td>
                <td className="history-email" dir="ltr">{student.email || "—"}</td>
                <td className="history-status">
                  {editing ? (
                    <div className="status-toggle" role="group" aria-label={`Status of ${fullName(student)}`}>
                      {["Present", "Absent"].map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={student.status === option ? `on ${option.toLowerCase()}` : ""}
                          aria-pressed={student.status === option}
                          disabled={savingId === student.id}
                          onClick={() => setStudentStatus(student, option)}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className={`status-pill ${student.status.toLowerCase()}`}>
                      {student.status}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
