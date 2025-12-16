import { Request, Response } from "express";
import { getAuth } from "../config/firebase";
import { prisma } from "../db";
import { sendErrorResponse } from "../utils/errorResponse";
import { GitHubTokenResponse, GitHubUserResponse } from "../types/github.types";
import { AuthRequest } from "../middleware/auth.middleware";

/**
 * Initiates GitHub OAuth flow
 * GET /api/auth/github
 */
export const githubAuth = async (req: Request, res: Response): Promise<void> => {
  try {
    console.log("[GitHub Auth] Initiating GitHub OAuth flow");

    const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
    const API_URL = process.env.API_URL;
    const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";
    const isProduction = process.env.NODE_ENV === "production";

    console.log("[GitHub Auth] Environment:", {
      hasClientId: !!GITHUB_CLIENT_ID,
      apiUrl: API_URL,
      clientUrl: CLIENT_URL,
      isProduction,
    });

    if (!GITHUB_CLIENT_ID) {
      console.error("[GitHub Auth] Missing GITHUB_CLIENT_ID");
      sendErrorResponse(res, 500, "CONFIG_ERROR", "GitHub Client ID not configured");
      return;
    }

    if (!API_URL) {
      console.error("[GitHub Auth] Missing API_URL");
      sendErrorResponse(res, 500, "CONFIG_ERROR", "API_URL not configured. Please set API_URL in your .env file");
      return;
    }

    // Get authenticated user ID - try session first, then token from query param
    let userId = (req as any).userId;
    console.log("[GitHub Auth] Session userId:", userId);
    console.log("[GitHub Auth] Token in query:", req.query.token ? "present" : "missing");

    // If no session, try to verify Firebase token from query param
    if (!userId && req.query.token) {
      try {
        console.log("[GitHub Auth] Verifying Firebase token...");
        const decodedToken = await getAuth().verifyIdToken(req.query.token as string);
        userId = decodedToken.uid;
        console.log("[GitHub Auth] Token verified, userId:", userId);
      } catch (tokenError) {
        console.error("[GitHub Auth] Invalid token:", tokenError);
      }
    }

    if (!userId) {
      console.error("[GitHub Auth] No userId found from session or token");
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }
    console.log("[GitHub Auth] Proceeding with userId:", userId);

    const state = Math.random().toString(36).substring(2, 15);
    console.log("[GitHub Auth] Generated OAuth state:", state);

    // Store state and user ID in cookies for callback verification
    // IMPORTANT: Using "lax" instead of "strict" to allow cookies to be sent during
    // the OAuth redirect from GitHub back to our callback URL
    const cookieOptions = {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax" as const, // Must be "lax" for OAuth redirects to work
      maxAge: 10 * 60 * 1000, // 10 minutes
    };

    console.log("[GitHub Auth] Setting OAuth cookies with options:", {
      httpOnly: cookieOptions.httpOnly,
      secure: cookieOptions.secure,
      sameSite: cookieOptions.sameSite,
      maxAge: cookieOptions.maxAge,
    });

    res.cookie("github_oauth_state", state, cookieOptions);
    res.cookie("github_oauth_user", userId, cookieOptions);

    const redirectUri = `${API_URL}/api/auth/github/callback`;
    const scope = "read:user user:email"; // Only read access to public data
    const authUrl = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}&scope=${scope}`;

    console.log("[GitHub Auth] Redirect URI:", redirectUri);
    console.log("[GitHub Auth] OAuth scope:", scope);
    console.log("[GitHub Auth] Redirecting user to GitHub authorization");

    res.redirect(authUrl);
  } catch (error) {
    console.error("[GitHub Auth Error] Unexpected error:", error);
    console.error("[GitHub Auth Error] Stack trace:", error instanceof Error ? error.stack : "N/A");
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to initiate GitHub authentication");
  }
};

/**
 * Handles GitHub OAuth callback
 * GET /api/auth/github/callback
 */
export const githubCallback = async (req: Request, res: Response): Promise<void> => {
  try {
    const { code, state, error } = req.query;
    const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";
    const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
    const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;

    console.log("[GitHub Callback] Received callback");
    console.log("[GitHub Callback] Code present:", !!code);
    console.log("[GitHub Callback] State present:", !!state);
    console.log("[GitHub Callback] Error:", error || "none");
    console.log("[GitHub Callback] Cookies:", Object.keys(req.cookies || {}));

    if (error) {
      console.error("[GitHub Callback] OAuth error:", error);
      res.redirect(`${CLIENT_URL}/profile/edit?error=github_auth_failed`);
      return;
    }

    if (!code || !state) {
      console.error("[GitHub Callback] Missing code or state");
      res.redirect(`${CLIENT_URL}/profile/edit?error=missing_parameters`);
      return;
    }

    // Verify state parameter
    const storedState = req.cookies.github_oauth_state;
    const storedUserId = req.cookies.github_oauth_user;
    console.log("[GitHub Callback] Stored state:", storedState ? "present" : "missing");
    console.log("[GitHub Callback] Stored userId:", storedUserId ? "present" : "missing");

    if (storedState !== state) {
      console.error("[GitHub Callback] State mismatch - stored:", storedState, "received:", state);
      res.clearCookie("github_oauth_state");
      res.redirect(`${CLIENT_URL}/profile/edit?error=invalid_state`);
      return;
    }
    res.clearCookie("github_oauth_state");

    if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
      res.redirect(`${CLIENT_URL}/profile/edit?error=server_config_error`);
      return;
    }

    // Exchange code for access token
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code: code as string,
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("[GitHub Token Error]", errorText);
      res.redirect(`${CLIENT_URL}/profile/edit?error=token_exchange_failed`);
      return;
    }

    const tokenData = await tokenResponse.json() as GitHubTokenResponse;
    const accessToken = tokenData.access_token;

    if (!accessToken) {
      res.redirect(`${CLIENT_URL}/profile/edit?error=no_access_token`);
      return;
    }

    // Fetch user info from GitHub
    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github.v3+json",
      },
    });

    if (!userResponse.ok) {
      const errorText = await userResponse.text();
      console.error("[GitHub User Info Error]", errorText);
      res.redirect(`${CLIENT_URL}/profile/edit?error=user_info_failed`);
      return;
    }

    const userData = await userResponse.json() as GitHubUserResponse;
    const { login, html_url } = userData;

    // Get the user ID from the cookie set during OAuth initiation
    const userId = req.cookies.github_oauth_user;
    if (!userId) {
      res.redirect(`${CLIENT_URL}/signin?error=not_authenticated`);
      return;
    }

    // Clear the user ID cookie
    res.clearCookie("github_oauth_user");

    // Update user profile with GitHub connection
    try {
      await prisma.userProfile.update({
        where: { userId },
        data: {
          githubUrl: html_url,
          githubUsername: login,
          githubAccessToken: accessToken, // TODO: Encrypt this in production
          githubConnectedAt: new Date(),
        },
      });

      res.redirect(`${CLIENT_URL}/profile/edit?github_connected=true`);
    } catch (dbError) {
      console.error("[GitHub Profile Update Error]", dbError);
      res.redirect(`${CLIENT_URL}/profile/edit?error=profile_update_failed`);
    }
  } catch (error) {
    console.error("[GitHub Callback Error]", error);
    res.redirect(`${process.env.CLIENT_URL || "http://localhost:3000"}/profile/edit?error=callback_error`);
  }
};

/**
 * Disconnects GitHub account from user profile
 * POST /api/auth/github/disconnect
 */
export const disconnectGithub = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    // Delete all GitHub repositories for this user
    await prisma.gitHubRepository.deleteMany({
      where: { userProfileId: userId },
    });

    // Clear GitHub connection from profile
    await prisma.userProfile.update({
      where: { userId },
      data: {
        githubUsername: null,
        githubAccessToken: null,
        githubConnectedAt: null,
      },
    });

    res.status(200).json({
      message: "GitHub account disconnected successfully",
    });
  } catch (error) {
    console.error("[GitHub Disconnect Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to disconnect GitHub account");
  }
};
