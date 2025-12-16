import { apiClient } from './api';

export interface LinkedInMessageInput {
  contactName: string;
  contactCompany?: string;
  contactJobTitle?: string;
  relationshipStrength?: number;
  relationshipType?: string;
  messagePurpose: 'connection_request' | 'follow_up' | 'informational_interview' | 'referral_request' | 'thank_you' | 'check_in';
  context?: string;
  tone?: 'professional' | 'casual' | 'warm' | 'direct';
}

export interface LinkedInMessageOutput {
  subject?: string;
  message: string;
  tips: string[];
}

export interface LinkedInProfileOptimizationInput {
  targetRole?: string;
  targetIndustry?: string;
}

export interface LinkedInProfileOptimizationOutput {
  headlineSuggestions: string[];
  summarySuggestions: string[];
  profileCompleteness: {
    score: number;
    missingSections: string[];
    recommendations: string[];
  };
  keywordOptimization: {
    suggestedKeywords: string[];
    currentKeywords: string[];
    missingKeywords: string[];
  };
  bestPractices: string[];
}

export interface NetworkingStrategyInput {
  targetCompanies?: string[];
  targetRoles?: string[];
  networkingGoals: string[];
}

export interface NetworkingStrategyOutput {
  strategies: Array<{
    strategy: string;
    description: string;
    actionItems: string[];
    timeline: string;
  }>;
  connectionRequestTemplates: Array<{
    scenario: string;
    template: string;
    tips: string[];
  }>;
  targetConnections: Array<{
    type: string;
    description: string;
    approach: string;
  }>;
}

export interface ContentSharingStrategyInput {
  goals: string[];
  targetAudience: string;
}

export interface ContentSharingStrategyOutput {
  contentTypes: Array<{
    type: string;
    description: string;
    examples: string[];
    bestPractices: string[];
  }>;
  postingSchedule: {
    frequency: string;
    bestTimes: string[];
    recommendations: string[];
  };
  engagementStrategies: string[];
  visibilityTips: string[];
}

export interface NetworkingCampaignInput {
  campaignName: string;
  targetCompanies: string[];
  targetRoles: string[];
  targetIndustries?: string[];
  goals: string[];
  timeline: string;
}

export interface NetworkingCampaignOutput {
  campaign: {
    name: string;
    strategy: string;
    phases: Array<{
      phase: string;
      duration: string;
      activities: string[];
      goals: string[];
    }>;
  };
  outreachTemplates: Array<{
    scenario: string;
    template: string;
    subject?: string;
  }>;
  trackingMetrics: Array<{
    metric: string;
    description: string;
    target: string;
  }>;
  successCriteria: string[];
}

export const linkedinApi = {
  /**
   * Generate LinkedIn message template
   */
  async generateMessage(input: LinkedInMessageInput): Promise<LinkedInMessageOutput> {
    const response = await apiClient.fetch<{ data: LinkedInMessageOutput }>('/ai/linkedin/message', {
      method: "POST",
      body: JSON.stringify(input),
    });
    return response.data;
  },

  /**
   * Get LinkedIn profile optimization suggestions
   */
  async getOptimization(input: LinkedInProfileOptimizationInput = {}): Promise<LinkedInProfileOptimizationOutput> {
    const response = await apiClient.fetch<{ data: LinkedInProfileOptimizationOutput }>('/ai/linkedin/optimization', {
      method: "POST",
      body: JSON.stringify(input),
    });
    return response.data;
  },

  /**
   * Generate networking strategy
   */
  async generateNetworkingStrategy(input: NetworkingStrategyInput): Promise<NetworkingStrategyOutput> {
    const response = await apiClient.fetch<{ data: NetworkingStrategyOutput }>('/ai/linkedin/networking-strategy', {
      method: "POST",
      body: JSON.stringify(input),
    });
    return response.data;
  },

  /**
   * Get content sharing strategy
   */
  async getContentStrategy(input: ContentSharingStrategyInput): Promise<ContentSharingStrategyOutput> {
    const response = await apiClient.fetch<{ data: ContentSharingStrategyOutput }>('/ai/linkedin/content-strategy', {
      method: "POST",
      body: JSON.stringify(input),
    });
    return response.data;
  },

  /**
   * Generate networking campaign
   */
  async generateCampaign(input: NetworkingCampaignInput): Promise<NetworkingCampaignOutput> {
    const response = await apiClient.fetch<{ data: NetworkingCampaignOutput }>('/ai/linkedin/networking-campaign', {
      method: "POST",
      body: JSON.stringify(input),
    });
    return response.data;
  },
};


