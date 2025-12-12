// lib/blsBenchmarks.api.ts

import { apiClient } from './api';

export interface BLSBenchmarkData {
  socCode: string;
  socTitle: string;
  metroArea: string | null;
  dataYear: number;
  percentiles: {
    p25: number;
    p50: number;
    p75: number;
    p90?: number;
  };
  employmentCount?: number;
  currency: string;
  lastUpdated: string;
  disclaimer: string;
  cached: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/**
 * Get BLS salary benchmarks for a specific job opportunity
 */
export const getBLSBenchmarksForJob = async (
  jobId: string
): Promise<ApiResponse<BLSBenchmarkData>> => {
  try {
    const response = await apiClient.fetch<ApiResponse<BLSBenchmarkData>>(`/bls-benchmarks/job/${jobId}`, {
      method: 'GET',
    });

    return response;
  } catch (error: any) {
    console.error('[BLS API] Error fetching benchmarks for job:', error);
    return {
      success: false,
      error: error.message || 'Failed to fetch salary benchmarks',
    };
  }
};

/**
 * Manual lookup of BLS salary benchmarks by job title and location
 */
export const lookupBLSBenchmarks = async (
  jobTitle: string,
  city?: string,
  state?: string
): Promise<ApiResponse<BLSBenchmarkData>> => {
  try {
    const response = await apiClient.fetch<ApiResponse<BLSBenchmarkData>>('/bls-benchmarks/lookup', {
      method: 'POST',
      body: JSON.stringify({ jobTitle, city, state }),
    });

    return response;
  } catch (error: any) {
    console.error('[BLS API] Error in manual lookup:', error);
    return {
      success: false,
      error: error.message || 'Failed to fetch salary benchmarks',
    };
  }
};
