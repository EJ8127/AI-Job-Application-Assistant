// lib/auth.api.ts
import { apiClient } from "./api";

// ============================================
// AUTH API - Types
// ============================================

export interface LoginInput {
  idToken: string;
}

export interface LoginResponse {
  success: boolean;
  message?: string;
  user?: {
    userId: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
  };
}

export interface RegisterInput {
  idToken: string;
  firstName?: string;
  lastName?: string;
  profilePhotoUrl?: string | null;
  linkedinUrl?: string | null;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  user: {
    userId: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
  };
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

// ============================================
// AUTH API
// ============================================

/**
 * Register with Firebase ID token
 * POST /api/auth/register
 */
export const register = async (
  input: RegisterInput
): Promise<RegisterResponse> => {
  return apiClient.fetch<RegisterResponse>(
    "/auth/register",
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
};

/**
 * Login with Firebase ID token
 * POST /api/auth/login
 */
export const login = async (
  input: LoginInput
): Promise<LoginResponse> => {
  return apiClient.fetch<LoginResponse>(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
};

/**
 * Logout (clears session cookie)
 * POST /api/auth/logout
 */
export const logout = async (): Promise<LogoutResponse> => {
  return apiClient.fetch<LogoutResponse>(
    "/auth/logout",
    {
      method: "POST",
    }
  );
};
