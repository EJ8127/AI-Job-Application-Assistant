import { apiClient } from "./api";

export interface GmailIntegration {
  id: string;
  email: string;
  isActive: boolean;
  scanningEnabled: boolean;
  scanFrequency: string;
  lastScanAt: string | null;
  createdAt: string;
}

export interface TrackedEmail {
  id: string;
  gmailMessageId: string;
  threadId: string | null;
  subject: string;
  sender: string;
  senderName: string | null;
  snippet: string | null;
  bodyPreview: string | null;
  receivedAt: string;
  emailType: string;
  confidence: number | null;
  suggestedStatus: string | null;
  suggestedAction: string | null;
  companyDetected: string | null;
  isProcessed: boolean;
  isRead: boolean;
  isArchived: boolean;
  jobOpportunityId: string | null;
  linkedManually: boolean;
  jobOpportunity?: {
    id: string;
    title: string;
    company: string;
  } | null;
}

export interface StatusSuggestion {
  currentStatus: string;
  suggestedStatus: string;
  reason: string;
}

// Custom error class for Gmail API errors
export class GmailApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "GmailApiError";
    this.code = code;
    this.status = status;
  }

  isRateLimit(): boolean {
    return this.status === 429 || this.code === "RATE_LIMITED";
  }

  isAuthError(): boolean {
    return this.status === 401 || this.code === "TOKEN_EXPIRED";
  }

  isReconnectNeeded(): boolean {
    return this.code === "TOKEN_EXPIRED" || this.code === "NOT_CONNECTED";
  }
}

// Helper to wrap API calls with better error handling
async function gmailFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  try {
    return await apiClient.fetch<T>(endpoint, options);
  } catch (error: unknown) {
    // Handle structured error responses from our API
    if (error && typeof error === "object" && "code" in error) {
      const apiError = error as { code: string; message: string; status?: number };
      throw new GmailApiError(
        apiError.message || "Gmail API error",
        apiError.code,
        apiError.status || 500
      );
    }
    throw error;
  }
}

// Retry wrapper for transient errors
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 2,
  delayMs: number = 1000
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Don't retry auth errors or permanent failures
      if (error instanceof GmailApiError) {
        if (error.isAuthError() || error.isReconnectNeeded()) {
          throw error;
        }
        // Only retry rate limits
        if (error.isRateLimit() && attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, delayMs * (attempt + 1)));
          continue;
        }
      }

      // Don't retry on last attempt
      if (attempt === maxRetries) {
        throw error;
      }
    }
  }

  throw lastError;
}

export const gmailApi = {
  getStatus: async (): Promise<{ connected: boolean; integration: GmailIntegration | null }> => {
    return gmailFetch("/gmail/status", { method: "GET" });
  },

  connect: (): void => {
    // NEXT_PUBLIC_API_URL already includes /api, so we use it directly
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
    window.location.href = `${apiUrl}/auth/gmail`;
  },

  disconnect: async (): Promise<void> => {
    return gmailFetch("/gmail/disconnect", { method: "DELETE" });
  },

  updateSettings: async (settings: { scanningEnabled?: boolean; scanFrequency?: string }): Promise<void> => {
    return gmailFetch("/gmail/settings", {
      method: "PATCH",
      body: JSON.stringify(settings),
    });
  },

  scanEmails: async (): Promise<{ newEmailsFound: number; totalScanned: number; message: string }> => {
    // Scanning can be rate-limited, use retry logic
    return withRetry(
      () => gmailFetch("/gmail/scan", { method: "POST" }),
      1, // Only retry once for scan
      2000 // Wait 2 seconds before retry
    );
  },

  analyzeEmails: async (): Promise<{ processedCount: number; message: string }> => {
    return withRetry(
      () => gmailFetch("/gmail/analyze", { method: "POST" }),
      1,
      2000
    );
  },

  resetPlatformDetection: async (): Promise<{ message: string; emailsReset: number }> => {
    return gmailFetch("/gmail/reset-detection", { method: "POST" });
  },

  getEmails: async (params?: {
    jobId?: string;
    type?: string;
    unreadOnly?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    emails: TrackedEmail[];
    total: number;
    page: number;
    totalPages: number;
  }> => {
    const queryParams = new URLSearchParams();
    if (params?.jobId) queryParams.set("jobId", params.jobId);
    if (params?.type) queryParams.set("type", params.type);
    if (params?.unreadOnly) queryParams.set("unreadOnly", "true");
    if (params?.page) queryParams.set("page", params.page.toString());
    if (params?.limit) queryParams.set("limit", params.limit.toString());

    const query = queryParams.toString();
    return gmailFetch(`/gmail/emails${query ? `?${query}` : ""}`, { method: "GET" });
  },

  getEmailsForJob: async (jobId: string): Promise<{ emails: TrackedEmail[] }> => {
    return gmailFetch(`/gmail/emails/job/${jobId}`, { method: "GET" });
  },

  linkEmailToJob: async (emailId: string, jobOpportunityId: string | null): Promise<void> => {
    return gmailFetch(`/gmail/emails/${emailId}/link`, {
      method: "PATCH",
      body: JSON.stringify({ jobOpportunityId }),
    });
  },

  markAsRead: async (emailId: string): Promise<void> => {
    return gmailFetch(`/gmail/emails/${emailId}/read`, { method: "PATCH" });
  },

  archiveEmail: async (emailId: string): Promise<void> => {
    return gmailFetch(`/gmail/emails/${emailId}/archive`, { method: "PATCH" });
  },

  getStatusSuggestion: async (emailId: string): Promise<{ suggestion: StatusSuggestion | null }> => {
    return gmailFetch(`/gmail/emails/${emailId}/suggestion`, { method: "GET" });
  },

  extractJobDataWithAI: async (emailId: string): Promise<{
    success: boolean;
    extractedData: {
      title: string | null;
      company: string | null;
      platform: string | null;
      location: string | null;
    } | null;
    error?: string;
  }> => {
    return gmailFetch(`/gmail/emails/${emailId}/ai-extract`, { method: "POST" });
  },
};

export default gmailApi;
