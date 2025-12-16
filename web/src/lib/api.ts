const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

let csrfToken: string | null = null;
let csrfHeaderName = "x-csrf-token";

async function initializeCSRF() {
  const res = await fetch(`${API_BASE_URL}/csrf-token`, {
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("Failed to initialize CSRF");
  }

  const data = await res.json();
  csrfToken = data.token;
  csrfHeaderName = data.headerName ?? "x-csrf-token";
}

export const apiClient = {
  async fetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const method = (options.method ?? "GET").toUpperCase();
    const needsCSRF = ["POST", "PUT", "PATCH", "DELETE"].includes(method);

    if (needsCSRF && !csrfToken) {
      await initializeCSRF();
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: "include", // CRITICAL: Sends HTTP-only cookies
      headers: {
        "Content-Type": "application/json",
        ...(needsCSRF && csrfToken ? { [csrfHeaderName]: csrfToken } : {}),
        ...options.headers,
      },
    });

    // Handle 401 - Redirect to login
    if (response.status === 401) {
      window.location.href = "/";
      throw new Error("Unauthorized");
    }

    if (!response.ok) {
      const error = await response.json();
      throw error;
    }

    if (response.status === 204) return null as T;

    return response.json();
  },
};
