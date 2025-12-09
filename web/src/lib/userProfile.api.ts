import { apiClient } from "./api";

export interface UserProfile {
  userId: string;
  firstName: string | null;
  lastName: string | null;
  preferredName: string | null;
  email: string | null;
  phoneNumber: string | null;
  headline: string | null;
  bio: string | null;
  profilePhotoUrl: string | null;
  industry: string | null;
  locationCity: string | null;
  locationState: string | null;
  locationCountry: string | null;
  willingToRelocate: boolean | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  githubUsername: string | null;
  githubConnectedAt: string | null;
  portfolioUrl: string | null;
  websiteUrl: string | null;
  yearsOfExperience: number | null;
  careerLevel: string | null;
  desiredSalaryMin: number | null;
  desiredSalaryMax: number | null;
  salaryCurrency: string | null;
  openToOpportunities: boolean | null;
  jobSearchStatus: string | null;
  preferredWorkType: string | null;
  profileCompleteness: number | null;
  profileVisibility: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export const userProfileApi = {
  /**
   * Get the current user's profile
   */
  getUserProfile: async (): Promise<UserProfile> => {
    // Note: The backend should have an endpoint that gets the current user's profile
    // based on the authenticated session. For now, we'll need to pass the userId.
    // This assumes you have access to the current user's ID from AuthContext
    return apiClient.fetch("/user-profiles/me");
  },

  /**
   * Get a specific user's profile by ID
   */
  getUserProfileById: async (userId: string): Promise<UserProfile> => {
    return apiClient.fetch(`/user-profiles/${userId}`);
  },

  /**
   * Update the current user's profile
   */
  updateUserProfile: async (
    userId: string,
    data: Partial<UserProfile>
  ): Promise<UserProfile> => {
    return apiClient.fetch(`/user-profiles/${userId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
};
