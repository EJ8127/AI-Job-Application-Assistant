const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export const apiClient = {
  async fetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    // Don't set Content-Type for FormData - browser will set it with boundary
    const headers: HeadersInit =
      options.body instanceof FormData
        ? { ...options.headers }
        : {
            "Content-Type": "application/json",
            ...options.headers,
          };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: "include", // CRITICAL: Sends HTTP-only cookies
      headers,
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
