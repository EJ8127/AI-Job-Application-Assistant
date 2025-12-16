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

    // Get authenticated user ID from the request
    const userId = (req as any).userId;
    console.log("[GitHub Auth] User ID from auth middleware:", userId);

    if (!userId) {
      console.error("[GitHub Auth] No user ID found - user not authenticated");
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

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
    console.log("[GitHub Callback] OAuth callback received");
    console.log("[GitHub Callback] Query parameters:", {
      hasCode: !!req.query.code,
      hasState: !!req.query.state,
      hasError: !!req.query.error,
      error: req.query.error,
    });

    const { code, state, error } = req.query;
    const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";
    const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
    const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
    const isProduction = process.env.NODE_ENV === "production";

    console.log("[GitHub Callback] Environment:", {
      clientUrl: CLIENT_URL,
      hasClientId: !!GITHUB_CLIENT_ID,
      hasClientSecret: !!GITHUB_CLIENT_SECRET,
      isProduction,
    });

    console.log("[GitHub Callback] Cookies received:", {
      hasCookies: !!req.cookies,
      cookieNames: Object.keys(req.cookies || {}),
      hasStateCookie: !!req.cookies?.github_oauth_state,
      hasUserCookie: !!req.cookies?.github_oauth_user,
    });

    if (error) {
      console.error("[GitHub Callback] GitHub returned error:", error);
      res.redirect(`${CLIENT_URL}/profile/edit?error=github_auth_failed`);
      return;
    }

    if (!code || !state) {
      console.error("[GitHub Callback] Missing required parameters:", {
        hasCode: !!code,
        hasState: !!state,
      });
      res.redirect(`${CLIENT_URL}/profile/edit?error=missing_parameters`);
      return;
    }

    // Verify state parameter
    const storedState = req.cookies.github_oauth_state;
    console.log("[GitHub Callback] State verification:", {
      receivedState: state,
      storedState: storedState,
      statesMatch: storedState === state,
    });

    if (storedState !== state) {
      console.error("[GitHub Callback] State mismatch - possible CSRF attack");
      res.clearCookie("github_oauth_state");
      res.redirect(`${CLIENT_URL}/profile/edit?error=invalid_state`);
      return;
    }

    console.log("[GitHub Callback] State verification passed");
    res.clearCookie("github_oauth_state");

    if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
      console.error("[GitHub Callback] Missing GitHub credentials");
      res.redirect(`${CLIENT_URL}/profile/edit?error=server_config_error`);
      return;
    }

    // Exchange code for access token
    console.log("[GitHub Callback] Exchanging code for access token");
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

    console.log("[GitHub Callback] Token exchange response status:", tokenResponse.status);

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("[GitHub Callback] Token exchange failed:", errorText);
      res.redirect(`${CLIENT_URL}/profile/edit?error=token_exchange_failed`);
      return;
    }

    const tokenData = await tokenResponse.json() as GitHubTokenResponse;
    const accessToken = tokenData.access_token;

    console.log("[GitHub Callback] Access token received:", !!accessToken);

    if (!accessToken) {
      console.error("[GitHub Callback] No access token in response:", tokenData);
      res.redirect(`${CLIENT_URL}/profile/edit?error=no_access_token`);
      return;
    }

    // Fetch user info from GitHub
    console.log("[GitHub Callback] Fetching user info from GitHub API");
    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github.v3+json",
      },
    });

    console.log("[GitHub Callback] GitHub user API response status:", userResponse.status);

    if (!userResponse.ok) {
      const errorText = await userResponse.text();
      console.error("[GitHub Callback] Failed to fetch user info:", errorText);
      res.redirect(`${CLIENT_URL}/profile/edit?error=user_info_failed`);
      return;
    }

    const userData = await userResponse.json() as GitHubUserResponse;
    const { login, id, html_url, avatar_url, name, email } = userData;

    console.log("[GitHub Callback] GitHub user data received:", {
      login,
      id,
      html_url,
      hasAvatar: !!avatar_url,
      hasName: !!name,
      hasEmail: !!email,
    });

    // Get the user ID from the cookie set during OAuth initiation
    const userId = req.cookies.github_oauth_user;
    console.log("[GitHub Callback] User ID from cookie:", userId);

    if (!userId) {
      console.error("[GitHub Callback] No user ID cookie found - user not authenticated");
      res.redirect(`${CLIENT_URL}/signin?error=not_authenticated`);
      return;
    }

    // Clear the user ID cookie
    res.clearCookie("github_oauth_user");
    console.log("[GitHub Callback] Cleared OAuth cookies");

    // Update user profile with GitHub connection
    console.log("[GitHub Callback] Updating user profile in database");
    try {
      const updatedProfile = await prisma.userProfile.update({
        where: { userId },
        data: {
          githubUrl: html_url,
          githubUsername: login,
          githubAccessToken: accessToken, // TODO: Encrypt this in production
          githubConnectedAt: new Date(),
        },
      });

      console.log("[GitHub Callback] Profile updated successfully:", {
        userId: updatedProfile.userId,
        githubUsername: updatedProfile.githubUsername,
        githubUrl: updatedProfile.githubUrl,
      });

      console.log("[GitHub Callback] Redirecting to success page");
      res.redirect(`${CLIENT_URL}/profile/edit?github_connected=true`);
    } catch (dbError) {
      console.error("[GitHub Callback] Database update failed:", dbError);
      console.error("[GitHub Callback] DB Error details:", {
        message: dbError instanceof Error ? dbError.message : "Unknown error",
        stack: dbError instanceof Error ? dbError.stack : "N/A",
      });
      res.redirect(`${CLIENT_URL}/profile/edit?error=profile_update_failed`);
    }
  } catch (error) {
    console.error("[GitHub Callback] Unexpected error:", error);
    console.error("[GitHub Callback] Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "N/A",
    });
    res.redirect(`${process.env.CLIENT_URL || "http://localhost:3000"}/profile/edit?error=callback_error`);
  }
};

/**
 * Disconnects GitHub account from user profile
 * POST /api/auth/github/disconnect
 */
export const disconnectGithub = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log("[GitHub Disconnect] Disconnecting GitHub account");

    const userId = req.userId;
    console.log("[GitHub Disconnect] User ID:", userId);

    if (!userId) {
      console.error("[GitHub Disconnect] No user ID found - user not authenticated");
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    // Delete all GitHub repositories for this user
    console.log("[GitHub Disconnect] Deleting GitHub repositories");
    const deletedRepos = await prisma.gitHubRepository.deleteMany({
      where: { userProfileId: userId },
    });
    console.log("[GitHub Disconnect] Deleted repositories count:", deletedRepos.count);

    // Clear GitHub connection from profile
    console.log("[GitHub Disconnect] Clearing GitHub connection from profile");
    const updatedProfile = await prisma.userProfile.update({
      where: { userId },
      data: {
        githubUsername: null,
        githubAccessToken: null,
        githubConnectedAt: null,
      },
    });

    console.log("[GitHub Disconnect] Profile updated successfully:", {
      userId: updatedProfile.userId,
      githubCleared: !updatedProfile.githubUsername,
    });

    res.status(200).json({
      message: "GitHub account disconnected successfully",
    });
  } catch (error) {
    console.error("[GitHub Disconnect] Error:", error);
    console.error("[GitHub Disconnect] Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "N/A",
    });
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to disconnect GitHub account");
  }
};
