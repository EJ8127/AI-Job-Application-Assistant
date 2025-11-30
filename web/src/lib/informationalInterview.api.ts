import { apiClient } from './api';

// ============================================
// INFORMATIONAL INTERVIEW TYPES
// ============================================

export interface InformationalInterview {
  id: string;
  userId: string;
  contactId: string;
  status: 'requested' | 'scheduled' | 'completed' | 'cancelled' | 'declined' | 'no_response';
  requestedDate?: string;
  scheduledDate?: string;
  completedDate?: string;
  interviewType?: 'phone' | 'video' | 'in_person' | 'coffee_chat' | 'lunch' | 'virtual';
  durationMinutes?: number;
  location?: string;
  meetingLink?: string;
  phoneNumber?: string;
  outreachTemplate?: string;
  outreachSentDate?: string;
  preparationFramework?: string;
  preparationNotes?: string;
  questionsToAsk?: string[];
  topicsToDiscuss?: string[];
  interviewNotes?: string;
  keyInsights?: string;
  industryIntelligence?: string;
  followUpTemplate?: string;
  followUpSentDate?: string;
  nextFollowUpDate?: string;
  relationshipOutcome?: string;
  relationshipImpact?: number;
  linkedJobIds?: string[];
  outcome?: string;
  success?: boolean;
  createdAt: string;
  updatedAt: string;
  contact?: {
    id: string;
    fullName: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    company?: string;
    jobTitle?: string;
    industry?: string;
  };
}

export interface CreateInformationalInterviewData {
  contactId: string;
  status?: string;
  requestedDate?: string;
  scheduledDate?: string;
  interviewType?: string;
  durationMinutes?: number;
  location?: string;
  meetingLink?: string;
  phoneNumber?: string;
  outreachTemplate?: string;
  preparationFramework?: string;
  preparationNotes?: string;
  questionsToAsk?: string[];
  topicsToDiscuss?: string[];
  linkedJobIds?: string[];
}

export interface UpdateInformationalInterviewData {
  status?: string;
  requestedDate?: string;
  scheduledDate?: string;
  completedDate?: string;
  interviewType?: string;
  durationMinutes?: number;
  location?: string;
  meetingLink?: string;
  phoneNumber?: string;
  outreachTemplate?: string;
  outreachSentDate?: string;
  preparationFramework?: string;
  preparationNotes?: string;
  questionsToAsk?: string[];
  topicsToDiscuss?: string[];
  interviewNotes?: string;
  keyInsights?: string;
  industryIntelligence?: string;
  followUpTemplate?: string;
  followUpSentDate?: string;
  nextFollowUpDate?: string;
  relationshipOutcome?: string;
  relationshipImpact?: number;
  linkedJobIds?: string[];
  outcome?: string;
  success?: boolean;
}

// ============================================
// INFORMATIONAL INTERVIEW CRUD
// ============================================

const API_BASE = '/informational-interviews';

export const informationalInterviewApi = {
  // Create new informational interview
  createInterview: async (data: CreateInformationalInterviewData): Promise<InformationalInterview> => {
    return apiClient.fetch<InformationalInterview>(API_BASE, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Get all informational interviews
  getInterviews: async (params?: {
    contactId?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<InformationalInterview[]> => {
    const queryParams = new URLSearchParams();
    if (params?.contactId) queryParams.append('contactId', params.contactId);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.fromDate) queryParams.append('fromDate', params.fromDate);
    if (params?.toDate) queryParams.append('toDate', params.toDate);

    const query = queryParams.toString();
    const url = `${API_BASE}${query ? `?${query}` : ''}`;

    return apiClient.fetch<InformationalInterview[]>(url);
  },

  // Get single informational interview
  getInterview: async (id: string): Promise<InformationalInterview> => {
    return apiClient.fetch<InformationalInterview>(`${API_BASE}/${id}`);
  },

  // Update informational interview
  updateInterview: async (
    id: string,
    data: UpdateInformationalInterviewData
  ): Promise<InformationalInterview> => {
    return apiClient.fetch<InformationalInterview>(`${API_BASE}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  // Delete informational interview
  deleteInterview: async (id: string): Promise<void> => {
    return apiClient.fetch<void>(`${API_BASE}/${id}`, {
      method: 'DELETE',
    });
  },
};

// ============================================
// AI GENERATION FUNCTIONS
// ============================================

export interface GenerateOutreachInput {
  contactId: string;
  contactName: string;
  contactCompany?: string;
  contactJobTitle?: string;
  relationshipStrength?: number;
  userGoals?: string;
}

export interface GeneratePreparationInput {
  contactId: string;
  contactName: string;
  contactCompany?: string;
  contactJobTitle?: string;
  contactIndustry?: string;
  userGoals?: string;
  topicsToDiscuss?: string[];
}

export interface GenerateFollowUpInput {
  contactId: string;
  contactName: string;
  interviewDate?: string;
  keyInsights?: string;
  nextSteps?: string;
}

export const generateOutreachTemplate = async (
  input: GenerateOutreachInput
): Promise<{ success: boolean; data: { template: string } }> => {
  return apiClient.fetch<{ success: boolean; data: { template: string } }>(
    '/ai/informational-interview/outreach-template',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  );
};

export const generatePreparationFramework = async (
  input: GeneratePreparationInput
): Promise<{ success: boolean; data: { framework: string } }> => {
  return apiClient.fetch<{ success: boolean; data: { framework: string } }>(
    '/ai/informational-interview/preparation-framework',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  );
};

export const generateFollowUpTemplate = async (
  input: GenerateFollowUpInput
): Promise<{ success: boolean; data: { template: string } }> => {
  return apiClient.fetch<{ success: boolean; data: { template: string } }>(
    '/ai/informational-interview/follow-up-template',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  );
};

