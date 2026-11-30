import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Lightbulb,
  LoaderCircle,
  Plus,
  Sparkles,
  Upload,
  Trash2,
} from "lucide-react";
import "./assignments.css";

export default function AssignmentsPanel({ server, code, role, studentId }) {
  const isLecturer = role === "Lecturer";
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [review, setReview] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [form, setForm] = useState({
    id: "",
    title: "",
    description: "",
    instructions: "",
  });

  const selectedAssignment = useMemo(
    () => assignments.find((item) => item.id === selectedId) || null,
    [assignments, selectedId]
  );

  const loadAssignments = async (keepSelection = true) => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch(
        `${server}/api/lectures/${encodeURIComponent(code)}/assignments`
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not load assignments.");
      const next = data.assignments || [];
      setAssignments(next);
      setSelectedId((current) => {
        if (keepSelection && next.some((item) => item.id === current)) return current;
        return next[0]?.id || "";
      });
    } catch (err) {
      setLoadError(err.message || "Could not load assignments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments(false);
    // The component is mounted for one lecture session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server, code]);

  useEffect(() => {
    if (isLecturer || !selectedId || !studentId) {
      setReview(null);
      setReviewLoading(false);
      return undefined;
    }

    let cancelled = false;
    setReview(null);
    setReviewLoading(true);
    fetch(
      `${server}/api/lectures/${encodeURIComponent(code)}/assignments/${encodeURIComponent(selectedId)}/my-reviews`,
      { headers: { "x-user-role": role, "x-student-id": studentId } }
    )
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Could not load your saved review.");
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        const latest = data.reviews?.[0];
        setReview(latest ? {
          review: latest.review,
          sharedNotesAdded: 0,
          sharedNotesTotal: 0,
          isPrevious: true,
        } : null);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load your saved review.");
      })
      .finally(() => {
        if (!cancelled) setReviewLoading(false);
      });

    return () => { cancelled = true; };
  }, [server, code, role, studentId, selectedId, isLecturer]);

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
    setNotice("");
  };

  const createAssignment = async (event) => {
    event.preventDefault();
    setCreating(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `${server}/api/lectures/${encodeURIComponent(code)}/assignments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-role": role,
          },
          body: JSON.stringify({
            id: form.id.trim().toLowerCase(),
            title: form.title.trim(),
            description: form.description.trim(),
            instructions: form.instructions.trim(),
          }),
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not create assignment.");
      setForm({ id: "", title: "", description: "", instructions: "" });
      setNotice(`Assignment “${data.assignment.title}” was created.`);
      await loadAssignments(false);
      setSelectedId(data.assignment.id);
    } catch (err) {
      setError(err.message || "Could not create assignment.");
    } finally {
      setCreating(false);
    }
  };

  const deleteAssignment = async (assignment) => {
    if (!window.confirm(`Delete “${assignment.title}”? All saved reviews and shared notes will be permanently deleted.`)) return;
    setDeleting(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${server}/api/lectures/${encodeURIComponent(code)}/assignments/${encodeURIComponent(assignment.id)}`, {
        method: "DELETE", headers: { "x-user-role": role },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not delete assignment.");
      setAssignments(current => current.filter(item => item.id !== assignment.id));
      setNotice(`Assignment “${assignment.title}” was deleted.`);
      await loadAssignments(true);
    } catch (err) { setError(err.message); }
    finally { setDeleting(false); }
  };

  const submitAssignment = async (event) => {
    event.preventDefault();
    if (!selectedAssignment || !selectedFile) {
      setError("Choose an assignment and a file before requesting a review.");
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");
    setReview(null);
    try {
      const body = new FormData();
      body.append("submission", selectedFile);
      const response = await fetch(
        `${server}/api/lectures/${encodeURIComponent(code)}/assignments/${encodeURIComponent(selectedAssignment.id)}/submissions`,
        {
          method: "POST",
          headers: {
            "x-user-role": role,
            "x-student-id": studentId,
          },
          body,
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "The assignment could not be reviewed.");
      setReview(data);
      setSelectedFile(null);
      const fileInput = document.getElementById("assignment-submission-file");
      if (fileInput) fileInput.value = "";
      setNotice(
        data.sharedNotesAdded > 0
          ? `Review complete. ${data.sharedNotesAdded} new shared tip${data.sharedNotesAdded === 1 ? "" : "s"} added for future students.`
          : "Review complete. No new shared tips were needed."
      );
      await loadAssignments(true);
    } catch (err) {
      setError(err.message || "The assignment could not be reviewed.");
    } finally {
      setSubmitting(false);
    }
  };

  const downloadNotes = async (assignment) => {
    setError("");
    try {
      const response = await fetch(
        `${server}/api/lectures/${encodeURIComponent(code)}/assignments/${encodeURIComponent(assignment.id)}/notes`,
        { headers: { "x-user-role": role } }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not download the shared notes.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${assignment.id}_notes.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Could not download the shared notes.");
    }
  };

  return (
    <section className="assignments-page">
      <div className="assignments-heading">
        <div className="assignments-heading-icon"><ClipboardList size={21} /></div>
        <div>
          <div className="eyebrow">AI-POWERED LEARNING</div>
          <h2>Assignments</h2>
          <p>
            {isLecturer
              ? "Create assignments and build a shared collection of learning tips."
              : "Submit your work to receive private, constructive AI feedback."}
          </p>
        </div>
      </div>

      {error && <div className="assignment-alert error"><AlertCircle size={16} />{error}</div>}
      {loadError && <div className="assignment-alert error"><AlertCircle size={16} />{loadError}</div>}
      {notice && <div className="assignment-alert success"><CheckCircle2 size={16} />{notice}</div>}

      {isLecturer && (
        <form className="assignment-create-card" onSubmit={createAssignment}>
          <div className="assignment-card-heading">
            <div className="assignment-card-icon"><Plus size={18} /></div>
            <div><h3>Open a new assignment</h3><p>Students in this lecture will be able to submit their work for review.</p></div>
          </div>
          <div className="assignment-form-grid">
            <label>
              Assignment ID
              <input
                value={form.id}
                onChange={(event) => updateForm("id", event.target.value)}
                placeholder="ex1"
                pattern="[a-zA-Z0-9_-]{1,40}"
                maxLength={40}
                required
              />
              <small>Used for the shared notes filename, e.g. ex1_notes.txt.</small>
            </label>
            <label>
              Assignment title
              <input
                value={form.title}
                onChange={(event) => updateForm("title", event.target.value)}
                placeholder="Exercise 1 — Introduction to Algorithms"
                maxLength={120}
                required
              />
            </label>
          </div>
          <label>
            Short description <span className="optional-label">Optional</span>
            <input
              value={form.description}
              onChange={(event) => updateForm("description", event.target.value)}
              placeholder="A short description students will see"
              maxLength={500}
            />
          </label>
          <label>
            Official assignment instructions
            <textarea
              value={form.instructions}
              onChange={(event) => updateForm("instructions", event.target.value)}
              placeholder="Paste the assignment requirements, questions, constraints and submission expectations..."
              rows={6}
              maxLength={12000}
              required
            />
          </label>
          <button className="primary assignment-primary" type="submit" disabled={creating}>
            {creating ? <><LoaderCircle className="assignment-spin" size={16} /> Creating...</> : <><Plus size={16} /> Create assignment</>}
          </button>
        </form>
      )}

      <div className="assignment-list-card">
        <div className="assignment-list-heading">
          <div><h3>{isLecturer ? "Your assignments" : "Available assignments"}</h3><p>{assignments.length} {assignments.length === 1 ? "assignment" : "assignments"} in {code}</p></div>
          <button className="assignment-refresh" type="button" onClick={() => loadAssignments(true)} disabled={loading} aria-label="Refresh assignments">↻</button>
        </div>

        {loading ? (
          <div className="assignment-empty"><LoaderCircle className="assignment-spin" size={22} /><span>Loading assignments...</span></div>
        ) : assignments.length === 0 ? (
          <div className="assignment-empty"><BookOpen size={25} /><b>No assignments yet</b><span>{isLecturer ? "Create an assignment above to let students submit their work." : "Your lecturer has not opened an assignment yet."}</span></div>
        ) : (
          <div className="assignment-list">
            {assignments.map((assignment) => (
              <article key={assignment.id} className={`assignment-item ${selectedId === assignment.id ? "selected" : ""}`}>
                <button type="button" className="assignment-select" disabled={submitting} onClick={() => { setSelectedId(assignment.id); setReview(null); setSelectedFile(null); setError(""); }}>
                  <span className="assignment-item-icon"><FileText size={18} /></span>
                  <span className="assignment-item-copy"><b>{assignment.title}</b><small><code>{assignment.id}</code>{assignment.description ? ` · ${assignment.description}` : ""}</small></span>
                  <span className="assignment-item-chevron">{selectedId === assignment.id ? "−" : "+"}</span>
                </button>
                {isLecturer && selectedId === assignment.id && (
                  <div className="assignment-lecturer-meta">
                    <span>{assignment.submissionCount || 0} submissions reviewed</span>
                    <span>{assignment.sharedNotesCount || 0} shared tips</span>
                    <button type="button" onClick={() => downloadNotes(assignment)}><Download size={14} /> Download {assignment.id}_notes.txt</button>
                    <button className="assignment-delete" type="button" disabled={deleting} onClick={() => deleteAssignment(assignment)}><Trash2 size={14} /> Delete assignment</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      {!isLecturer && selectedAssignment && (
        <div className="assignment-submit-card">
          <div className="assignment-card-heading">
            <div className="assignment-card-icon"><Upload size={18} /></div>
            <div><h3>Submit {selectedAssignment.title}</h3><p>Upload your solution to receive an individual AI review.</p></div>
          </div>
          <div className="assignment-instructions">
            <b>Assignment instructions</b>
            <p>{selectedAssignment.instructions}</p>
          </div>
          <form onSubmit={submitAssignment}>
            <label className={`assignment-file-picker ${selectedFile ? "has-file" : ""}`} htmlFor="assignment-submission-file">
              <Upload size={20} />
              <b>{selectedFile ? selectedFile.name : "Choose your submission"}</b>
              <span>{selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB` : "PDF, text/source files or ZIP project · Up to 25 MB"}</span>
              <input id="assignment-submission-file" type="file" disabled={submitting} onChange={(event) => { setSelectedFile(event.target.files?.[0] || null); setReview(null); setError(""); }} />
            </label>
            <button className="primary assignment-primary" type="submit" disabled={!selectedFile || submitting}>
              {submitting ? <><LoaderCircle className="assignment-spin" size={16} /> Reviewing your work...</> : <><Sparkles size={16} /> Submit for AI review</>}
            </button>
            <p className="assignment-privacy-note">Files are sent to Gemini for analysis. ZIP projects include readable files and structure; binaries and selected dependency/secret files are excluded. Readable text is limited to 1 MB. Remove confidential data before submitting. Shared notes are intended to contain only general, non-identifying tips.</p>
          </form>
        </div>
      )}

      {reviewLoading && <div className="assignment-empty"><LoaderCircle className="assignment-spin" size={20} /><span>Loading your previous review...</span></div>}

      {review && (
        <section className="assignment-review-card">
          <div className="assignment-review-heading"><div className="assignment-card-icon"><Sparkles size={18} /></div><div><h3>{review.isPrevious ? "Your latest saved review" : "Your AI review"}</h3><p>Constructive feedback on your submitted work</p></div><span className="review-ready"><CheckCircle2 size={14} /> Complete</span></div>
          <div className="review-overview"><b>Overview</b><p>{review.review.overview}</p></div>
          <div className="review-columns">
            <ReviewList title="Strengths" items={review.review.strengths} type="strength" />
            <ReviewList title="Areas to improve" items={review.review.weaknesses} type="weakness" />
          </div>
          <ReviewList title="Actionable tips" items={review.review.tips} type="tip" />
          <div className="shared-notes-result"><Lightbulb size={17} /><span>{review.isPrevious ? "Your saved feedback is shown here. The shared knowledge base has continued to grow since this review." : review.sharedNotesAdded > 0 ? `${review.sharedNotesAdded} new general tip${review.sharedNotesAdded === 1 ? "" : "s"} added to the shared knowledge base. ${review.sharedNotesTotal} total tips are available to inform future reviews.` : "The shared knowledge base did not need any additional tips from this review."}</span></div>
        </section>
      )}

      {isLecturer && assignments.length > 0 && (
        <div className="assignment-shared-note"><Lightbulb size={17} /><p>The shared notes contain anonymized, reusable learning tips only. Individual submissions and reviews are stored separately and are not shown to other students.</p></div>
      )}
    </section>
  );
}

function ReviewList({ title, items, type }) {
  if (!items?.length) return null;
  return (
    <div className={`review-list ${type}`}>
      <h4>{title}</h4>
      <ul>{items.map((item, index) => <li key={`${type}-${index}`}>{item}</li>)}</ul>
    </div>
  );
}
