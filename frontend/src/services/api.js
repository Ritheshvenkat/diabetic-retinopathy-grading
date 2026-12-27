const API_BASE = "/api";
const TOKEN_KEY = "dr_auth_token";
const USER_KEY = "dr_auth_user";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setAuthSession(token, user, rememberMe = false) {
  clearAuthSession();
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, token);
  storage.setItem(USER_KEY, JSON.stringify(user));
}

export function updateStoredUser(user) {
  if (localStorage.getItem(TOKEN_KEY)) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  if (sessionStorage.getItem(TOKEN_KEY)) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

function authHeaders(extra = {}) {
  const token = getStoredToken();
  const headers = { ...extra };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/health`);
  return handleResponse(res);
}

export async function fetchBenchmarks() {
  const res = await fetch(`${API_BASE}/benchmarks`);
  return handleResponse(res);
}

export async function fetchSamples() {
  const res = await fetch(`${API_BASE}/samples`);
  return handleResponse(res);
}

export async function registerUser({ full_name, email, password, confirm_password }) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ full_name, email, password, confirm_password }),
  });
  return handleResponse(res);
}

export async function loginUser({ email, password, remember_me }) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, remember_me }),
  });
  return handleResponse(res);
}

export async function logoutUser() {
  const res = await fetch(`${API_BASE}/auth/logout`, {
    method: "POST",
    headers: authHeaders(),
  });
  clearAuthSession();
  return handleResponse(res);
}

export async function fetchCurrentUser() {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: authHeaders(),
  });
  return handleResponse(res);
}

export async function updateUserProfile(full_name) {
  const res = await fetch(`${API_BASE}/auth/profile`, {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ full_name }),
  });
  return handleResponse(res);
}

export async function changeUserPassword({ current_password, new_password, confirm_password }) {
  const res = await fetch(`${API_BASE}/auth/password`, {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ current_password, new_password, confirm_password }),
  });
  return handleResponse(res);
}

export async function predictImage(file, modelVariant = "weighted", compareBoth = true) {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("model_variant", modelVariant);
  formData.append("compare_both", String(compareBoth));

  const res = await fetch(`${API_BASE}/predict`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });
  return handleResponse(res);
}

export async function predictSample(sampleId, modelVariant = "weighted", compareBoth = true) {
  const res = await fetch(`${API_BASE}/predict-sample`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      sample_id: sampleId,
      model_variant: modelVariant,
      compare_both: compareBoth,
    }),
  });
  return handleResponse(res);
}

export async function fetchHistory() {
  const res = await fetch(`${API_BASE}/history`, {
    headers: authHeaders(),
  });
  return handleResponse(res);
}

export async function fetchHistoryDetail(id) {
  const res = await fetch(`${API_BASE}/history/${id}`, {
    headers: authHeaders(),
  });
  return handleResponse(res);
}

export async function deleteHistoryItem(id) {
  const res = await fetch(`${API_BASE}/history/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  return handleResponse(res);
}
