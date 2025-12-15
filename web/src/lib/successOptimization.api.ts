import { apiClient } from "./api";

export interface SuccessMetrics {
  responseRate: number;
  interviewConversion: number;
  offerRate: number;
  totalApplications: number;
  totalResponses: number;
  totalInterviews: number;
  totalOffers: number;
}

export interface MaterialPerformance {
  versionLabel: string;
  type: "resume" | "cover_letter";
  applicationsCount: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
  averageResponseTime: number | null;
}

export interface ApproachAnalysis {
  method: string;
  applicationsCount: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
  recommendation?: string;
}

export interface TimingAnalysis {
  optimalDay: {
    day: string;
    successRate: number;
    applicationsCount: number;
  };
  optimalHour: {
    hour: number;
    successRate: number;
    applicationsCount: number;
  };
  dayBreakdown: Array<{
    day: string;
    successRate: number;
    applicationsCount: number;
  }>;
  hourBreakdown: Array<{
    hour: number;
    successRate: number;
    applicationsCount: number;
  }>;
}

export interface RoleAnalysis {
  roleCategory: string;
  applicationsCount: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
}

export interface Recommendation {
  type: string;
  priority: number;
  title: string;
  description: string;
  actionItems: string[];
  data?: any;
}

export interface TrendData {
  period: string;
  responseRate: number;
  interviewConversion: number;
  offerRate: number;
  applicationsCount: number;
}

export interface SuccessOptimizationDashboard {
  metrics: SuccessMetrics;
  materialPerformance: MaterialPerformance[];
  approachAnalysis: ApproachAnalysis[];
  timingAnalysis: TimingAnalysis;
  roleAnalysis: RoleAnalysis[];
  recommendations: Recommendation[];
  trends: TrendData[];
}

/**
 * Get complete dashboard data
 */
export const getSuccessOptimizationDashboard = async (
  timeframe: string = "30d"
): Promise<SuccessOptimizationDashboard> => {
  return apiClient.fetch<SuccessOptimizationDashboard>(
    `/success-optimization/dashboard?timeframe=${timeframe}`
  );
};

/**
 * Get key success metrics only
 */
export const getSuccessMetrics = async (): Promise<SuccessMetrics> => {
  return apiClient.fetch<SuccessMetrics>("/success-optimization/metrics");
};

/**
 * Get material version performance
 */
export const getMaterialPerformance =
  async (): Promise<MaterialPerformance[]> => {
    return apiClient.fetch<MaterialPerformance[]>(
      "/success-optimization/material-performance"
    );
  };

/**
 * Get timing analysis
 */
export const getTimingAnalysis = async (): Promise<TimingAnalysis> => {
  return apiClient.fetch<TimingAnalysis>(
    "/success-optimization/timing-analysis"
  );
};

/**
 * Get recommendations
 */
export const getRecommendations = async (): Promise<Recommendation[]> => {
  return apiClient.fetch<Recommendation[]>(
    "/success-optimization/recommendations"
  );
};

/**
 * Get trends
 */
export const getSuccessOptimizationTrends = async (
  timeframe: string = "30d"
): Promise<TrendData[]> => {
  return apiClient.fetch<TrendData[]>(
    `/success-optimization/trends?timeframe=${timeframe}`
  );
};

