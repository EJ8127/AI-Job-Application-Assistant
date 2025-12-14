// lib/ai.api.ts
import { apiClient } from "./api";

export interface SkillWithDescription {
  name: string;
  description: string;
  matchesJob: boolean;
}

export interface TailoredResumeContent {
  summary: string;
  workExperiences: {
    companyName: string;
    positionTitle: string;
    startDate: string;
    endDate?: string;
    bulletPoints: string[];
  }[];
  skills: {
    technical: SkillWithDescription[];
    soft: SkillWithDescription[];
    relevant: SkillWithDescription[];
  };
  education: {
    institutionName: string;
    degreeType: string;
    major: string;
    graduationDate?: string;
  }[];
  certifications?: {
    name: string;
    organization: string;
    date: string;
  }[];
  projects?: {
    name: string;
    description: string;
    technologies: string[];
  }[];
  feedback: {
    strengths: string[];
    improvements: string[];
    missingElements?: string[];
  };
  matchScore: {
    experienceRelevance: {
      positionTitle: string;
      companyName: string;
      relevanceScore: number;
    }[];
  };
  jobInfo?: {
    id: string;
    title: string;
    company: string;
  };
  templateInfo?: {
    type: string;
    name: string;
  };
}

export const aiApi = {
  async tailorResumeToJob(
    resumeId: string,
    jobId: string,
    userId: string
  ): Promise<TailoredResumeContent> {
    const response = await apiClient.fetch<{ success: boolean; data: TailoredResumeContent }>(
      `/ai/resume/${resumeId}/tailor-to-job`,
      {
        method: "POST",
        body: JSON.stringify({ jobId, userId }),
      }
    );
    return response.data;
  },

  async generateTailoredResume(
    userId: string,
    jobDescription: string
  ): Promise<TailoredResumeContent> {
    const response = await apiClient.fetch<{ success: boolean; data: TailoredResumeContent }>(
      "/ai/resume/tailor",
      {
        method: "POST",
        body: JSON.stringify({ userId, jobDescription }),
      }
    );
    return response.data;
  },
};

export interface ReferralTemplateRequest {
  contactName: string;
  contactCompany?: string;
  contactJobTitle?: string;
  relationshipStrength?: number;
  relationshipType?: string;
  jobTitle: string;
  companyName: string;
  jobDescription?: string;
  templateStyle?: 'professional' | 'casual' | 'warm' | 'direct';
}

export interface ReferralTemplateResponse {
  message: string;
  subject: string;
  keyPoints?: string[];
}

