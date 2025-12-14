// lib/jobOpportunity.api.ts
import { apiClient } from "./api";

// ============================================
// JOB OPPORTUNITY CRUD
// ============================================

export const createJobOpportunity = async (jobData: {
  userId: string;
  title: string;
  company: string;
  location?: string;
  salaryMin?: string;
  salaryMax?: string;
  postingUrl?: string;
  deadline?: string;
  description?: string;
  industry: string;
  jobType: string;
  personalNotes?: string;
  salaryNegotiationNotes?: string;
  interviewNotes?: string;
  offer_received?: boolean;
  offer_amount?: string;
  offer_date?: string;
}) => {
  return apiClient.fetch("/job-opportunities", {
    method: "POST",
    body: JSON.stringify(jobData),
  });
};

export const getJobOpportunity = async (id: string) => {
  return apiClient.fetch(`/job-opportunities/${id}`, {
    method: "GET",
  });
};

export const getJobOpportunitiesByUserId = async (userId: string) => {
  return apiClient.fetch(`/job-opportunities/user/${userId}`, {
    method: "GET",
  });
};

export const updateJobOpportunity = async (
  id: string,
  jobData: Partial<{
    title: string;
    company: string;
    location: string;
    salaryMin: string;
    salaryMax: string;
    postingUrl: string;
    deadline: string;
    description: string;
    industry: string;
    jobType: string;
    personalNotes: string;
    salaryNegotiationNotes: string;
    interviewNotes: string;
    offer_received: boolean;
    offer_amount: string;
    offer_date: string;
  }>
) => {
  return apiClient.fetch(`/job-opportunities/${id}`, {
    method: "PATCH",
    body: JSON.stringify(jobData),
  });
};

export const deleteJobOpportunity = async (id: string) => {
  return apiClient.fetch(`/job-opportunities/${id}`, {
    method: "DELETE",
  });
};

// ============================================
// JOB CONTACTS CRUD
// ============================================

export const createJobContact = async (contactData: {
  jobId: string;
  name: string;
  role?: string;
  email?: string;
  phone?: string;
}) => {
  return apiClient.fetch("/job-contacts", {
    method: "POST",
    body: JSON.stringify(contactData),
  });
};

export const getJobContact = async (id: string) => {
  return apiClient.fetch(`/job-contacts/${id}`, {
    method: "GET",
  });
};

export const getJobContactsByJobId = async (jobId: string) => {
  return apiClient.fetch(`/job-contacts/job/${jobId}`, {
    method: "GET",
  });
};

export const updateJobContact = async (
  id: string,
  contactData: Partial<{
    name: string;
    role: string;
    email: string;
    phone: string;
  }>
) => {
  return apiClient.fetch(`/job-contacts/${id}`, {
    method: "PATCH",
    body: JSON.stringify(contactData),
  });
};

export const deleteJobContact = async (id: string): Promise<void> =>  {
  try{
    await apiClient.fetch(`/job-contacts/${id}`, {
      method: "DELETE",
    });
  } catch(error) {
    console.error('API Error - Delete Contacts:', error);
    throw error;
  }
};

// ============================================
// APPLICATION HISTORY CRUD
// ============================================

export type ApplicationStatus = 
  | 'interested'
  | 'applied'
  | 'phone_screen'
  | 'interview'
  | 'offer'
  | 'rejected'

export const createApplicationHistory = async (historyData: {
  jobId: string;
  status: ApplicationStatus;
}) => {
  return apiClient.fetch("/application-history", {
    method: "POST",
    body: JSON.stringify(historyData),
  });
};

export const getApplicationHistory = async (id: string) => {
  return apiClient.fetch(`/application-history/${id}`, {
    method: "GET",
  });
};

export const getApplicationHistoryByJobId = async (jobId: string) => {
  return apiClient.fetch(`/application-history/job/${jobId}`, {
    method: "GET",
  });
};

export const updateApplicationHistory = async (
  id: string,
  historyData: {
    status: ApplicationStatus;
  }
) => {
  return apiClient.fetch(`/application-history/${id}`, {
    method: "PATCH",
    body: JSON.stringify(historyData),
  });
};

export const deleteApplicationHistory = async (id: string) => {
  return apiClient.fetch(`/application-history/${id}`, {
    method: "DELETE",
  });
};

