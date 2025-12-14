import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  GoogleAuthProvider,
  GithubAuthProvider,
  User,
  UserCredential,
  AuthError,
  AuthProvider,
  sendPasswordResetEmail,
  confirmPasswordReset,
  verifyPasswordResetCode,
  reauthenticateWithCredential,
  EmailAuthProvider,
  reauthenticateWithPopup,
} from "firebase/auth";
import { auth } from "./firebaseConfig";
import { register, login, logout as logoutApi } from "../auth.api";
import { deleteUser } from "../user.api";

/**
 * Custom error class for authentication errors with user-friendly messages
 */
export class AuthenticationError extends Error {
  code: string;
  originalError: AuthError;

  constructor(error: AuthError) {
    super(AuthenticationError.getUserFriendlyMessage(error.code));
    this.name = "AuthenticationError";
    this.code = error.code;
    this.originalError = error;
  }

  /**
   * Converts Firebase error codes to user-friendly messages
   */
  private static getUserFriendlyMessage(code: string): string {
    const errorMessages: Record<string, string> = {
      // Email/Password errors
      "auth/email-already-in-use":
        "This email is already registered. Please sign in instead.",
      "auth/invalid-email": "Please enter a valid email address.",
      "auth/weak-password":
        "Password is too weak. Please use at least 6 characters.",
      "auth/password-does-not-meet-requirements":
        "Password must be at least 8 characters long with at least 1 uppercase letter and 1 number.",
      "auth/operation-not-allowed":
        "This sign-in method is not enabled. Please contact support.",
      "auth/user-disabled":
        "This account has been disabled. Please contact support.",
      "auth/user-not-found": "No account found with this email.",
      "auth/wrong-password": "Incorrect password. Please try again.",
      "auth/too-many-requests":
        "Too many failed attempts. Please try again later.",
      "auth/network-request-failed":
        "Network error. Please check your connection and try again.",

      // OAuth errors
      "auth/account-exists-with-different-credential":
        "An account already exists with this email using a different sign-in method.",
      "auth/popup-blocked":
        "Sign-in popup was blocked. Please allow popups and try again.",
      "auth/popup-closed-by-user": "Sign-in was cancelled. Please try again.",
      "auth/cancelled-popup-request":
        "Sign-in was cancelled. Please try again.",
      "auth/unauthorized-domain":
        "This domain is not authorized for OAuth operations.",
      "auth/invalid-credential": "Invalid credentials. Please try again.",

      // Generic fallback
      default: "An unexpected error occurred. Please try again.",
    };

    return errorMessages[code] || errorMessages["default"];
  }

  static isCancelledPopup(error: AuthenticationError): boolean {
    return (
      error.message === "cancelled" ||
      error.code === "auth/popup-closed-by-user" ||
      error.code === "auth/cancelled-popup-request"
    );
  }
}

/**
 * Result type for authentication operations
 */
export interface AuthResult {
  success: boolean;
  user?: User;
  error?: AuthenticationError;
}

/**
 * Sign up a new user with email and password
 */
export async function signUpWithEmail(
  email: string,
  password: string,
  firstName: string,
  lastName: string
): Promise<AuthResult> {
  try {
    const userCredential: UserCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    // Step 2: Get Firebase ID token
    const idToken = await userCredential.user.getIdToken();

    // Step 3: Register with backend to create profile and set session cookie
    try {
      await register({ idToken, firstName, lastName });
    } catch (error: any) {
      console.error("Backend registration failed:", error);
      // If backend registration fails, delete the Firebase user
      await userCredential.user.delete();
      throw new Error(error.message || "Backend registration failed");
    }

    return {
      success: true,
      user: userCredential.user,
    };
  } catch (error) {
    console.error("Sign up error:", error);
    return {
      success: false,
      error: new AuthenticationError(error as AuthError),
    };
  }
}

/**
 * Sign in an existing user with email and password
 */
export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthResult> {
  try {
    const userCredential: UserCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    // Step 2: Get Firebase ID token
    const idToken = await userCredential.user.getIdToken();

    // Step 3: Sync with backend to set session cookie
    try {
      await login({ idToken });
    } catch (error: any) {
      console.error("Backend login failed:", error);
      // If backend login fails, sign out from Firebase
      await auth.signOut();
      throw new Error(error.message || "Backend authentication failed");
    }

    return {
      success: true,
      user: userCredential.user,
    };
  } catch (error) {
    console.error("Sign in error:", error);
    return {
      success: false,
      error: new AuthenticationError(error as AuthError),
    };
  }
}

/**
 * Sign in with Google OAuth
 */
export async function signInWithGoogle(): Promise<AuthResult> {
  const provider = new GoogleAuthProvider();
  // Optional: Add custom parameters
  provider.addScope("profile");
  provider.addScope("email");

  return await signInWithProvider(provider);
}

/**
 * Sign in with GitHub OAuth
 */
export async function signInWithGithub(): Promise<AuthResult> {
  const provider = new GithubAuthProvider();
  // Optional: Add custom scopes
  provider.addScope("user:email");

  return await signInWithProvider(provider);
}

/**
 * Sign in with LinkedIn OAuth (direct OAuth flow)
 */
export async function signInWithLinkedIn(): Promise<AuthResult> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
    window.location.href = `${apiUrl}/auth/linkedin`;
    return {
      success: true,
    };
  } catch (error) {
    const authError = error as AuthError;
    return {
      success: false,
      error: new AuthenticationError(authError),
    };
  }
}

/**
 * Generic sign in with OAuth provider
 */
/**
 * Generic sign in with OAuth provider
 */