export const generateReferralTemplate = async (
  input: ReferralTemplateRequest
): Promise<ReferralTemplateResponse> => {
  const response = await apiClient.fetch<{ success: boolean; data: ReferralTemplateResponse }>(
    "/ai/referral-template/generate",
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  return response.data;
};

// ============================================
// Application Quality Score Types & API
// ============================================

export interface ApplicationQualityRequest {
  jobId: string;
  resumeId?: string;
  coverLetterId?: string;
  forceRefresh?: boolean;
}

export interface ApplicationQualityResponse {
  applicationQualityScore: number; // 0-100
  resumeQualityMetrics: {
    score: number;
    matchedKeywords: string[];
    missingKeywords: string[];
    formattingIssues: string[];
    strengths: string[];
    weaknesses: string[];
  };
  coverLetterQualityMetrics: {
    score: number;
    companyReferences: string[];
    tone: string;
    formattingIssues: string[];
    strengths: string[];
    weaknesses: string[];
  };
  alignmentMetrics: {
    score: number;
    requirementsAddressed: string[];
    requirementsMissing: string[];
    consistencyCheck: string;
  };
  qualityFlags: Array<{
    severity: "critical" | "high" | "medium" | "low";
    category: "typo" | "grammar" | "formatting" | "content" | "structure" | "tone";
    description: string;
    location: string;
    suggestion: string;
  }>;
  improvementRecommendations: Array<{
    title: string;
    description: string;
    impact: "high" | "medium" | "low";
    priority: "critical" | "high" | "medium" | "low";
    estimatedTimeMinutes: number;
    affectedDocument: "resume" | "cover_letter" | "both";
  }>;
  comparisonStats: {
    percentileRanking: number;
    keyDifferentiators: string[];
    competitiveAdvantage: string;
  };
}

export const analyzeApplicationQuality = async (
  request: ApplicationQualityRequest
): Promise<{
  data: ApplicationQualityResponse;
  cached: boolean;
  analysisDate: string;
}> => {
  const response = await apiClient.fetch<{
    success: boolean;
    data: ApplicationQualityResponse;
    cached: boolean;
    analysisDate: string;
  }>("/ai/application-quality/analyze", {
    method: "POST",
    body: JSON.stringify(request),
  });

  return {
    data: response.data,
    cached: response.cached,
    analysisDate: response.analysisDate,
  };
};

// ============================================
// Cover Letter Generation Types & API
// ============================================

export interface GenerateCoverLetterRequest {
  userId: string;
  jobId: string;
  tone?: string;
  culture?: string;
  length?: string;
  writingStyle?: string;
  personalityLevel?: string;
  customInstructions?: string;
  companyBackground?: string;
  recentNews?: string;
  companyMission?: string;
  companyInitiatives?: string;
  companySize?: string;
  fundingInfo?: string;
  competitiveLandscape?: string;
}

export interface GeneratedCoverLetter {
  greeting: string;
  opening: string;
  body: string[];
  closing: string;
  signature: string;
}

export const generateCoverLetter = async (
  request: GenerateCoverLetterRequest
): Promise<{ data: GeneratedCoverLetter }> => {
  return apiClient.fetch<{ data: GeneratedCoverLetter }>(
    "/ai/cover-letter/generate",
    {
      method: "POST",
      body: JSON.stringify(request),
    }
  );
};

// ============================================
// Company Research Types & API
// ============================================

export interface CompanyResearchRequest {
  companyName: string;
  industry?: string;
}

export interface CompanyResearchResponse {
  companyBackground: string;
  recentNews: string;
  companyMission: string;
  companyInitiatives: string;
  companySize: string;
  fundingInfo: string;
  competitiveLandscape: string;
  researchNote?: string;
}

export const researchCompany = async (
  request: CompanyResearchRequest
): Promise<{ data: CompanyResearchResponse }> => {
  return apiClient.fetch<{ data: CompanyResearchResponse }>(
    "/ai/company-research",
    {
      method: "POST",
      body: JSON.stringify(request),
    }
  );
};

// ============================================
// Editing Suggestions Types & API
// ============================================

export interface EditingSuggestionsRequest {
  content: string;
  type: string;
}

export interface EditingSuggestionsResponse {
  grammar?: Array<{
    original: string;
    suggestion: string;
    reason: string;
  }>;
  wordChoice?: Array<{
    word: string;
    alternatives: string[];
  }>;
  structure?: Array<{
    title: string;
    suggestion: string;
  }>;
  overall?: string;
}

export const getEditingSuggestions = async (
  request: EditingSuggestionsRequest
): Promise<{ data: EditingSuggestionsResponse }> => {
  return apiClient.fetch<{ data: EditingSuggestionsResponse }>(
    "/ai/editing-suggestions",
    {
      method: "POST",
      body: JSON.stringify(request),
    }
  );
};

// ============================================
// Experience Analysis Types & API
// ============================================

export interface ExperienceAnalysisRequest {
  userId: string;
  jobId: string;
}

export interface Experience {
  index: number;
  relevanceScore: number;
  keyStrengths: string[];
  quantifiableAchievements?: string[];
  connectionToJob: string;
  presentationSuggestion: string;
}

export interface ExperienceAnalysisResponse {
  experiences: Experience[];
  top3Experiences: number[];
  missingExperiences?: string[];
  alternativeAngles?: string[];
  overallRecommendation: string;
}

export const analyzeExperiences = async (
  request: ExperienceAnalysisRequest
): Promise<{ data: ExperienceAnalysisResponse }> => {
  return apiClient.fetch<{ data: ExperienceAnalysisResponse }>(
    "/ai/experience-analysis",
    {
      method: "POST",
      body: JSON.stringify(request),
    }
  );
};

// ============================================
// Resume Parsing Types & API
// ============================================

export interface ParsedResumeData {
  personalInfo?: {
    name?: string;
    email?: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    website?: string;
  };
  summary?: string;
  workExperience?: Array<{
    title?: string;
    company?: string;
    location?: string;
    startDate?: string;
    endDate?: string;
    current?: boolean;
    description?: string;
  }>;
  education?: Array<{
    degree?: string;
    institution?: string;
    location?: string;
    graduationDate?: string;
    gpa?: string;
  }>;
  skills?: string[];
  certifications?: Array<{
    name?: string;
    issuer?: string;
    date?: string;
  }>;
  projects?: Array<{
    name?: string;
    description?: string;
    technologies?: string[];
  }>;
}

export const parseResume = async (
  file: File
): Promise<{ success: boolean; data: ParsedResumeData }> => {
  const formData = new FormData();
  formData.append('file', file);

  return apiClient.fetch<{ success: boolean; data: ParsedResumeData }>(
    "/ai/resume/parse",
    {
      method: "POST",
      body: formData,
    }
  );
};

