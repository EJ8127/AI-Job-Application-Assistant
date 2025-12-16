import { Request, Response } from "express";
import { prisma } from "../db";
import { Prisma } from "@prisma/client";
import { sendErrorResponse } from "../utils/errorResponse";
import { AuthRequest } from "../middleware/auth.middleware";

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const API_URL = process.env.API_URL || "http://localhost:5000";
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

interface GoogleUserInfo {
  email: string;
  name?: string;
  picture?: string;
}

export const gmailAuth = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!GOOGLE_CLIENT_ID) {
      sendErrorResponse(res, 500, "CONFIG_ERROR", "Google Client ID not configured");
      return;
    }

    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const state = Math.random().toString(36).substring(2, 15);
    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("gmail_oauth_state", state, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 10 * 60 * 1000,
    });

    res.cookie("gmail_oauth_user", userId, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 10 * 60 * 1000,
    });

    const redirectUri = `${API_URL}/api/auth/gmail/callback`;
    const scope = encodeURIComponent("https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/userinfo.email");
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}&access_type=offline&prompt=consent&state=${state}`;

    res.redirect(authUrl);
  } catch (error) {
    console.error("[Gmail Auth Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to initiate Gmail authentication");
  }
};

export const gmailCallback = async (req: Request, res: Response): Promise<void> => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      res.redirect(`${CLIENT_URL}/dashboard/emails?error=gmail_auth_failed`);
      return;
    }

    if (!code || !state) {
      res.redirect(`${CLIENT_URL}/dashboard/emails?error=missing_parameters`);
      return;
    }

    const storedState = req.cookies.gmail_oauth_state;
    const userId = req.cookies.gmail_oauth_user;

    if (storedState !== state) {
      res.clearCookie("gmail_oauth_state");
      res.clearCookie("gmail_oauth_user");
      res.redirect(`${CLIENT_URL}/dashboard/emails?error=invalid_state`);
      return;
    }

    res.clearCookie("gmail_oauth_state");
    res.clearCookie("gmail_oauth_user");

    if (!userId) {
      res.redirect(`${CLIENT_URL}/dashboard/emails?error=user_not_found`);
      return;
    }

    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      res.redirect(`${CLIENT_URL}/dashboard/emails?error=server_config_error`);
      return;
    }

    const redirectUri = `${API_URL}/api/auth/gmail/callback`;

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: code as string,
        redirect_uri: redirectUri,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("[Gmail Token Error]", errorText);
      res.redirect(`${CLIENT_URL}/dashboard/emails?error=token_exchange_failed`);
      return;
    }

    const tokenData = (await tokenResponse.json()) as GoogleTokenResponse;

    const userInfoResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userInfoResponse.ok) {
      res.redirect(`${CLIENT_URL}/dashboard/emails?error=user_info_failed`);
      return;
    }

    const userInfo = (await userInfoResponse.json()) as GoogleUserInfo;

    const tokenExpiry = new Date(Date.now() + tokenData.expires_in * 1000);

    await prisma.gmailIntegration.upsert({
      where: { userId },
      create: {
        userId,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token || "",
        tokenExpiry,
        email: userInfo.email,
        isActive: true,
        scanningEnabled: true,
        scanFrequency: "daily",
      },
      update: {
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token || undefined,
        tokenExpiry,
        email: userInfo.email,
        isActive: true,
      },
    });

    res.redirect(`${CLIENT_URL}/dashboard/emails?success=gmail_connected`);
  } catch (error) {
    console.error("[Gmail Callback Error]", error);
    res.redirect(`${CLIENT_URL}/dashboard/emails?error=internal_error`);
  }
};

export const getGmailStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const integration = await prisma.gmailIntegration.findUnique({
      where: { userId },
      select: {
        id: true,
        email: true,
        isActive: true,
        scanningEnabled: true,
        scanFrequency: true,
        lastScanAt: true,
        createdAt: true,
      },
    });

    res.json({
      connected: !!integration && integration.isActive,
      integration,
    });
  } catch (error) {
    console.error("[Gmail Status Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to get Gmail status");
  }
};

export const disconnectGmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    await prisma.gmailIntegration.delete({
      where: { userId },
    });

    res.json({ message: "Gmail disconnected successfully" });
  } catch (error) {
    console.error("[Gmail Disconnect Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to disconnect Gmail");
  }
};

export const updateGmailSettings = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { scanningEnabled, scanFrequency } = req.body;

    const integration = await prisma.gmailIntegration.update({
      where: { userId },
      data: {
        scanningEnabled: scanningEnabled !== undefined ? scanningEnabled : undefined,
        scanFrequency: scanFrequency || undefined,
      },
    });

    res.json({
      message: "Settings updated successfully",
      integration: {
        scanningEnabled: integration.scanningEnabled,
        scanFrequency: integration.scanFrequency,
      },
    });
  } catch (error) {
    console.error("[Gmail Settings Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to update Gmail settings");
  }
};

async function refreshAccessToken(integration: { id: string; refreshToken: string }): Promise<string | null> {
  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: integration.refreshToken,
        client_id: GOOGLE_CLIENT_ID!,
        client_secret: GOOGLE_CLIENT_SECRET!,
      }),
    });

    if (!response.ok) return null;

    const data = (await response.json()) as GoogleTokenResponse;
    const tokenExpiry = new Date(Date.now() + data.expires_in * 1000);

    await prisma.gmailIntegration.update({
      where: { id: integration.id },
      data: {
        accessToken: data.access_token,
        tokenExpiry,
      },
    });

    return data.access_token;
  } catch (error) {
    console.error("[Token Refresh Error]", error);
    return null;
  }
}

export const scanEmails = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const integration = await prisma.gmailIntegration.findUnique({
      where: { userId },
    });

    if (!integration || !integration.isActive) {
      sendErrorResponse(res, 400, "NOT_CONNECTED", "Gmail not connected");
      return;
    }

    let accessToken = integration.accessToken;
    if (new Date() >= integration.tokenExpiry) {
      const newToken = await refreshAccessToken(integration);
      if (!newToken) {
        sendErrorResponse(res, 401, "TOKEN_EXPIRED", "Failed to refresh token. Please reconnect Gmail.");
        return;
      }
      accessToken = newToken;
    }

    const jobKeywords = [
      "interview", "application", "job offer", "position", "candidate",
      "hiring", "recruiter", "opportunity", "resume", "applied",
      "scheduling", "phone screen", "technical interview", "onsite",
      "offer letter", "compensation", "background check"
    ];

    const query = jobKeywords.map(k => `"${k}"`).join(" OR ");
    const after = Math.floor((Date.now() - 30 * 24 * 60 * 60 * 1000) / 1000);

    const messagesResponse = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(query)} after:${after}&maxResults=50`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!messagesResponse.ok) {
      const errorText = await messagesResponse.text();
      console.error("[Gmail API Error]", messagesResponse.status, errorText);

      if (messagesResponse.status === 401) {
        const newToken = await refreshAccessToken(integration);
        if (!newToken) {
          // Mark integration as inactive so user knows to reconnect
          await prisma.gmailIntegration.update({
            where: { id: integration.id },
            data: { isActive: false },
          });
          sendErrorResponse(res, 401, "TOKEN_EXPIRED", "Session expired. Please reconnect Gmail.");
          return;
        }
        sendErrorResponse(res, 500, "GMAIL_API_ERROR", "Token refreshed. Please try again.");
        return;
      }

      if (messagesResponse.status === 403) {
        sendErrorResponse(res, 403, "GMAIL_API_ERROR", "Gmail API access denied. Make sure the Gmail API is enabled in Google Cloud Console.");
        return;
      }

      if (messagesResponse.status === 429) {
        sendErrorResponse(res, 429, "RATE_LIMITED", "Gmail API rate limit exceeded. Please wait a few minutes before scanning again.");
        return;
      }

      sendErrorResponse(res, 500, "GMAIL_API_ERROR", `Failed to fetch emails: ${errorText}`);
      return;
    }

    const messagesData = await messagesResponse.json() as { messages?: { id: string; threadId: string }[] };
    const messages = messagesData.messages || [];

    const existingEmails = await prisma.trackedEmail.findMany({
      where: { gmailIntegrationId: integration.id },
      select: { gmailMessageId: true },
    });
    const existingIds = new Set(existingEmails.map(e => e.gmailMessageId));

    const newEmails: any[] = [];
    let rateLimitHits = 0;
    for (const msg of messages) {
      if (existingIds.has(msg.id)) continue;

      const detailResponse = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=full`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      if (!detailResponse.ok) {
        // Handle rate limits gracefully
        if (detailResponse.status === 429) {
          rateLimitHits++;
          if (rateLimitHits >= 3) {
            console.log("[Gmail Scan] Rate limit hit, stopping early");
            break;
          }
          // Wait before continuing
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        continue;
      }

      // Small delay between requests to avoid rate limits
      await new Promise(resolve => setTimeout(resolve, 100));

      const detail = await detailResponse.json() as {
        id: string;
        threadId: string;
        snippet: string;
        internalDate: string;
        payload: {
          headers: { name: string; value: string }[];
          body?: { data?: string };
          parts?: Array<{
            mimeType: string;
            body?: { data?: string };
            parts?: Array<{ mimeType: string; body?: { data?: string } }>;
          }>;
        };
      };

      const headers = detail.payload.headers;
      const subject = headers.find(h => h.name === "Subject")?.value || "(No Subject)";
      const from = headers.find(h => h.name === "From")?.value || "";
      const dateHeader = headers.find(h => h.name === "Date")?.value;

      const senderMatch = from.match(/^(.+?)\s*<(.+)>$/);
      const senderName = senderMatch ? senderMatch[1].replace(/"/g, "").trim() : null;
      const senderEmail = senderMatch ? senderMatch[2] : from;

      const receivedAt = dateHeader ? new Date(dateHeader) : new Date(parseInt(detail.internalDate));

      // Extract email body from payload
      let bodyContent = "";
      const extractBody = (payload: typeof detail.payload): string => {
        // Direct body data
        if (payload.body?.data) {
          return Buffer.from(payload.body.data, "base64").toString("utf-8");
        }
        // Multipart message - look for text/plain or text/html
        if (payload.parts) {
          for (const part of payload.parts) {
            if (part.mimeType === "text/plain" && part.body?.data) {
              return Buffer.from(part.body.data, "base64").toString("utf-8");
            }
            // Check nested parts (for multipart/alternative)
            if (part.parts) {
              for (const nestedPart of part.parts) {
                if (nestedPart.mimeType === "text/plain" && nestedPart.body?.data) {
                  return Buffer.from(nestedPart.body.data, "base64").toString("utf-8");
                }
              }
            }
          }
          // If no text/plain, try text/html
          for (const part of payload.parts) {
            if (part.mimeType === "text/html" && part.body?.data) {
              const html = Buffer.from(part.body.data, "base64").toString("utf-8");
              // Strip HTML tags for a text preview
              return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
            }
          }
        }
        return "";
      };

      bodyContent = extractBody(detail.payload);
      // Truncate body for storage (keep more than snippet)
      const bodyPreview = bodyContent.substring(0, 5000);

      newEmails.push({
        gmailIntegrationId: integration.id,
        gmailMessageId: detail.id,
        threadId: detail.threadId,
        subject: subject.substring(0, 500),
        sender: senderEmail.substring(0, 255),
        senderName: senderName?.substring(0, 255),
        snippet: detail.snippet?.substring(0, 1000),
        bodyPreview: bodyPreview || null,
        receivedAt,
        emailType: "unknown",
        isProcessed: false,
      });

      if (newEmails.length >= 20) break;
    }

    if (newEmails.length > 0) {
      await prisma.trackedEmail.createMany({ data: newEmails, skipDuplicates: true });
    }

    await prisma.gmailIntegration.update({
      where: { id: integration.id },
      data: { lastScanAt: new Date() },
    });

    res.json({
      message: "Email scan completed",
      newEmailsFound: newEmails.length,
      totalScanned: messages.length,
    });
  } catch (error) {
    console.error("[Email Scan Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to scan emails");
  }
};

export const getTrackedEmails = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { jobId, type, unreadOnly, page = "1", limit = "20" } = req.query;

    const integration = await prisma.gmailIntegration.findUnique({
      where: { userId },
    });

    if (!integration) {
      res.json({ emails: [], total: 0 });
      return;
    }

    const where: any = {
      gmailIntegrationId: integration.id,
      isArchived: false,
    };

    if (jobId) where.jobOpportunityId = jobId as string;
    if (type && type !== "all") where.emailType = type as string;
    if (unreadOnly === "true") where.isRead = false;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);

    const [emails, total] = await Promise.all([
      prisma.trackedEmail.findMany({
        where,
        include: {
          jobOpportunity: {
            select: { id: true, title: true, company: true },
          },
        },
        orderBy: { receivedAt: "desc" },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.trackedEmail.count({ where }),
    ]);

    res.json({
      emails,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    console.error("[Get Emails Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to get emails");
  }
};

export const getEmailsForJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { jobId } = req.params;

    const integration = await prisma.gmailIntegration.findUnique({
      where: { userId },
    });

    if (!integration) {
      res.json({ emails: [] });
      return;
    }

    const emails = await prisma.trackedEmail.findMany({
      where: {
        gmailIntegrationId: integration.id,
        jobOpportunityId: jobId,
        isArchived: false,
      },
      orderBy: { receivedAt: "desc" },
    });

    res.json({ emails });
  } catch (error) {
    console.error("[Get Job Emails Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to get job emails");
  }
};

export const linkEmailToJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { emailId } = req.params;
    const { jobOpportunityId } = req.body;

    const integration = await prisma.gmailIntegration.findUnique({
      where: { userId },
    });

    if (!integration) {
      sendErrorResponse(res, 400, "NOT_CONNECTED", "Gmail not connected");
      return;
    }

    const email = await prisma.trackedEmail.findFirst({
      where: {
        id: emailId,
        gmailIntegrationId: integration.id,
      },
    });

    if (!email) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Email not found");
      return;
    }

    if (jobOpportunityId) {
      const job = await prisma.jobOpportunity.findFirst({
        where: { id: jobOpportunityId, userId },
      });

      if (!job) {
        sendErrorResponse(res, 404, "NOT_FOUND", "Job not found");
        return;
      }
    }

    const updated = await prisma.trackedEmail.update({
      where: { id: emailId },
      data: {
        jobOpportunityId: jobOpportunityId || null,
        linkedManually: !!jobOpportunityId,
      },
    });

    res.json({ message: "Email linked successfully", email: updated });
  } catch (error) {
    console.error("[Link Email Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to link email");
  }
};

export const markEmailRead = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { emailId } = req.params;

    const integration = await prisma.gmailIntegration.findUnique({
      where: { userId },
    });

    if (!integration) {
      sendErrorResponse(res, 400, "NOT_CONNECTED", "Gmail not connected");
      return;
    }

    await prisma.trackedEmail.updateMany({
      where: {
        id: emailId,
        gmailIntegrationId: integration.id,
      },
      data: { isRead: true },
    });

    res.json({ message: "Email marked as read" });
  } catch (error) {
    console.error("[Mark Read Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to mark email as read");
  }
};

export const archiveEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { emailId } = req.params;

    const integration = await prisma.gmailIntegration.findUnique({
      where: { userId },
    });

    if (!integration) {
      sendErrorResponse(res, 400, "NOT_CONNECTED", "Gmail not connected");
      return;
    }

    await prisma.trackedEmail.updateMany({
      where: {
        id: emailId,
        gmailIntegrationId: integration.id,
      },
      data: { isArchived: true },
    });

    res.json({ message: "Email archived" });
  } catch (error) {
    console.error("[Archive Email Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to archive email");
  }
};

/**
 * Reset platform detection for all emails to force re-scan
 * This is useful when detection patterns have been updated
 */
export const resetPlatformDetection = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as AuthRequest).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const integration = await prisma.gmailIntegration.findUnique({
      where: { userId },
    });

    if (!integration) {
      sendErrorResponse(res, 400, "NOT_CONNECTED", "Gmail not connected");
      return;
    }

    // Reset platform_detected to null for all emails so they get re-scanned
    const result = await prisma.trackedEmail.updateMany({
      where: {
        gmailIntegrationId: integration.id,
      },
      data: {
        platform_detected: null,
        application_detected: false,
        extracted_job_data: Prisma.JsonNull,
      },
    });

    res.json({
      message: "Platform detection reset",
      emailsReset: result.count,
    });
  } catch (error) {
    console.error("[Reset Platform Detection Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to reset platform detection");
  }
};
