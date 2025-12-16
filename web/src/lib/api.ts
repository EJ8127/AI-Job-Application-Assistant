const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

let csrfToken: string | null = null;
let csrfHeaderName = "x-csrf-token";
let csrfInitializing = false;
let csrfInitAttempts = 0;

async function initializeCSRF() {
  csrfInitAttempts++;
  console.log(`[CSRF Client] Initialization attempt #${csrfInitAttempts}`);
  console.log(`[CSRF Client] Current token:`, csrfToken ? "EXISTS" : "NULL");
  console.log(`[CSRF Client] Already initializing:`, csrfInitializing);

  // Prevent multiple concurrent initializations
  if (csrfInitializing) {
    console.log("[CSRF Client] Already initializing, waiting...");
    // Wait for the current initialization to complete
    while (csrfInitializing) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    console.log("[CSRF Client] Initialization completed by another call");
    return;
  }

  csrfInitializing = true;

  try {
    console.log(`[CSRF Client] Fetching token from: ${API_BASE_URL}/csrf-token`);
    const res = await fetch(`${API_BASE_URL}/csrf-token`, {
      credentials: "include",
    });

    console.log(`[CSRF Client] Response status:`, res.status);

    if (!res.ok) {
      const errorText = await res.text();
      console.error(`[CSRF Client] Failed to get token:`, errorText);
      throw new Error("Failed to initialize CSRF");
    }

    const data = await res.json();
    csrfToken = data.token;
    csrfHeaderName = data.headerName ?? "x-csrf-token";

    console.log(`[CSRF Client] Token received successfully`);
    console.log(`[CSRF Client] Header name:`, csrfHeaderName);
  } finally {
    csrfInitializing = false;
  }
}

/**
 * Get CSRF token and header name for direct fetch calls.
 * Use this for special cases like FormData uploads that can't use apiClient.fetch.
 * Only needed for mutating methods (POST/PUT/PATCH/DELETE), not GET requests.
 */
export async function getCSRFHeaders(): Promise<Record<string, string>> {
  if (!csrfToken) {
    await initializeCSRF();
  }
  return csrfToken ? { [csrfHeaderName]: csrfToken } : {};
}

export const apiClient = {
  async fetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const method = (options.method ?? "GET").toUpperCase();
    const needsCSRF = false && ["POST", "PUT", "PATCH", "DELETE"].includes(method);

    console.log(`[API Client] ${method} ${endpoint}`);
    console.log(`[API Client] Needs CSRF:`, needsCSRF);
    console.log(`[API Client] Has token:`, !!csrfToken);

    if (needsCSRF && !csrfToken) {
      console.log(`[API Client] Initializing CSRF for ${method} ${endpoint}`);
      // await initializeCSRF();
    }

    const headers = {
      "Content-Type": "application/json",
      // ...(needsCSRF && csrfToken ? { [csrfHeaderName]: csrfToken } : {}),
      ...options.headers,
    };

    console.log(`[API Client] Request headers:`, Object.keys(headers));
    if (needsCSRF && csrfToken) {
      console.log(`[API Client] Including CSRF token in header: ${csrfHeaderName}`);
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: "include", // CRITICAL: Sends HTTP-only cookies
      headers,
    });

    console.log(`[API Client] Response status:`, response.status);

    // Handle 401 - Redirect to login
    if (response.status === 401) {
      console.log(`[API Client] Unauthorized - redirecting to login`);
      window.location.href = "/";
      throw new Error("Unauthorized");
    }

    if (!response.ok) {
      console.error(`[API Client] Request failed:`, response.status);
      const error = await response.json();
      console.error(`[API Client] Error details:`, error);
      throw error;
    }

    if (response.status === 204) {
      console.log(`[API Client] No content response`);
      return null as T;
    }

    const result = await response.json();
    console.log(`[API Client] Request successful`);
    return result;
  },
};