async function signInWithProvider(provider: AuthProvider): Promise<AuthResult> {
  try {
    const result: UserCredential = await signInWithPopup(auth, provider);

    // Step 2: Get Firebase ID token
    const idToken = await result.user.getIdToken();

    // Step 3: Check if user exists in backend, if not register them
    try {
      await login({ idToken });
    } catch (error: any) {
      // If user not found (404), register them
      if (error.message?.includes('not found') || error.message?.includes('404')) {
        const providerData = result.user.providerData.find(p => p.providerId === 'oidc.linkedin.com');
        const linkedinUrl = providerData ? `https://www.linkedin.com/in/${providerData.uid}/` : null;

        try {
          await register({
            idToken,
            firstName: result.user.displayName?.split(' ')[0] || '',
            lastName: result.user.displayName?.split(' ').slice(1).join(' ') || '',
            profilePhotoUrl: result.user.photoURL || null,
            linkedinUrl: linkedinUrl,
          });
        } catch (regError: any) {
          console.error("Backend registration failed:", regError);
          await auth.signOut();
          throw new Error(regError.message || "Backend registration failed");
        }
      } else {
        console.error("Backend login failed:", error);
        await auth.signOut();
        throw new Error(error.message || "Backend authentication failed");
      }
    }

    return {
      success: true,
      user: result.user,
    };
  } catch (error) {
    const authError = error as AuthError;
    return {
      success: false,
      error: new AuthenticationError(authError),
    };
  }
}
/**
 * Sign out the current user
 */
export async function signOutUser(): Promise<{
  success: boolean;
  error?: AuthenticationError;
}> {
  try {
    await logoutApi();
    await signOut(auth);

    return { success: true };
  } catch (error) {
    console.error("Sign out error:", error);
    return {
      success: false,
      error: new AuthenticationError(error as AuthError),
    };
  }
}

/**
 * Get the current authenticated user
 */
export function getCurrentUser(): User | null {
  return auth.currentUser;
}

/**
 * Validate password meets requirements
 */
export function validatePassword(password: string): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push("Password must be at least 8 characters long");
  }

  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  }

  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }

  if (!/[0-9]/.test(password)) {
    errors.push("Password must contain at least one number");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}
/**
 * Send password reset email
 */
export async function sendPasswordReset(
  email: string
): Promise<{ success: boolean; error?: AuthenticationError }> {
  try {
    await sendPasswordResetEmail(auth, email);
    return { success: true };
  } catch (error) {
    console.error("Password reset error:", error);
    return {
      success: false,
      error: new AuthenticationError(error as AuthError),
    };
  }
}
/**
 * Verify password reset code is valid
 */
export async function verifyPasswordResetToken(
  code: string
): Promise<{ success: boolean; email?: string; error?: AuthenticationError }> {
  try {
    const email = await verifyPasswordResetCode(auth, code);
    return { success: true, email };
  } catch (error) {
    console.error("Verify reset code error:", error);
    return {
      success: false,
      error: new AuthenticationError(error as AuthError),
    };
  }
}

/**
 * Complete password reset with new password
 */
export async function completePasswordReset(
  code: string,
  newPassword: string
): Promise<{ success: boolean; error?: AuthenticationError }> {
  try {
    await confirmPasswordReset(auth, code, newPassword);
    return { success: true };
  } catch (error) {
    console.error("Complete password reset error:", error);
    return {
      success: false,
      error: new AuthenticationError(error as AuthError),
    };
  }
}
/**
 * Delete user account permanently
 * Requires password re-authentication
 */
export const deleteUserAccount = async (password?: string) => {
  try {
    const user = auth.currentUser

    if (!user) {
      return {
        success: false,
        error: { message: "No user is currently logged in" }
      }
    }

    // Check if user is LinkedIn user (created via custom token)
    // LinkedIn users have UID starting with "linkedin_" or no providerData
    const isLinkedInUser = user.uid.startsWith('linkedin_') ||
      (user.providerData.length === 0) ||
      (!user.providerData.some(p => p.providerId === 'password' || p.providerId === 'google.com' || p.providerId === 'github.com'));

    // For LinkedIn users, delete via backend (no re-authentication needed)
    if (isLinkedInUser) {
      const idToken = await user.getIdToken();
      await deleteUser(idToken);
      await auth.signOut();
      return { success: true };
    }

    // For other users, use Firebase re-authentication
    const isOAuthUser = user.providerData.some(
      provider => provider.providerId !== 'password'
    )

    if (isOAuthUser) {
      const providerId = user.providerData[0].providerId

      let provider
      if (providerId === 'google.com') {
        provider = new GoogleAuthProvider()
      } else if (providerId === 'github.com') {
        provider = new GithubAuthProvider()
      } else {
        throw new Error(`Unsupported OAuth provider: ${providerId}`)
      }

      await reauthenticateWithPopup(user, provider)
    } else {
      if (!password) {
        return {
          success: false,
          error: { message: "Password is required" }
        }
      }

      const credential = EmailAuthProvider.credential(
        user.email!,
        password
      )
      await reauthenticateWithCredential(user, credential)
    }

    // Delete via backend to ensure database cleanup
    const idToken = await user.getIdToken();
    await deleteUser(idToken);
    await auth.signOut();
    return { success: true }
  } catch (error: any) {
    console.error("Error deleting user account:", error)

    if (error.code === 'auth/popup-closed-by-user') {
      return {
        success: false,
        error: { message: "Re-authentication cancelled. Please try again." }
      }
    }

    if (error.code === 'auth/wrong-password') {
      return {
        success: false,
        error: { message: "Incorrect password. Please try again." }
      }
    }

    return {
      success: false,
      error: {
        code: error.code,
        message: error.message || "Failed to delete account"
      }
    }
  }
}