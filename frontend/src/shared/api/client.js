const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";

function buildHeaders(token, customHeaders = {}) {
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...customHeaders,
  };
}

function toErrorMessage(payload, fallback) {
  if (!payload) {
    return fallback;
  }
  if (typeof payload.detail === "string") {
    return payload.detail;
  }
  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    return payload.detail[0]?.msg ?? fallback;
  }
  if (payload.error?.message) {
    return payload.error.message;
  }
  return fallback;
}

async function request(path, { method = "GET", token, body, headers } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: buildHeaders(token, headers),
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    throw new Error(toErrorMessage(payload, `Request failed with status ${response.status}`));
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export const apiClient = {
  demoLogin(email) {
    return request("/auth/demo-login", {
      method: "POST",
      body: { email },
    });
  },
  getCurrentUser(token) {
    return request("/auth/me", { token });
  },
  getTasks(token, filters = {}) {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        query.set(key, value);
      }
    });
    const suffix = query.toString() ? `?${query}` : "";
    return request(`/tasks${suffix}`, { token });
  },
  getTask(token, taskId) {
    return request(`/tasks/${taskId}`, { token });
  },
  createTask(token, payload) {
    return request("/tasks", { method: "POST", token, body: payload });
  },
  updateTask(token, taskId, payload) {
    return request(`/tasks/${taskId}`, { method: "PATCH", token, body: payload });
  },
  submitTaskForModeration(token, taskId) {
    return request(`/tasks/${taskId}/submit-for-moderation`, { method: "POST", token });
  },
  cancelTask(token, taskId, reason) {
    return request(`/tasks/${taskId}/cancel`, {
      method: "POST",
      token,
      body: { reason },
    });
  },
  createApplication(token, taskId, coverLetter) {
    return request(`/tasks/${taskId}/applications`, {
      method: "POST",
      token,
      body: { cover_letter: coverLetter },
    });
  },
  listApplications(token, taskId) {
    return request(`/tasks/${taskId}/applications`, { token });
  },
  rejectApplication(token, applicationId) {
    return request(`/tasks/applications/${applicationId}/reject`, {
      method: "POST",
      token,
    });
  },
  selectApplication(token, applicationId) {
    return request(`/tasks/applications/${applicationId}/select`, {
      method: "POST",
      token,
    });
  },
  withdrawApplication(token, applicationId) {
    return request(`/tasks/applications/${applicationId}`, {
      method: "DELETE",
      token,
    });
  },
  listMessages(token, taskId) {
    return request(`/tasks/${taskId}/messages`, { token });
  },
  createMessage(token, taskId, body) {
    return request(`/tasks/${taskId}/messages`, {
      method: "POST",
      token,
      body: { body },
    });
  },
  createSubmission(token, taskId, payload) {
    return request(`/tasks/${taskId}/submissions`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  requestRevision(token, submissionId, payload) {
    return request(`/tasks/submissions/${submissionId}/request-revision`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  acceptSubmission(token, submissionId, payload) {
    return request(`/tasks/submissions/${submissionId}/accept`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  getTaskStudentRecommendations(token, taskId) {
    return request(`/tasks/${taskId}/recommendations/students`, { token });
  },
  getMyProfile(token) {
    return request("/profiles/me", { token });
  },
  updateMyProfile(token, payload) {
    return request("/profiles/me", { method: "PATCH", token, body: payload });
  },
  getMyPoints(token) {
    return request("/profiles/me/points", { token });
  },
  getLeaderboard(token) {
    return request("/leaderboard", { token });
  },
  getStudentProfile(token, studentId) {
    return request(`/students/${studentId}`, { token });
  },
  getTaskRecommendations(token) {
    return request("/recommendations/tasks", { token });
  },
  createModerationCase(token, payload) {
    return request("/moderation-cases", { method: "POST", token, body: payload });
  },
  getAdminOverview(token) {
    return request("/admin/overview", { token });
  },
  getModerationQueue(token) {
    return request("/admin/tasks/moderation-queue", { token });
  },
  approveTask(token, taskId) {
    return request(`/admin/tasks/${taskId}/approve`, { method: "POST", token });
  },
  rejectTask(token, taskId, reason) {
    return request(`/admin/tasks/${taskId}/reject`, {
      method: "POST",
      token,
      body: { reason },
    });
  },
  getAdminUsers(token) {
    return request("/admin/users", { token });
  },
  updateUserRole(token, userId, role) {
    return request(`/admin/users/${userId}/role`, {
      method: "PATCH",
      token,
      body: { role },
    });
  },
  getModerationCases(token) {
    return request("/admin/moderation-cases", { token });
  },
  updateModerationCase(token, caseId, payload) {
    return request(`/admin/moderation-cases/${caseId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  getAuditLog(token) {
    return request("/admin/audit-log", { token });
  },
};
