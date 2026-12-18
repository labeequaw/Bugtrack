
import { useCallback, useEffect, useState } from "react";
import api from "./api";

const STATUSES = ["open", "in_progress", "in_review", "resolved"];
const PRIORITIES = ["low", "medium", "high", "critical"];

function displayName(person) {
  if (!person) return "Unassigned";
  if (typeof person === "string") return person;
  return person.name || person.email || "Unassigned";
}

export default function IssuesWorkspace({ project }) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("bug");
  const [priority, setPriority] = useState("medium");
  const [severity, setSeverity] = useState("medium");
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [issueDetails, setIssueDetails] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentSaving, setCommentSaving] = useState(false);
  const [projectMembers, setProjectMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [assignmentSaving, setAssignmentSaving] = useState(false);
  const [selectedAssignee, setSelectedAssignee] = useState("");

  const loadIssues = useCallback(async () => {
    if (!project?.id) return;

    setLoading(true);
    setError("");

    try {
      const params = filter === "all" ? {} : { status: filter };
      const result = await api.issues.list(project.id, params);
      setIssues(result.issues || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [project?.id, filter]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  async function handleCreate(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      await api.issues.create(project.id, {
        title,
        description,
        type,
        priority,
        severity,
      });

      setTitle("");
      setDescription("");
      setType("bug");
      setPriority("medium");
      setSeverity("medium");
      setShowForm(false);
      await loadIssues();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(issue, status) {
    setError("");

    try {
      await api.issues.update(project.id, issue.id, { status });
      await loadIssues();
    } catch (err) {
      setError(err.message);
    }
  }
async function openIssue(issue) {
  setSelectedIssue(issue);
  setIssueDetails(null);
  setComments([]);
  setCommentsLoading(true);
  setMembersLoading(true);
  setError("");

  try {
    const [issueResult, commentsResult, membersResult] = await Promise.all([
      api.issues.get(project.id, issue.id),
      api.issues.comments(project.id, issue.id),
      api.projects.members(project.id),
    ]);

    setIssueDetails(issueResult.issue);
    setComments(commentsResult.comments || []);

    setProjectMembers(
      (membersResult.members || []).filter(
        (member) => member.user?.id && member.user.isActive !== false
      )
    );

    const currentAssignee = issueResult.issue.assignee;
    setSelectedAssignee(
      typeof currentAssignee === "string"
        ? currentAssignee
        : currentAssignee?.id || ""
    );
  } catch (err) {
    setError(err.message);
  } finally {
    setCommentsLoading(false);
    setMembersLoading(false);
  }
}
async function handleAssignIssue() {
  if (!selectedIssue || !issueDetails) return;

  setAssignmentSaving(true);
  setError("");

  try {
    await api.issues.assign(
      project.id,
      selectedIssue.id,
      selectedAssignee || null
    );

    const result = await api.issues.get(project.id, selectedIssue.id);

    setIssueDetails(result.issue);
    setIssues((currentIssues) =>
      currentIssues.map((issue) =>
        issue.id === selectedIssue.id ? result.issue : issue
      )
    );
  } catch (err) {
    setError(err.message);
  } finally {
    setAssignmentSaving(false);
  }
}

  async function handleAddComment(event) {
    event.preventDefault();

    if (!commentText.trim() || !selectedIssue) return;

    setCommentSaving(true);
    setError("");

    try {
      await api.issues.addComment(
        project.id,
        selectedIssue.id,
        commentText.trim()
      );

      setCommentText("");

      const result = await api.issues.comments(
        project.id,
        selectedIssue.id
      );

      setComments(result.comments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCommentSaving(false);
    }
  }

  return (
    <section className="issues-workspace">
      <div className="page-heading">
        <div>
          <span className="eyebrow">PROJECT WORKSPACE</span>
          <h1>{project.name}</h1>
          <p className="muted">
            Track bugs, tasks and feature requests.
          </p>
        </div>
        <button
          className="primary-button"
          onClick={() => setShowForm(true)}
        >
          + Create issue
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total issues</span>
          <strong>{issues.length}</strong>
          <span className="stat-caption">Matching current filter</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Open issues</span>
          <strong>
            {issues.filter((issue) => issue.status === "open").length}
          </strong>
          <span className="stat-caption">Awaiting work</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Resolved</span>
          <strong>
            {issues.filter((issue) => issue.status === "resolved").length}
          </strong>
          <span className="stat-caption">Completed issues</span>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <section className="content-section">
        <div className="section-heading">
          <div>
            <h2>Issues</h2>
            <p className="muted">Manage and track project work.</p>
          </div>
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="muted">Loading issues...</p>
        ) : issues.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">+</div>
            <h3>No issues found</h3>
            <p className="muted">
              Create your first issue to start tracking work.
            </p>
          </div>
        ) : (
          <div className="issue-list">
            {issues.map((issue) => (
          <article
            className="issue-card"
            key={issue.id}
            onClick={() => openIssue(issue)}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
            if (event.key === "Enter") openIssue(issue);
           }}
           >    
           <div className="issue-card-main">
                  <span className="eyebrow">
                    {issue.issueKey || issue.issueNumber || "ISSUE"}
                  </span>
                  <h3>{issue.title}</h3>
                  <p className="muted">
                    {issue.description}
                  </p>
                  <div className="issue-meta">
                    <span>{issue.type}</span>
                    <span>{issue.priority} priority</span>
                    <span>{issue.severity} severity</span>
                    <span>Reporter: {displayName(issue.reporter)}</span>
                  </div>
                </div>

                <div className="issue-card-actions">
                  <span className={`status-pill status-${issue.status}`}>
                    {issue.status?.replace("_", " ")}
                  </span>
                  <select
                    onClick={(event) => event.stopPropagation()}
                    aria-label={`Update status for ${issue.title}`}
                    value={issue.status}
                    onChange={(event) =>
                      updateStatus(issue, event.target.value)
                    }
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      {selectedIssue && (
  <div className="modal-backdrop">
    <section className="modal issue-detail-modal">
      <div className="modal-header">
        <div>
          <p className="eyebrow">ISSUE DETAILS</p>
          <h2>{issueDetails?.issueKey || selectedIssue.issueKey}</h2>
        </div>
        <button
          type="button"
          className="close-button"
          onClick={() => {
            setSelectedIssue(null);
            setIssueDetails(null);
            setComments([]);
            setCommentText("");
          }}
        >
          Close
        </button>
      </div>

      {issueDetails ? (
        <>
          <h3>{issueDetails.title}</h3>
          <p className="muted">{issueDetails.description}</p>

          <div className="issue-detail-grid">
            <p><strong>Status:</strong> {issueDetails.status}</p>
            <p><strong>Priority:</strong> {issueDetails.priority}</p>
            <p><strong>Severity:</strong> {issueDetails.severity}</p>
            <p><strong>Type:</strong> {issueDetails.type}</p>
            <p><strong>Reporter:</strong> {displayName(issueDetails.reporter)}</p>
            <p><strong>Assignee:</strong> {displayName(issueDetails.assignee)}</p>
          </div>
          <div className="assignment-control">
  <label htmlFor="issue-assignee">Assign to</label>

  <div className="assignment-row">
    <select
      id="issue-assignee"
      value={selectedAssignee}
      onChange={(event) => setSelectedAssignee(event.target.value)}
      disabled={membersLoading || assignmentSaving}
    >
      <option value="">Unassigned</option>

      {projectMembers.map((member) => (
        <option key={member.user.id} value={member.user.id}>
          {member.user.name || member.user.email} ({member.role})
        </option>
      ))}
    </select>

    <button
      type="button"
      onClick={handleAssignIssue}
      disabled={membersLoading || assignmentSaving}
    >
      {assignmentSaving ? "Saving..." : "Save assignment"}
    </button>
  </div>

  {membersLoading && <p>Loading project members...</p>}
</div>
        </>
      ) : (
        <p className="muted">Loading issue details...</p>
      )}

      <div className="comments-section">
        <h3>Discussion</h3>

        <form className="comment-form" onSubmit={handleAddComment}>
          <textarea
            value={commentText}
            onChange={(event) => setCommentText(event.target.value)}
            placeholder="Write a comment..."
            rows={3}
            maxLength={3000}
          />
          <button
            type="submit"
            disabled={commentSaving || !commentText.trim()}
          >
            {commentSaving ? "Posting..." : "Post comment"}
          </button>
        </form>

        {commentsLoading ? (
          <p className="muted">Loading comments...</p>
        ) : comments.length === 0 ? (
          <p className="muted">No comments yet.</p>
        ) : (
          <div className="comment-list">
            {comments.map((comment) => (
              <article className="comment-card" key={comment.id}>
                <strong>{displayName(comment.author)}</strong>
                <p>{comment.content}</p>
                <small className="muted">
                  {new Date(comment.createdAt).toLocaleString()}
                </small>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  </div>
)}    

      {showForm && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleCreate}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">NEW ISSUE</span>
                <h2>Create an issue</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <label className="form-field">
              Issue title
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                minLength={3}
                maxLength={150}
                placeholder="Describe the issue briefly"
                required
              />
            </label>

            <label className="form-field">
              Description
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={5000}
                rows={4}
                placeholder="Provide steps, details or expected behaviour"
                required
              />
            </label>

            <label className="form-field">
              Issue type
              <select value={type} onChange={(event) => setType(event.target.value)}>
                <option value="bug">Bug</option>
                <option value="feature">Feature request</option>
                <option value="task">Task</option>
              </select>
            </label>

            <label className="form-field">
              Priority
              <select
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
              >
                {PRIORITIES.map((value) => (
                  <option key={value} value={value}>
                    {value.charAt(0).toUpperCase() + value.slice(1)}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              Severity
              <select
                value={severity}
                onChange={(event) => setSeverity(event.target.value)}
              >
                {PRIORITIES.map((value) => (
                  <option key={value} value={value}>
                    {value.charAt(0).toUpperCase() + value.slice(1)}
                  </option>
                ))}
              </select>
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button className="primary-button" disabled={saving}>
                {saving ? "Creating..." : "Create issue"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
