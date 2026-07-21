const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

console.log("@Shahid", API_URL);
function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("quickdesk_token");
}

export function setToken(token: string) {
  localStorage.setItem("quickdesk_token", token);
}

export function clearToken() {
  localStorage.removeItem("quickdesk_token");
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Request failed: ${res.status}`);
  }

  return res.json();
}
