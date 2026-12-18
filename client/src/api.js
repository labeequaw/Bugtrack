const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

const api = {
  auth: {
    register: (body) =>
      request("/auth/register", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    login: (body) =>
      request("/auth/login", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    logout: () =>
      request("/auth/logout", { method: "POST" }),
    me: () => request("/auth/me"),
  },

  projects: {
    list: (status = "active") =>
      request(`/projects?status=${encodeURIComponent(status)}`),
    get: (projectId) =>
      request(`/projects/${projectId}`),
    create: (body) =>
      request("/projects", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    update: (projectId, body) =>
      request(`/projects/${projectId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    archive: (projectId) =>
      request(`/projects/${projectId}/archive`, { method: "PATCH" }),
    activities: (projectId) =>
      request(`/projects/${projectId}/activities`),
    members: (projectId) =>
      request(`/projects/${projectId}/members`),
    addMember: (projectId, body) =>
      request(`/projects/${projectId}/members`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updateMember: (projectId, memberId, body) =>
      request(`/projects/${projectId}/members/${memberId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    removeMember: (projectId, memberId) =>
      request(`/projects/${projectId}/members/${memberId}`, {
        method: "DELETE",
      }),
  },

  issues: {
    list: (projectId, params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(
        `/projects/${projectId}/issues${query ? `?${query}` : ""}`
      );
    },
    get: (projectId, issueId) =>
      request(`/projects/${projectId}/issues/${issueId}`),
    create: (projectId, body) =>
      request(`/projects/${projectId}/issues`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    update: (projectId, issueId, body) =>
      request(`/projects/${projectId}/issues/${issueId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    assign: (projectId, issueId, assignee) =>
      request(`/projects/${projectId}/issues/${issueId}/assign`, {
        method: "PATCH",
        body: JSON.stringify({ assignee }),
      }),
    comments: (projectId, issueId, params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(
        `/projects/${projectId}/issues/${issueId}/comments${query ? `?${query}` : ""}`
      );
    },
    addComment: (projectId, issueId, content) =>
      request(`/projects/${projectId}/issues/${issueId}/comments`, {
        method: "POST",
        body: JSON.stringify({ content }),
      }),
    updateComment: (projectId, issueId, commentId, content) =>
      request(
        `/projects/${projectId}/issues/${issueId}/comments/${commentId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ content }),
        }
      ),
    deleteComment: (projectId, issueId, commentId) =>
      request(
        `/projects/${projectId}/issues/${issueId}/comments/${commentId}`,
        { method: "DELETE" }
      ),
  },
};

export default api;