// ============================================
// ANALYTICS API
// ============================================

export interface JobSearchPerformanceData {
  metrics: {
    totalJobs: number;
    totalApplied: number;
    totalInterviews: number;
    totalOffers: number;
    totalRejected: number;
    responseRate: number;
    interviewRate: number;
    offerRate: number;
    rejectionRate: number;
    avgTimeToResponse: number;
    avgTimeToInterview: number;
    avgTimeToOffer: number;
    avgTimeToRejection: number;
  };
  trendData: Array<{
    period: string;
    applied: number;
    interviews: number;
    offers: number;
    rejected: number;
    successRate: number;
  }>;
}

export const getJobSearchPerformance = async (
  timeframe: string = 'all'
): Promise<JobSearchPerformanceData> => {
  return apiClient.fetch<{ success: boolean; data: JobSearchPerformanceData }>(
    `/ai/job-search-performance?timeframe=${timeframe}`
  ).then(res => res.data);
};

export interface ApplicationSuccessRateData {
  funnel: {
    interested: number;
    applied: number;
    phoneScreen: number;
    interview: number;
    offer: number;
    rejected: number;
    accepted: number;
  };
  stagesReached?: {
    interested: number;
    applied: number;
    phoneScreen: number;
    interview: number;
    offer: number;
  };
  conversionRates: {
    interestedToApplied: number;
    appliedToPhoneScreen: number;
    phoneScreenToInterview: number;
    interviewToOffer: number;
    overallSuccess: number;
  };
  dropOffAnalysis: Array<{
    stage: string;
    count: number;
    dropOff: number;
    dropOffPercent: number;
  }>;
  totalApplications: number;
  totalOffers: number;
  overallSuccessRate: number;
  breakdowns?: {
    byIndustry: Array<{
      industry: string;
      applied: number;
      interviews: number;
      offers: number;
      successRate: number;
      interviewRate: number;
    }>;
    byCompanySize: Array<{
      size: string;
      applied: number;
      interviews: number;
      offers: number;
      successRate: number;
      interviewRate: number;
    }>;
    byRoleType: Array<{
      role: string;
      applied: number;
      interviews: number;
      offers: number;
      successRate: number;
      interviewRate: number;
    }>;
    bySource: Array<{
      source: string;
      applied: number;
      interviews: number;
      offers: number;
      successRate: number;
      interviewRate: number;
    }>;
    byMethod: Array<{
      method: string;
      applied: number;
      interviews: number;
      offers: number;
      successRate: number;
      interviewRate: number;
    }>;
  };
  timingPatterns?: {
    byDayOfWeek: Array<{
      day: string;
      dayIndex: number;
      applied: number;
      offers: number;
      successRate: number;
    }>;
    byHour: Array<{
      hour: number;
      applied: number;
      offers: number;
      successRate: number;
    }>;
    daysAfterPosting: Array<{
      days: number;
      applied: number;
      offers: number;
    }>;
    optimalDay: {
      day: string;
      successRate: number;
    };
    optimalHour: {
      hour: number;
      successRate: number;
    };
  };
  customizationImpact?: {
    withCustomization: {
      applied: number;
      responses: number;
      offers: number;
      responseRate: number;
      successRate: number;
    };
    withoutCustomization: {
      applied: number;
      responses: number;
      offers: number;
      responseRate: number;
      successRate: number;
    };
  };
  materialsCorrelation?: {
    withCustomization: {
      applied: number;
      offers: number;
      responses: number;
    };
    withoutCustomization: {
      applied: number;
      offers: number;
      responses: number;
    };
  };
}

export const getApplicationSuccessRate = async (): Promise<ApplicationSuccessRateData> => {
  return apiClient.fetch<{ success: boolean; data: ApplicationSuccessRateData }>(
    '/ai/application-success-rate'
  ).then(res => res.data);
};

// ============================================
// INTERVIEW RESPONSE PRACTICE API (UC-084)
// ============================================

export interface InterviewPracticeInput {
  question: string;
  questionCategory: 'technical' | 'behavioral' | 'cultural' | 'situational';
  response: string;
  jobTitle?: string;
  companyName?: string;
  score: number;
  strengths: string[];
  improvements: string[];
  starFrameworkUsed: boolean;
  detailedFeedback?: string;
  alternativeApproaches?: string[];
  timeLimitMinutes?: number;
  timeTakenSeconds?: number;
  completedWithinTime?: boolean;
}

