import { useCallback, useEffect, useState } from "react";
import api from "./api";
import "./App.css";
import IssuesWorkspace from "./IssuesWorkspace";

function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result =
        mode === "login"
          ? await api.auth.login({ email, password })
          : await api.auth.register({ name, email, password });

      onLogin(result.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <div className="brand-mark">B</div>
        <span className="brand-name">BugTrack</span>
        <div className="auth-pitch">
          <span className="eyebrow">SOFTWARE QUALITY MANAGEMENT</span>
          <h1>Build better software, one issue at a time.</h1>
          <p>
            Track bugs, coordinate your team, and keep every project moving
            forward.
          </p>
          <div className="auth-points">
          <span><b className="feature-check">&#10003;</b> Project organization</span>
          <span><b className="feature-check">&#10003;</b> Issue lifecycle tracking</span>
          <span><b className="feature-check">&#10003;</b> Team collaboration</span>
          </div>
        </div>
        <span className="auth-footer">BugTrack - Issue Management Platform</span>      </section>

      <section className="auth-panel">
        <form className="auth-form" onSubmit={handleSubmit}>
          <span className="eyebrow">WELCOME TO BUGTRACK</span>
          <h2>{mode === "login" ? "Sign in" : "Create your account"}</h2>
          <p className="muted">
            {mode === "login"
              ? "Enter your details to access your workspace."
              : "Get started by creating your BugTrack account."}
          </p>

          {mode === "register" && (
            <label>
              Full name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                minLength={2}
                maxLength={60}
                required
              />
            </label>
          )}

          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              minLength={8}
              required
            />
          </label>

          {error && <div className="alert error">{error}</div>}

          <button className="primary-button full-button" disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>

          <p className="auth-switch">
            {mode === "login"
              ? "New to BugTrack?"
              : "Already have an account?"}
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </form>
      </section>
    </main>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [view, setView] = useState("dashboard");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectKey, setProjectKey] = useState("");
  const [projectDescription, setProjectDescription] = useState("");

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await api.projects.list("active");
      setProjects(result.projects || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    api.auth
      .me()
      .then((result) => setUser(result.user))
      .catch(() => setUser(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (user) loadProjects();
  }, [user, loadProjects]);

  async function handleLogout() {
    try {
      await api.auth.logout();
    } catch {
      // Clear the local session even if the logout request fails.
    }
    setUser(null);
    setProjects([]);
    setSelectedProject(null);
    setView("dashboard");
  }

  async function handleCreateProject(event) {
    event.preventDefault();
    setError("");

    try {
      const result = await api.projects.create({
        name: projectName,
        key: projectKey.trim() || undefined,
        description: projectDescription,
      });

      setProjects((current) => [result.project, ...current]);
      setSelectedProject(result.project);
      setView("issues");
      setShowProjectForm(false);
      setProjectName("");
      setProjectKey("");
      setProjectDescription("");
    } catch (err) {
      setError(err.message);
    }
  }

  if (checkingAuth) {
    return <div className="loading-screen">Loading BugTrack...</div>;
  }

  if (!user) {
    return <AuthScreen onLogin={setUser} />;
  }

  const firstName = user.name?.split(" ")[0] || "there";

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">B</div>
          <span>BugTrack</span>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          <button
            className={view === "dashboard" ? "nav-item active" : "nav-item"}
            onClick={() => {
              setView("dashboard");
              setSelectedProject(null);
            }}
          >
            <span className="nav-icon">OV</span> Overview
          </button>
          <button
            className={view === "projects" ? "nav-item active" : "nav-item"}
            onClick={() => {
              setView("projects");
              setSelectedProject(null);
            }}
          >
            <span className="nav-icon">PR</span> Projects
          </button>
        </nav>

        <div className="workspace-label project-nav-label">
          YOUR PROJECTS
          <button
            className="small-add"
            title="Create project"
            onClick={() => setShowProjectForm(true)}
          >
            +
          </button>
        </div>

        <nav className="side-nav project-nav">
          {projects.map((project) => (
            <button
              key={project.id}
              className={
                selectedProject?.id === project.id
                  ? "nav-item project-nav-item active"
                  : "nav-item project-nav-item"
              }
              onClick={() => {
                setSelectedProject(project);
                setView("issues");
              }}
            >
              <span className="project-dot">
                {project.key?.slice(0, 1) || "P"}
              </span>
              <span className="nav-project-name">{project.name}</span>
            </button>
          ))}
          {projects.length === 0 && (
            <p className="sidebar-empty">No projects yet</p>
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-card">
            <div className="avatar">{user.name?.charAt(0).toUpperCase()}</div>
            <div className="user-info">
              <strong>{user.name}</strong>
              <span>{user.role || "Member"}</span>
            </div>
            <button
              className="logout-button"
              title="Sign out"
              onClick={handleLogout}
            >
              ?
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>
              {selectedProject && view !== "dashboard" && view !== "projects"
                ? selectedProject.name
                : view === "projects"
                  ? "Projects"
                  : "Overview"}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="topbar-user">{user.email}</span>
            <div className="avatar small-avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="page-content">
          {error && (
            <div className="alert error page-alert">
              {error}
              <button onClick={() => setError("")}>Dismiss</button>
            </div>
          )}

          {view === "dashboard" && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">WORKSPACE OVERVIEW</span>
                  <h1>Good day, {firstName} </h1>
                  <p className="muted">
                    Here's what's happening across your projects.
                  </p>
                </div>
                <button
                  className="primary-button"
                  onClick={() => setShowProjectForm(true)}
                >
                  + New project
                </button>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-label">Active projects</span>
                  <strong>{projects.length}</strong>
                  <span className="stat-caption">In your workspace</span>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Your role</span>
                  <strong className="stat-role">
                    {user.role || "Member"}
                  </strong>
                  <span className="stat-caption">Workspace account</span>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Project access</span>
                  <strong>{projects.length}</strong>
                  <span className="stat-caption">Projects you belong to</span>
                </div>
              </div>

              <section className="content-section">
                <div className="section-heading">
                  <div>
                    <h2>Your projects</h2>
                    <p className="muted">
                      Select a project to manage its issues and team.
                    </p>
                  </div>
                  <button
                    className="secondary-button"
                    onClick={() => setView("projects")}
                  >
                    View all projects ?
                  </button>
                </div>
                {loading ? (
                  <p className="muted">Loading projects...</p>
                ) : projects.length ? (
                  <div className="project-grid">
                    {projects.slice(0, 6).map((project) => (
                      <ProjectCard
                        key={project.id}
                        project={project}
                        onClick={() => {
                          setSelectedProject(project);
                          setView("issues");
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="Your workspace is ready"
                    message="Create your first project to start tracking software issues."
                    action={() => setShowProjectForm(true)}
                  />
                )}
              </section>
            </>
          )}

          {view === "projects" && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">PROJECT MANAGEMENT</span>
                  <h1>Projects</h1>
                  <p className="muted">
                    Organize your work and manage project spaces.
                  </p>
                </div>
                <button
                  className="primary-button"
                  onClick={() => setShowProjectForm(true)}
                >
                  + New project
                </button>
              </div>
              {loading ? (
                <p className="muted">Loading projects...</p>
              ) : projects.length ? (
                <div className="project-grid">
                  {projects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      onClick={() => {
                        setSelectedProject(project);
                        setView("issues");
                      }}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No projects found"
                  message="Create a project to get started."
                  action={() => setShowProjectForm(true)}
                />
              )}
            </>
          )}

       {view === "issues" && (
          selectedProject ? (
           <IssuesWorkspace project={selectedProject} />
          ) : (
           <div className="coming-soon">
            <h1>Select a project</h1>
            <p className="muted">
              Choose a project from the sidebar to manage its issues.
            </p>
         </div>
         )
        )}
        </div>
      </main>

      {showProjectForm && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowProjectForm(false);
            }
          }}
        >
          <form className="modal" onSubmit={handleCreateProject}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">NEW WORKSPACE</span>
                <h2>Create a project</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowProjectForm(false)}
              >
                �
              </button>
            </div>

            <label>
              Project name
              <input
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. Website Redesign"
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <label>
              Project key <span className="optional">(optional)</span>
              <input
                value={projectKey}
                onChange={(e) =>
                  setProjectKey(e.target.value.toUpperCase())
                }
                placeholder="e.g. WEB"
                minLength={2}
                maxLength={10}
              />
            </label>
            <label>
              Description
              <textarea
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                placeholder="What is this project about?"
                maxLength={1000}
                rows={4}
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowProjectForm(false)}
              >
                Cancel
              </button>
              <button className="primary-button">Create project</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project, onClick }) {
  return (
    <button className="project-card" onClick={onClick}>
      <div className="project-card-top">
        <div className="project-card-icon">
          {project.key?.slice(0, 1) || "P"}
        </div>
        <span className="status-pill">
          {project.status || "active"}
        </span>
      </div>
      <h3>{project.name}</h3>
      <p>{project.description || "No description added yet."}</p>
      <div className="project-card-footer">
        <span>{project.key || "PROJECT"}</span>
        <span>{project.myRole || "Member"}</span>
        <span className="card-arrow">&gt;</span>
      </div>
    </button>
  );
}

function EmptyState({ title, message, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">+</div>
      <h3>{title}</h3>
      <p>{message}</p>
      <button className="primary-button" onClick={action}>
        Create project
      </button>
    </div>
  );
}

export default App;
