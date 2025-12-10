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
    const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
    const API_URL = process.env.API_URL;
    const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

    if (!GITHUB_CLIENT_ID) {
      sendErrorResponse(res, 500, "CONFIG_ERROR", "GitHub Client ID not configured");
      return;
    }

    if (!API_URL) {
      console.error("[GitHub Auth Error] API_URL environment variable is not set");
      sendErrorResponse(res, 500, "CONFIG_ERROR", "API_URL not configured. Please set API_URL in your .env file");
      return;
    }

    // Get authenticated user ID from the request
    const userId = (req as any).userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const state = Math.random().toString(36).substring(2, 15);
    const isProduction = process.env.NODE_ENV === "production";

    // Store state and user ID in cookies for callback verification
    res.cookie("github_oauth_state", state, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "strict" : "lax",
      maxAge: 10 * 60 * 1000, // 10 minutes
    });

    res.cookie("github_oauth_user", userId, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "strict" : "lax",
      maxAge: 10 * 60 * 1000, // 10 minutes
    });

    const redirectUri = `${API_URL}/api/auth/github/callback`;
    const scope = "read:user user:email"; // Only read access to public data
    const authUrl = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}&scope=${scope}`;

    console.log(`[GitHub Auth] Redirecting to GitHub with callback URI: ${redirectUri}`);
    res.redirect(authUrl);
  } catch (error) {
    console.error("[GitHub Auth Error]", error);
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

    if (error) {
      res.redirect(`${CLIENT_URL}/profile/edit?error=github_auth_failed`);
      return;
    }

    if (!code || !state) {
      res.redirect(`${CLIENT_URL}/profile/edit?error=missing_parameters`);
      return;
    }

    // Verify state parameter
    const storedState = req.cookies.github_oauth_state;
    if (storedState !== state) {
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
    const { login, id, html_url, avatar_url, name, email } = userData;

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