export interface InterviewPractice {
  id: string;
  userId: string;
  question: string;
  questionCategory: string;
  response: string;
  jobTitle?: string;
  companyName?: string;
  score: number;
  strengths: string[];
  improvements: string[];
  starFrameworkUsed: boolean;
  detailedFeedback?: string;
  alternativeApproaches?: string[];
  timeLimitMinutes?: number;
  timeTakenSeconds?: number;
  completedWithinTime?: boolean;
  // UC-126: Interview Response Library enhancements
  skillsTags?: string[];
  experiencesTags?: string[];
  outcome?: 'offer' | 'next_round' | 'rejected' | 'pending' | null;
  versionHistory?: Array<{
    response: string;
    updatedAt: string;
    score?: number;
  }>;
  isArchived?: boolean;
  isFavorite?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewPracticeHistory {
  practices: InterviewPractice[];
  stats: {
    total: number;
    averageScore: number;
    recentAverage: number;
    improvement: number;
    improvementPercent: number;
  };
}

export const saveInterviewPractice = async (
  input: InterviewPracticeInput
): Promise<InterviewPractice> => {
  return apiClient.fetch<{ success: boolean; data: InterviewPractice }>(
    '/ai/interview-practice/save',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  ).then(res => res.data);
};

export const getInterviewPracticeHistory = async (
  category?: string,
  limit?: number
): Promise<InterviewPracticeHistory> => {
  const params = new URLSearchParams();
  if (category) params.append('category', category);
  if (limit) params.append('limit', limit.toString());
  
  const query = params.toString();
  const url = query ? `/ai/interview-practice/history?${query}` : '/ai/interview-practice/history';
  
  return apiClient.fetch<{ success: boolean; data: InterviewPracticeHistory }>(
    url
  ).then(res => res.data);
};

export interface InterviewPracticeTrend {
  date: string;
  averageScore: number;
  count: number;
}

export const getInterviewPracticeTrends = async (
  category?: string,
  days?: number
): Promise<{ trends: InterviewPracticeTrend[]; totalPractices: number }> => {
  const params = new URLSearchParams();
  if (category) params.append('category', category);
  if (days) params.append('days', days.toString());

  const query = params.toString();
  const url = query ? `/ai/interview-practice/trends?${query}` : '/ai/interview-practice/trends';

  return apiClient.fetch<{ success: boolean; data: { trends: InterviewPracticeTrend[]; totalPractices: number } }>(
    url
  ).then(res => res.data);
};

export const updateInterviewPractice = async (
  id: string,
  updates: {
    response?: string;
    skillsTags?: string[];
    experiencesTags?: string[];
    outcome?: 'offer' | 'next_round' | 'rejected' | 'pending' | null;
    isFavorite?: boolean;
    isArchived?: boolean;
  }
): Promise<InterviewPractice> => {
  return apiClient.fetch<{ success: boolean; data: InterviewPractice }>(
    `/ai/interview-practice/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(updates),
    }
  ).then(res => res.data);
};

export const deleteInterviewPractice = async (id: string): Promise<void> => {
  await apiClient.fetch(`/ai/interview-practice/${id}`, {
    method: 'DELETE',
  });
};

// UC-126: Interview Response Library Gaps Analysis
export interface InterviewPracticeGap {
  category: string;
  practiceCount: number;
  averageScore: number;
  recommendation: string;
}

export interface InterviewPracticeGapsData {
  gaps: InterviewPracticeGap[];
  totalPractices: number;
  strongestCategory: string | null;
  weakestCategory: string | null;
}

export const getInterviewPracticeGaps = async (): Promise<InterviewPracticeGapsData> => {
  return apiClient.fetch<{ success: boolean; data: InterviewPracticeGapsData }>(
    '/ai/interview-practice/gaps'
  ).then(res => res.data);
};

// UC-126: Best Response Suggestions
export interface SuggestedResponse {
  id: string;
  question: string;
  questionCategory: string;
  response: string;
  score: number;
  relevanceScore: number;
  jobTitle?: string;
  companyName?: string;
}

export interface SuggestBestResponsesData {
  suggestions: SuggestedResponse[];
  jobDetails: {
    title: string;
    company: string;
    description?: string;
  };
}

export const suggestBestResponses = async (
  jobId: string,
  limit?: number
): Promise<SuggestBestResponsesData> => {
  return apiClient.fetch<{ success: boolean; data: SuggestBestResponsesData }>(
    '/ai/interview-practice/suggest',
    {
      method: 'POST',
      body: JSON.stringify({ jobId, limit }),
    }
  ).then(res => res.data);
};

// UC-126: Export Interview Responses
export interface ExportInterviewResponsesInput {
  ids?: string[];
  format?: 'json' | 'markdown';
  includeAnalysis?: boolean;
}

export interface ExportInterviewResponsesData {
  format: 'json' | 'markdown';
  content: string;
  filename: string;
  responseCount: number;
}

export const exportInterviewResponses = async (
  input: ExportInterviewResponsesInput
): Promise<ExportInterviewResponsesData> => {
  return apiClient.fetch<{ success: boolean; data: ExportInterviewResponsesData }>(
    '/ai/interview-practice/export',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  ).then(res => res.data);
};

// ============================================
// JOB SEARCH GOALS API (UC-096)
// ============================================

export interface JobSearchGoal {
  id: string;
  userId: string;
  goalType: 'applications' | 'interviews' | 'offers' | 'networking_events' | 'custom';
  goalTitle: string;
  targetValue: number;
  currentValue: number;
  unit?: string;
  startDate: string;
  targetDate: string;
  status: 'active' | 'completed' | 'paused' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface CreateJobGoalInput {
  goalType: 'applications' | 'interviews' | 'offers' | 'networking_events' | 'custom';
  goalTitle: string;
  targetValue: number;
  unit?: string;
  startDate: string;
  targetDate: string;
  status?: 'active' | 'completed' | 'paused' | 'cancelled';
}

export const createJobSearchGoal = async (
  input: CreateJobGoalInput
): Promise<JobSearchGoal> => {
  return apiClient.fetch<{ success: boolean; data: JobSearchGoal }>(
    '/ai/job-goals',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  ).then(res => res.data);
};

export const getJobSearchGoals = async (
  status?: string
): Promise<JobSearchGoal[]> => {
  const url = status ? `/ai/job-goals?status=${status}` : '/ai/job-goals';
  return apiClient.fetch<{ success: boolean; data: JobSearchGoal[] }>(
    url
  ).then(res => res.data);
};

export const updateJobSearchGoal = async (
  id: string,
  updates: Partial<JobSearchGoal>
): Promise<JobSearchGoal> => {
  return apiClient.fetch<{ success: boolean; data: JobSearchGoal }>(
    `/ai/job-goals/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  ).then(res => res.data);
};

export interface IndustryBenchmark {
  id: string;
  industry: string;
  roleLevel?: string;
  metricType: string;
  benchmarkValue: number;
  sampleSize?: number;
  lastUpdated: string;
  source?: string;
}

export const getIndustryBenchmarks = async (
  industry?: string,
  roleLevel?: string
): Promise<IndustryBenchmark[]> => {
  const params = new URLSearchParams();
  if (industry) params.append('industry', industry);
  if (roleLevel) params.append('roleLevel', roleLevel);
  
  const query = params.toString();
  const url = query ? `/ai/industry-benchmarks?${query}` : '/ai/industry-benchmarks';
  
  return apiClient.fetch<{ success: boolean; data: IndustryBenchmark[] }>(
    url
  ).then(res => res.data);
};

// ============================================
// NETWORKING ROI API (UC-099)
// ============================================

export interface NetworkingROIData {
  summary: {
    totalActivities: number;
    totalTimeInvestedHours: number;
    totalCost: number;
    valueGenerated: number;
    roi: number;
  };
  metrics: {
    referralsGenerated: number;
    successfulReferrals: number;
    informationalInterviewsCompleted: number;
    jobsFromNetwork: number;
    offersFromNetwork: number;
  };
  relationshipHealth: {
    averageHealthScore: number;
    averageEngagementFrequency: number;
    totalContacts: number;
    healthyContacts: number;
    needsAttention: number;
  };
  activities: any[];
  topContacts: Array<{
    contactId: string;
    name: string;
    company?: string;
    relationshipStrength?: number;
    healthScore: number;
    engagementFrequency: number;
    lastContactDate?: string;
    interactionCount: number;
    roiScore: number;
    valueGenerated: number;
  }>;
  contactsByHealth?: Array<{
    contactId: string;
    name: string;
    company?: string;
    relationshipStrength?: number;
    healthScore: number;
    engagementFrequency: number;
    lastContactDate?: string;
    interactionCount: number;
    roiScore: number;
    valueGenerated: number;
  }>;
}

export const getNetworkingROI = async (
  days?: number
): Promise<NetworkingROIData> => {
  const url = days ? `/ai/networking-roi?days=${days}` : '/ai/networking-roi';
  return apiClient.fetch<{ success: boolean; data: NetworkingROIData }>(
    url
  ).then(res => res.data);
};

// ============================================
// SALARY PROGRESSION API (UC-100)
// ============================================

export interface SalaryProgressionData {
  offers: Array<{
    id: string;
    offerDate: string;
    baseSalary: number;
    totalCompensation: number;
    benefitsValue?: number | null;
    equityValue?: number | null;
    bonusAmount?: number | null;
    industry?: string;
    roleLevel?: string;
    negotiationAttempted: boolean;
    negotiationSuccessful: boolean;
    negotiationIncreasePercentage?: number | null;
    offerAccepted: boolean;
    job?: {
      title: string;
      company: string;
      industry: string;
    };
  }>;
  progression: Array<{
    date: string;
    baseSalary: number;
    totalCompensation: number;
    benefitsValue?: number;
    equityValue?: number;
    bonusAmount?: number;
    roleLevel?: string;
    increase: number;
    increasePercent: number;
  }>;
  stats: {
    averageBaseSalary: number;
    averageTotalComp: number;
    highestOffer: number;
    negotiationSuccessRate: number;
  };
  marketPosition: {
    percentile: number;
    benchmark: {
      percentile25: number;
      percentile50: number;
      percentile75: number;
      percentile90?: number;
    };
  } | null;
  benefitsTrends: {
    averageBenefitsValue: number;
    benefitsGrowthRate: number;
    benefitsAsPercentOfTotal: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  };
  careerProgression: {
    roleLevelProgression: Array<{
      roleLevel: string;
      averageSalary: number;
      offerCount: number;
    }>;
    progressionImpact: number;
    levelIncreaseCount: number;
    averageIncreasePerLevel: number;
  };
  recommendations: string[];
  timingInsights: {
    bestTimeToMove: string;
    averageTimeBetweenOffers: number;
    salaryGrowthRate: number;
    recommendedNextMove: string;
  };
}

export const getSalaryProgression = async (
  days?: number
): Promise<SalaryProgressionData> => {
  const url = days ? `/ai/salary-progression?days=${days}` : '/ai/salary-progression';
  return apiClient.fetch<{ success: boolean; data: SalaryProgressionData }>(
    url
  ).then(res => res.data);
};

// ============================================
// INTERVIEW CONFIDENCE TRACKING API (UC-098)
// ============================================

export interface InterviewConfidenceInput {
  interviewId?: string;
  confidenceLevelBefore?: number;
  confidenceLevelAfter?: number;
  anxietyLevelBefore?: number;
  anxietyLevelAfter?: number;
  preparationHours?: number;
  notes?: string;
}

export interface InterviewConfidenceTracking {
  id: string;
  interviewId?: string;
  confidenceLevelBefore?: number;
  confidenceLevelAfter?: number;
  anxietyLevelBefore?: number;
  anxietyLevelAfter?: number;
  preparationHours?: number;
  notes?: string;
  createdAt: string;
}

export interface InterviewConfidenceTrends {
  trends: Array<{
    date: string;
    confidenceBefore: number | null;
    confidenceAfter: number | null;
    anxietyBefore: number | null;
    anxietyAfter: number | null;
    preparationHours: number | null;
  }>;
  stats: {
    totalTrackings: number;
    avgConfidenceBefore: number;
    avgConfidenceAfter: number;
    avgAnxietyBefore: number;
    avgAnxietyAfter: number;
    confidenceImprovement: number;
    anxietyReduction: number;
  };
}

export const saveInterviewConfidence = async (
  input: InterviewConfidenceInput
): Promise<InterviewConfidenceTracking> => {
  return apiClient.fetch<{ success: boolean; data: InterviewConfidenceTracking }>(
    '/ai/interview-confidence',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  ).then(res => res.data);
};

export const getInterviewConfidenceTrends = async (
  days?: number
): Promise<InterviewConfidenceTrends> => {
  const url = days ? `/ai/interview-confidence/trends?days=${days}` : '/ai/interview-confidence/trends';
  return apiClient.fetch<{ success: boolean; data: InterviewConfidenceTrends }>(
    url
  ).then(res => res.data);
};

// ============================================
// INTERVIEW FEEDBACK THEMES API (UC-098)
// ============================================

export interface InterviewFeedbackThemes {
  totalThemes: number;
  byCategory: Array<{
    category: string;
    count: number;
    themes: Array<{
      description: string;
      severity: string;
      source: string;
    }>;
  }>;
  allThemes: Array<{
    id: string;
    category: string;
    description: string;
    severity: string;
    source: string;
    interview: {
      title: string;
      company: string;
    } | null;
  }>;
}

export const getInterviewFeedbackThemes = async (
  days?: number
): Promise<InterviewFeedbackThemes> => {
  const url = days ? `/ai/interview-feedback-themes?days=${days}` : '/ai/interview-feedback-themes';
  return apiClient.fetch<{ success: boolean; data: InterviewFeedbackThemes }>(
    url
  ).then(res => res.data);
};

// ============================================
// PRACTICE TO INTERVIEW LINKING API (UC-098)
// ============================================

export interface PracticeInterviewLinkInput {
  mockSessionId?: string;
  realInterviewId?: string;
  jobId: string;
  practiceScore?: number;
}

export interface PracticeInterviewLink {
  id: string;
  mockSessionId?: string;
  realInterviewId?: string;
  jobId: string;
  practiceScore?: number;
  realInterviewOutcome?: string;
  improvementDelta?: number;
}

export interface PracticeInterviewCorrelation {
  totalLinks: number;
  withOutcomes: number;
  offers: number;
  offerRate: number;
  averagePracticeScore: number;
  links: Array<{
    id: string;
    practiceScore?: number;
    outcome?: string;
    job?: {
      title: string;
      company: string;
    };
  }>;
}

export const linkPracticeToInterview = async (
  input: PracticeInterviewLinkInput
): Promise<PracticeInterviewLink> => {
  return apiClient.fetch<{ success: boolean; data: PracticeInterviewLink }>(
    '/ai/interview-practice/link',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  ).then(res => res.data);
};

export const getPracticeInterviewCorrelation = async (): Promise<PracticeInterviewCorrelation> => {
  return apiClient.fetch<{ success: boolean; data: PracticeInterviewCorrelation }>(
    '/ai/interview-practice/correlation'
  ).then(res => res.data);
};

// ============================================
// INTERVIEW STRENGTHS & WEAKNESSES API (Act 3.2)
// ============================================

export interface InterviewStrengthsWeaknesses {
  byCategory: {
    strongest: Array<{
      category: string;
      avgScore: number;
      count: number;
    }>;
    weakest: Array<{
      category: string;
      avgScore: number;
      count: number;
    }>;
    all: Array<{
      category: string;
      avgScore: number;
      count: number;
    }>;
  };
  byFormat: {
    strongest: Array<{
      format: string;
      successRate: number;
      total: number;
    }>;
    weakest: Array<{
      format: string;
      successRate: number;
      total: number;
    }>;
    all: Array<{
      format: string;
      successRate: number;
      total: number;
    }>;
  };
  feedbackThemes: Array<{
    theme: string;
    count: number;
  }>;
}

export const getInterviewStrengthsWeaknesses = async (): Promise<InterviewStrengthsWeaknesses> => {
  return apiClient.fetch<{ success: boolean; data: InterviewStrengthsWeaknesses }>(
    '/ai/interview-analytics/strengths-weaknesses'
  ).then(res => res.data);
};

// ============================================
// SKILLS DEMAND ANALYSIS API (Act 3.2)
// ============================================

export interface SkillsDemandAnalysis {
  totalJobsAnalyzed: number;
  skills: {
    inDemand: Array<{
      skill: string;
      demandCount: number;
      demandPercentage: number;
      jobTitles: string[];
      industries: string[];
      frequency: number;
    }>;
    missing: Array<{
      skill: string;
      demandCount: number;
      demandPercentage: number;
      jobTitles: string[];
      industries: string[];
      frequency: number;
    }>;
    topDemanded: Array<{
      skill: string;
      demandCount: number;
      demandPercentage: number;
      jobTitles: string[];
      industries: string[];
      frequency: number;
    }>;
  };
  summary: {
    totalUniqueSkills: number;
    averageSkillsPerJob: string;
    topSkills: string[];
  };
}

export const getSkillsDemandAnalysis = async (): Promise<SkillsDemandAnalysis> => {
  return apiClient.fetch<{ success: boolean; data: SkillsDemandAnalysis }>(
    '/ai/skills-demand-analysis'
  ).then(res => res.data);
};

// ============================================
// TIME MANAGEMENT ANALYTICS API (UC-103, Act 3.3)
// ============================================

export interface JobSearchActivityInput {
  activityType: string;
  activityDate: string;
  timeSpentMinutes: number;
  jobId?: string;
  description?: string;
  outcome?: 'positive' | 'neutral' | 'negative' | 'pending';
}

export interface JobSearchActivity {
  id: string;
  activityType: string;
  activityDate: string;
  timeSpentMinutes: number;
  jobId?: string;
  description?: string;
  outcome?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TimeManagementAnalytics {
  summary: {
    totalTimeMinutes: number;
    totalTimeHours: number;
    totalActivities: number;
    avgDailyHours: number;
    avgWeeklyHours: number;
    positiveOutcomes: number;
    avgTimePerPositiveOutcome: number;
  };
  byActivityType: Array<{
    type: string;
    totalMinutes: number;
    totalHours: number;
    count: number;
    avgMinutes: number;
    outcomes: Record<string, number>;
    percentage: number;
  }>;
  byDate: Array<{
    date: string;
    totalMinutes: number;
    totalHours: number;
    activityCount: number;
    activities: Array<{
      type: string;
      minutes: number;
      description?: string;
    }>;
  }>;
  topJobsByTime: Array<{
    jobId: string;
    jobTitle: string;
    company: string;
    totalMinutes: number;
    totalHours: number;
    activityCount: number;
  }>;
  recentActivities: Array<{
    id: string;
    activityType: string;
    activityDate: string;
    timeSpentMinutes: number;
    description?: string;
    outcome?: string;
    job: {
      id: string;
      title: string;
      company: string;
    } | null;
  }>;
  scheduleOptimization?: {
    bestDay: {
      dayOfWeek: number;
      dayName: string;
      totalMinutes: number;
      avgMinutes: number;
      count: number;
    } | null;
    bestHour: {
      hour: number;
      totalMinutes: number;
      avgMinutes: number;
      count: number;
    } | null;
    dayOfWeekBreakdown: Array<{
      dayOfWeek: number;
      dayName: string;
      totalMinutes: number;
      avgMinutes: number;
      count: number;
    }>;
    hourOfDayBreakdown: Array<{
      hour: number;
      totalMinutes: number;
      avgMinutes: number;
      count: number;
    }>;
  };
  recommendations?: string[];
  productivityCoaching?: string[];
  activityOutcomeCorrelation?: Array<{
    activityType: string;
    positiveOutcomes: number;
    totalOutcomes: number;
    successRate: number;
  }>;
}

export const saveJobSearchActivity = async (
  input: JobSearchActivityInput
): Promise<JobSearchActivity> => {
  return apiClient.fetch<{ success: boolean; data: JobSearchActivity }>(
    '/ai/time-management/activity',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  ).then(res => res.data);
};

export const getTimeManagementAnalytics = async (
  days?: number
): Promise<TimeManagementAnalytics> => {
  const url = days ? `/ai/time-management/analytics?days=${days}` : '/ai/time-management/analytics';
  return apiClient.fetch<{ success: boolean; data: TimeManagementAnalytics }>(
    url
  ).then(res => res.data);
};