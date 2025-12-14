import { apiClient } from "./api";

export interface ResponseTimeStats {
  average: number | null;
  fastest: number | null;
  slowest: number | null;
  totalResponses: number;
  byCompanySize: Array<{
    size: string;
    average: number;
    count: number;
  }>;
  byIndustry: Array<{
    industry: string;
    average: number;
    count: number;
  }>;
}

export interface TrendData {
  period: string;
  average: number;
  count: number;
}

export interface ApplicationExceedingAverage {
  id: string;
  title: string;
  company: string;
  application_date: string | null;
  application_timestamp: string | null;
  currentStatus: string;
  daysSinceSubmission: number;
  averageResponseTime: number;
}

/**
 * Get comprehensive response time statistics
 */
export const getResponseTimeStats = async (): Promise<ResponseTimeStats> => {
  return apiClient.fetch<ResponseTimeStats>("/response-time/stats");
};

/**
 * Get response time trends over time
 */
export const getResponseTimeTrends = async (
  timeframe: string = "30d"
): Promise<TrendData[]> => {
  return apiClient.fetch<TrendData[]>(
    `/response-time/trends?timeframe=${timeframe}`
  );
};

/**
 * Get applications that have exceeded average response time
 */
export const getApplicationsExceedingAverage =
  async (): Promise<ApplicationExceedingAverage[]> => {
    return apiClient.fetch<ApplicationExceedingAverage[]>(
      "/response-time/pending-exceeding-average"
    );
  };

/**
 * Manually enter response date for a job
 */
export const updateResponseDate = async (
  jobId: string,
  responseDate: string
): Promise<{ success: boolean; message: string }> => {
  return apiClient.fetch(`/response-time/manual-entry/${jobId}`, {
    method: "POST",
    body: JSON.stringify({ responseDate }),
  });
};

/**
 * Get days since submission for a specific job
 */
export const getDaysSinceSubmission = async (
  jobId: string
): Promise<{ jobId: string; daysSince: number | null }> => {
  return apiClient.fetch(`/response-time/days-since/${jobId}`);
};

