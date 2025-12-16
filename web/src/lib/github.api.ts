import { apiClient } from "./api";
import { auth } from "./firebase/firebaseConfig";

export interface GitHubRepository {
  id: string;
  userProfileId: string;
  githubRepoId: bigint;
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  stars: number;
  forks: number;
  watchers: number;
  openIssues: number;
  primaryLanguage: string | null;
  languages: Record<string, number> | null;
  topics: string[];
  license: string | null;
  isFeatured: boolean;
  displayOrder: number | null;
  isPrivate: boolean;
  isFork: boolean;
  isArchived: boolean;
  lastCommitAt: string | null;
  githubCreatedAt: string;
  githubUpdatedAt: string;
  createdAt: string;
  updatedAt: string;
  repositorySkills?: {
    id: string;
    skill: {
      id: string;
      skillName: string;
      skillCategory: string | null;
      proficiencyLevel: string | null;
    };
  }[];
}

export interface GitHubConnectionStatus {
  isConnected: boolean;
  username: string | null;
  connectedAt: string | null;
}

export const githubApi = {
  /**
   * Initiates GitHub OAuth flow
   */
  connect: async (): Promise<void> => {
    // Get the current user's ID token to pass to the backend
    const user = auth.currentUser;
    console.log("[GitHub API] Current user:", user?.uid);
    if (!user) {
      console.error("[GitHub API] No authenticated user found");
      throw new Error("User not authenticated");
    }
    const idToken = await user.getIdToken();
    console.log("[GitHub API] Got ID token, length:", idToken.length);

    // NEXT_PUBLIC_API_URL already includes /api, so we need the base URL
    const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || "http://localhost:5000";
    const redirectUrl = `${baseUrl}/api/auth/github?token=${encodeURIComponent(idToken)}`;
    console.log("[GitHub API] Redirecting to:", baseUrl + "/api/auth/github");
    window.location.href = redirectUrl;
  },

  /**
   * Disconnects GitHub account
   */
  disconnect: async (): Promise<{ message: string }> => {
    return apiClient.fetch("/auth/github/disconnect", {
      method: "POST",
    });
  },

  /**
   * Syncs repositories from GitHub
   */
  syncRepositories: async (): Promise<{
    message: string;
    count: number;
    repositories: GitHubRepository[];
  }> => {
    return apiClient.fetch("/repositories/sync", {
      method: "POST",
    });
  },

  /**
   * Gets all repositories for the authenticated user
   */
  getRepositories: async (): Promise<{ repositories: GitHubRepository[] }> => {
    return apiClient.fetch("/repositories");
  },

  /**
   * Gets featured repositories for a specific user
   */
  getFeaturedRepositories: async (userId: string): Promise<{ repositories: GitHubRepository[] }> => {
    return apiClient.fetch(`/repositories/featured/${userId}`);
  },

  /**
   * Updates repository settings
   */
  updateRepository: async (
    repositoryId: string,
    data: { isFeatured?: boolean; displayOrder?: number }
  ): Promise<{ message: string; repository: GitHubRepository }> => {
    return apiClient.fetch(`/repositories/${repositoryId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  /**
   * Bulk update featured repositories
   */
  bulkUpdateFeatured: async (
    featuredRepoIds: string[]
  ): Promise<{ message: string; repositories: GitHubRepository[] }> => {
    return apiClient.fetch("/repositories/featured/bulk", {
      method: "POST",
      body: JSON.stringify({ featuredRepoIds }),
    });
  },

  /**
   * Links a skill to a repository
   */
  linkSkill: async (
    repositoryId: string,
    skillId: string
  ): Promise<{ message: string; link: any }> => {
    return apiClient.fetch(`/repositories/${repositoryId}/skills`, {
      method: "POST",
      body: JSON.stringify({ skillId }),
    });
  },

  /**
   * Unlinks a skill from a repository
   */
  unlinkSkill: async (
    repositoryId: string,
    skillId: string
  ): Promise<{ message: string }> => {
    return apiClient.fetch(`/repositories/${repositoryId}/skills/${skillId}`, {
      method: "DELETE",
    });
  },
};
