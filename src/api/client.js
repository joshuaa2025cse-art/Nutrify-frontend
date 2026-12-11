const DEFAULT_RENDER_API_URL = "https://nutrify-1-ugt6.onrender.com";

function resolveApiBase() {
  const configured = import.meta.env?.VITE_API_URL;
  if (configured && configured.trim()) {
    return configured.trim().replace(/\/+$/, "");
  }
  if (typeof window !== "undefined" && window.location.origin === DEFAULT_RENDER_API_URL) {
    return "";
  }
  return DEFAULT_RENDER_API_URL;
}

export const API_BASE = resolveApiBase();

export function getStoredTokens() {
  return {
    token: localStorage.getItem("nutrify_token") || "",
    refreshToken: localStorage.getItem("nutrify_refresh_token") || ""
  };
}

export function storeTokens(token, refreshToken) {
  if (token) localStorage.setItem("nutrify_token", token);
  if (refreshToken) localStorage.setItem("nutrify_refresh_token", refreshToken);
}

export function clearStoredTokens() {
  localStorage.removeItem("nutrify_token");
  localStorage.removeItem("nutrify_refresh_token");
}

async function tryRefresh() {
  const { refreshToken } = getStoredTokens();
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken })
    });
    if (!res.ok) return false;
    const data = await res.json();
    storeTokens(data.token, data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

export async function apiRequest(path, options = {}, allowRetry = true) {
  const { token } = getStoredTokens();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (res.status === 401 && allowRetry && !path.includes("/api/auth/")) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      return apiRequest(path, options, false);
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}
