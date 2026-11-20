import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera, Check, Download, Eye, EyeOff, ImagePlus, MapPin, Search, Trash2,
  UserCheck, UserPlus, X, ZoomIn, ZoomOut,
} from "lucide-react";
import "./attendance.css";

const ZOOM_LEVELS = [1, 1.5, 2, 3];

const fullName = (student) => `${student.lastName} ${student.firstName}`;

const timeLabel = (iso) =>
  new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function AttendancePanel({
  socket, server, code, role, attendance, roster, onToast,
}) {
  const isLecturer = role === "Lecturer";
  const photo = attendance.photo;
  const records = attendance.records ?? [];
  const mine = attendance.mine ?? null;

  const [zoom, setZoom] = useState(1);
  const [pending, setPending] = useState(null); // student: unconfirmed { x, y }
  const [selected, setSelected] = useState(null); // lecturer: studentId
  const [hovered, setHovered] = useState(null);
  const [showNames, setShowNames] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const imageRef = useRef(null);

  const rosterById = useMemo(
    () => new Map(roster.map((student) => [student.id, student])),
    [roster]
  );

  // Reset local interaction state when the photo changes.
  useEffect(() => {
    setPending(null);
    setSelected(null);
    setZoom(1);
  }, [photo?.id]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setPending(null);
        setSelected(null);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const emit = (event, payload, success) => {
    setBusy(true);

    socket.emit(event, payload, (res) => {
      setBusy(false);

      if (!res?.ok) {
        onToast(res?.error || "Something went wrong.");
      } else if (success) {
        onToast(success);
      }
    });
  };

  const nameOf = (studentId) => {
    const student = rosterById.get(studentId);
    return student ? fullName(student) : "Unknown student";
  };

  const uploadPhoto = async (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      onToast("Please select an image file.");
      return;
    }

    const photoTags = records.filter((r) => r.method === "photo").length;

    if (
      photoTags > 0 &&
      !window.confirm(
        `Replacing the photo removes ${photoTags} student ${photoTags === 1 ? "tag" : "tags"}. Manual marks are kept. Continue?`
      )
    ) {
      return;
    }

    setUploading(true);

    try {
      const data = new FormData();
      data.append("photo", file);

      const response = await fetch(
        `${server}/api/lectures/${encodeURIComponent(code)}/attendance/photo`,
        { method: "POST", headers: { "x-user-role": role }, body: data }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "The photo could not be uploaded.");
      }

      onToast("Photo shared. Students can now tag themselves.");
    } catch (err) {
      onToast(err.message || "Photo upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const deletePhoto = async () => {
    const photoTags = records.filter((r) => r.method === "photo").length;

    if (
      !window.confirm(
        photoTags > 0
          ? `Delete the hall photo? This also removes ${photoTags} student ${photoTags === 1 ? "tag" : "tags"}. Manual marks are kept.`
          : "Delete the hall photo?"
      )
    ) {
      return;
    }

    setBusy(true);

    try {
      const response = await fetch(
        `${server}/api/lectures/${encodeURIComponent(code)}/attendance/photo`,
        { method: "DELETE", headers: { "x-user-role": role } }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "The photo could not be deleted.");
      }

      onToast("Hall photo deleted.");
    } catch (err) {
      onToast(err.message || "The photo could not be deleted.");
    } finally {
      setBusy(false);
    }
  };

  const [exporting, setExporting] = useState(false);

  // Download the present/absent list as a CSV file.
  const downloadAttendance = async () => {
    setExporting(true);

    try {
      const response = await fetch(
        `${server}/api/lectures/${encodeURIComponent(code)}/attendance/export`,
        { headers: { "x-user-role": role } }
      );

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "The attendance list could not be downloaded.");
      }

      const filename =
        response.headers
          .get("Content-Disposition")
          ?.match(/filename="([^"]+)"/)?.[1] ?? `attendance-${code}.csv`;

      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      onToast(err.message || "The attendance list could not be downloaded.");
    } finally {
      setExporting(false);
    }
  };

  // Students can place a single pin; once marked present the photo is locked.
  const canTag = !isLecturer && !mine;

  // Convert a click on the photo into coordinates relative to the image (0..1).
  const onPhotoClick = (e) => {
    if (isLecturer) {
      setSelected(null);
      return;
    }

    if (!canTag) return;

    const rect = imageRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    if (x < 0 || x > 1 || y < 0 || y > 1) return;

    setPending({ x, y });
  };

  const confirmTag = () => {
    if (!pending || !photo) return;

    emit(
      "attendance:tag",
      { photoId: photo.id, x: pending.x, y: pending.y },
      "You're marked present."
    );

    setPending(null);
  };

  // Lecturers see every pin with a name; students only ever see their own.
  const pins = isLecturer
    ? records
        .filter((r) => r.method === "photo")
        .map((r) => ({ key: r.studentId, x: r.x, y: r.y, name: nameOf(r.studentId) }))
    : mine?.method === "photo"
      ? [{ key: "mine", x: mine.x, y: mine.y, name: "You", mine: true }]
      : [];

  const selectedRecord = isLecturer
    ? records.find((r) => r.studentId === selected && r.method === "photo")
    : null;

  const stepZoom = (step) => {
    const index = ZOOM_LEVELS.indexOf(zoom) + step;
    setZoom(ZOOM_LEVELS[Math.min(Math.max(index, 0), ZOOM_LEVELS.length - 1)]);
  };

  return (
    <section className="panel attendance-panel">
      <div className="panel-head">
        <div>
          <h3>Photo attendance</h3>
          <p>
            {isLecturer
              ? "Share a photo of the hall and review who tagged themselves"
              : "Find yourself in the lecture hall photo"}
          </p>
        </div>

        <div className="attendance-count" title="Students marked present">
          <UserCheck size={14} />
          {attendance.presentCount} / {attendance.rosterSize}
        </div>
      </div>

      <div className={`attendance-body ${isLecturer ? "lecturer" : ""}`}>
        <div className="attendance-photo-column">
          {isLecturer && (
            <div className="attendance-actions">
              <label className={`attendance-upload ${uploading ? "busy" : ""}`}>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploading}
                  onChange={(e) => {
                    uploadPhoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {uploading ? (
                  <span className="upload-spinner" />
                ) : photo ? (
                  <Camera size={15} />
                ) : (
                  <ImagePlus size={15} />
                )}
                {uploading
                  ? "Uploading..."
                  : photo
                    ? "Replace hall photo"
                    : "Upload hall photo"}
              </label>

              <button
                type="button"
                className="subtle-button download-attendance"
                disabled={exporting}
                onClick={downloadAttendance}
              >
                <Download size={14} />
                {exporting ? "Preparing..." : "Download attendance (CSV)"}
              </button>

              {photo && (
                <button
                  type="button"
                  className="subtle-button delete-photo"
                  disabled={busy || uploading}
                  onClick={deletePhoto}
                >
                  <Trash2 size={14} /> Delete photo
                </button>
              )}

              {photo && (
                <button
                  type="button"
                  className="subtle-button names-toggle"
                  aria-pressed={showNames}
                  onClick={() => setShowNames((v) => !v)}
                >
                  {showNames ? <EyeOff size={14} /> : <Eye size={14} />}
                  {showNames ? "Hide names" : "Show names"}
                </button>
              )}
            </div>
          )}

          {!isLecturer && photo && (
            <div className={`attendance-status ${mine ? "present" : ""}`}>
              {mine ? (
                <>
                  <Check size={15} />
                  <span>
                    {mine.method === "manual"
                      ? "Your lecturer marked you present."
                      : "You're marked present. Placed the pin in the wrong spot? Remove it and tag yourself again."}
                  </span>
                  {mine.method === "photo" && (
                    <button
                      type="button"
                      className="link-button"
                      disabled={busy}
                      onClick={() =>
                        emit("attendance:untag", {}, "Your tag was removed.")
                      }
                    >
                      Remove my tag
                    </button>
                  )}
                </>
              ) : (
                <>
                  <MapPin size={15} />
                  <span>Tap your face in the photo to mark your attendance.</span>
                </>
              )}
            </div>
          )}

          {!photo ? (
            <div className="attendance-empty">
              <Camera size={24} />
              <b>No hall photo yet</b>
              <p>
                {isLecturer
                  ? "Take a photo of the lecture hall and upload it. Students will tag themselves on it."
                  : "When your lecturer shares a photo of the hall, you can tag yourself here."}
              </p>
              {!isLecturer && mine && (
                <p className="attendance-empty-note">
                  <Check size={13} /> Your lecturer marked you present.
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="photo-viewport">
                <div
                  className={`photo-stage ${canTag ? "taggable" : ""}`}
                  style={{ width: `${zoom * 100}%` }}
                  onClick={onPhotoClick}
                >
                  <img
                    ref={imageRef}
                    src={`${server}${photo.url}`}
                    alt="Lecture hall"
                    draggable={false}
                  />

                  {pins.map((pin) => {
                    const highlight =
                      isLecturer && (selected === pin.key || hovered === pin.key);

                    return (
                      <div
                        key={pin.key}
                        className={`photo-pin-wrap ${highlight ? "highlight" : ""}`}
                        style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
                      >
                        <button
                          type="button"
                          className={`photo-pin ${pin.mine ? "mine" : ""} ${isLecturer ? "editable" : ""}`}
                          title={pin.name}
                          aria-label={isLecturer ? `Pin: ${pin.name}` : "Your pin"}
                          tabIndex={isLecturer ? 0 : -1}
                          onClick={(e) => {
                            if (!isLecturer) return;
                            e.stopPropagation();
                            setSelected(pin.key);
                          }}
                        >
                          <span />
                        </button>

                        {(pin.mine || (isLecturer && (showNames || highlight))) && (
                          <span className="pin-label" dir="auto">{pin.name}</span>
                        )}
                      </div>
                    );
                  })}

                  {pending && (
                    <>
                      <div
                        className="photo-pin-wrap"
                        style={{ left: `${pending.x * 100}%`, top: `${pending.y * 100}%` }}
                      >
                        <span className="photo-pin pending">
                          <span />
                        </span>
                      </div>

                      <PinPopover x={pending.x} y={pending.y}>
                        <b>Is this you?</b>
                        <small>You can place only one pin.</small>
                        <div className="pin-popover-actions">
                          <button
                            type="button"
                            className="subtle-button"
                            onClick={() => setPending(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="primary"
                            disabled={busy}
                            onClick={confirmTag}
                          >
                            <Check size={14} /> Confirm
                          </button>
                        </div>
                      </PinPopover>
                    </>
                  )}

                  {selectedRecord && (
                    <PinPopover x={selectedRecord.x} y={selectedRecord.y}>
                      <b dir="auto">{nameOf(selectedRecord.studentId)}</b>
                      <small>Tagged at {timeLabel(selectedRecord.markedAt)}</small>
                      <div className="pin-popover-actions">
                        <button
                          type="button"
                          className="subtle-button"
                          onClick={() => setSelected(null)}
                        >
                          Close
                        </button>
                        <button
                          type="button"
                          className="danger-button"
                          disabled={busy}
                          onClick={() => {
                            emit(
                              "attendance:remove",
                              { studentId: selectedRecord.studentId },
                              `Removed ${nameOf(selectedRecord.studentId)}'s pin and attendance.`
                            );
                            setSelected(null);
                          }}
                        >
                          <Trash2 size={14} /> Remove pin
                        </button>
                      </div>
                    </PinPopover>
                  )}
                </div>
              </div>

              <div className="photo-toolbar">
                <span>
                  {isLecturer
                    ? "Select a pin to remove it."
                    : "Zoom in to find yourself more easily."}
                </span>
                <div className="zoom-controls">
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Zoom out"
                    disabled={zoom === ZOOM_LEVELS[0]}
                    onClick={() => stepZoom(-1)}
                  >
                    <ZoomOut size={16} />
                  </button>
                  <span>{zoom}×</span>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Zoom in"
                    disabled={zoom === ZOOM_LEVELS.at(-1)}
                    onClick={() => stepZoom(1)}
                  >
                    <ZoomIn size={16} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {isLecturer && (
          <AttendanceList
            roster={roster}
            records={records}
            busy={busy}
            onHover={setHovered}
            onSelect={setSelected}
            onMark={(student) =>
              emit(
                "attendance:mark",
                { studentId: student.id },
                `${fullName(student)} marked present.`
              )
            }
            onRemove={(student) =>
              emit(
                "attendance:remove",
                { studentId: student.id },
                `${fullName(student)} removed from attendance.`
              )
            }
          />
        )}
      </div>
    </section>
  );
}

function PinPopover({ x, y, children }) {
  const below = y < 0.25;
  const align = x < 0.2 ? "start" : x > 0.8 ? "end" : "center";

  return (
    <div
      className={`pin-popover ${below ? "below" : "above"} align-${align}`}
      style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
      onClick={(e) => e.stopPropagation()}
      role="dialog"
    >
      {children}
    </div>
  );
}

function AttendanceList({ roster, records, busy, onHover, onSelect, onMark, onRemove }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const byStudent = useMemo(
    () => new Map(records.map((r) => [r.studentId, r])),
    [records]
  );

  const q = query.toLowerCase().replace(/\s+/g, " ").trim();

  const visible = roster.filter((student) => {
    const present = byStudent.has(student.id);

    if (filter === "present" && !present) return false;
    if (filter === "absent" && present) return false;

    return (
      !q ||
      fullName(student).toLowerCase().includes(q) ||
      `${student.firstName} ${student.lastName}`.toLowerCase().includes(q)
    );
  });

  const presentCount = roster.filter((s) => byStudent.has(s.id)).length;

  return (
    <div className="attendance-list">
      <div className="attendance-search">
        <Search size={14} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search students"
          aria-label="Search students"
          dir="auto"
        />
        {query && (
          <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>
            <X size={13} />
          </button>
        )}
      </div>

      <div className="attendance-filters" role="tablist">
        {[
          ["all", `All ${roster.length}`],
          ["present", `Present ${presentCount}`],
          ["absent", `Absent ${roster.length - presentCount}`],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={filter === value}
            className={`type-chip ${filter === value ? "selected" : ""}`}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="attendance-rows">
        {visible.length === 0 && (
          <li className="attendance-none">No matching students.</li>
        )}

        {visible.map((student) => {
          const record = byStudent.get(student.id);

          return (
            <li
              key={student.id}
              className={record ? "present" : ""}
              onMouseEnter={() => record?.method === "photo" && onHover(student.id)}
              onMouseLeave={() => onHover(null)}
            >
              <span className="attendance-name" dir="auto">
                {fullName(student)}
              </span>

              {record ? (
                <>
                  {record.method === "photo" ? (
                    <button
                      type="button"
                      className="method-tag photo"
                      title="Show pin on photo"
                      onClick={() => onSelect(student.id)}
                    >
                      <MapPin size={11} /> Photo
                    </button>
                  ) : (
                    <span className="method-tag manual">
                      <UserCheck size={11} /> Manual
                    </span>
                  )}
                  <button
                    type="button"
                    className="row-action remove"
                    aria-label={`Remove ${fullName(student)} from attendance`}
                    title="Remove attendance"
                    disabled={busy}
                    onClick={() => onRemove(student)}
                  >
                    <X size={14} />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="row-action add"
                  aria-label={`Mark ${fullName(student)} present`}
                  title="Mark present"
                  disabled={busy}
                  onClick={() => onMark(student)}
                >
                  <UserPlus size={14} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
