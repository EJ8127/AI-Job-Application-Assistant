/**
 * Platform Applications API Client
 * 
 * Frontend API client for interacting with multi-platform application tracking endpoints
 */

import { apiClient } from "./api";

export interface ImportSuggestion {
  emailId: string;
  subject: string;
  sender: string;
  receivedAt: string;
  platform: string | null;
  extractedData: {
    title: string | null;
    company: string | null;
    location: string | null;
    platformJobId: string | null;
    applicationUrl: string | null;
    externalTrackingId: string | null;
  };
  confidence: number;
}

export interface PlatformStats {
  applications: {
    totalApplications: number;
    byPlatform: Record<string, number>;
    duplicatesFound: number;
    unlinkedEmails: number;
  };
  emailDetections: Record<string, number>;
}

export interface DuplicateMatch {
  masterJobId: string;
  duplicateJobId: string;
  confidenceScore: number;
  matchedFields: {
    title: boolean;
    company: boolean;
    location: boolean;
    platformJobId: boolean;
  };
  reason: string;
}

export interface ImportResult {
  emailId: string;
  platform: string | null;
  isApplicationEmail: boolean;
  jobCreated: boolean;
  jobId: string | null;
  isDuplicate: boolean;
  duplicateOfJobId: string | null;
  extractedData: any;
}

export interface ConsolidatedJob {
  master: any;
  duplicates: any[];
  platforms: string[];
  totalApplications: number;
}

// ============================================================================
// APPLICATION IMPORT
// ============================================================================

/**
 * Import a single application from an email
 */
export async function importApplicationFromEmail(
  emailId: string
): Promise<ImportResult> {
  const response = await apiClient.fetch(
    `/platform-applications/import/${emailId}`,
    {
      method: "POST",
    }
  ) as { success: boolean; result: ImportResult };
  return response.result;
}

/**
 * Batch import multiple applications
 */
export async function batchImportApplications(
  limit: number = 20
): Promise<{
  processed: number;
  imported: number;
  duplicates: number;
  results: ImportResult[];
}> {
  const response = await apiClient.fetch("/platform-applications/batch-import", {
    method: "POST",
    body: JSON.stringify({ limit }),
  }) as {
    success: boolean;
    processed: number;
    imported: number;
    duplicates: number;
    results: ImportResult[];
  };
  return {
    processed: response.processed,
    imported: response.imported,
    duplicates: response.duplicates,
    results: response.results,
  };
}

/**
 * Get suggestions for applications to import
 */
export async function getImportSuggestions(
  limit: number = 10
): Promise<ImportSuggestion[]> {
  const response = await apiClient.fetch(
    `/platform-applications/suggestions?limit=${limit}`,
    {
      method: "GET",
    }
  ) as { success: boolean; suggestions: ImportSuggestion[] };
  return response.suggestions;
}

/**
 * Manually import an application with custom data
 */
export async function manualImportApplication(
  emailId: string,
  overrides: {
    title?: string;
    company?: string;
    location?: string;
    industry?: string;
    jobType?: string;
  }
): Promise<{ jobId: string; isDuplicate: boolean }> {
  const response = await apiClient.fetch(`/platform-applications/manual-import/${emailId}`, {
    method: "POST",
    body: JSON.stringify(overrides),
  }) as { success: boolean; jobId: string; isDuplicate: boolean };
  return {
    jobId: response.jobId,
    isDuplicate: response.isDuplicate,
  };
}

/**
 * Get platform statistics
 */
export async function getPlatformStats(): Promise<PlatformStats> {
  return await apiClient.fetch("/platform-applications/stats", {
    method: "GET",
  }) as PlatformStats;
}

// ============================================================================
// DUPLICATE DETECTION & MANAGEMENT
// ============================================================================

/**
 * Find potential duplicates for a job
 */
export async function findJobDuplicates(
  jobId: string
): Promise<DuplicateMatch[]> {
  const response = await apiClient.fetch(
    `/platform-applications/duplicates/${jobId}`,
    {
      method: "GET",
    }
  ) as { success: boolean; duplicates: DuplicateMatch[] };
  return response.duplicates;
}

/**
 * Mark a job as duplicate of another
 */
export async function markJobAsDuplicate(
  duplicateJobId: string,
  masterJobId: string,
  matchedFields: DuplicateMatch["matchedFields"],
  confidenceScore: number
): Promise<void> {
  await apiClient.fetch("/platform-applications/duplicates/mark", {
    method: "POST",
    body: JSON.stringify({
      duplicateJobId,
      masterJobId,
      matchedFields,
      confidenceScore,
    }),
  });
}

/**
 * Unmark a job as duplicate
 */
export async function unmarkJobAsDuplicate(jobId: string): Promise<void> {
  await apiClient.fetch(`/platform-applications/duplicates/unmark/${jobId}`, {
    method: "POST",
  });
}

/**
 * Get consolidated view of a job with all duplicates
 */
export async function getConsolidatedJob(
  jobId: string
): Promise<ConsolidatedJob> {
  const response = await apiClient.fetch(`/platform-applications/consolidated/${jobId}`, {
    method: "GET",
  }) as { success: boolean; master: any; duplicates: any[]; platforms: string[]; totalApplications: number };
  return {
    master: response.master,
    duplicates: response.duplicates,
    platforms: response.platforms,
    totalApplications: response.totalApplications,
  };
}

/**
 * Scan all jobs for potential duplicates
 */
export async function scanAllJobsForDuplicates(): Promise<{
  totalScanned: number;
  duplicatesFound: number;
  matches: DuplicateMatch[];
}> {
  const response = await apiClient.fetch("/platform-applications/scan-duplicates", {
    method: "POST",
  }) as {
    success: boolean;
    totalScanned: number;
    duplicatesFound: number;
    matches: DuplicateMatch[];
  };
  return {
    totalScanned: response.totalScanned,
    duplicatesFound: response.duplicatesFound,
    matches: response.matches,
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get platform display name
 */
export function getPlatformName(platform: string): string {
  const names: Record<string, string> = {
    linkedin: "LinkedIn",
    indeed: "Indeed",
    glassdoor: "Glassdoor",
    huntr: "Huntr",
    ziprecruiter: "ZipRecruiter",
    company_site: "Company Site",
  };
  return names[platform] || platform;
}

/**
 * Get platform color class
 */
export function getPlatformColor(platform: string): string {
  const colors: Record<string, string> = {
    linkedin: "bg-blue-100 text-blue-800",
    indeed: "bg-indigo-100 text-indigo-800",
    glassdoor: "bg-green-100 text-green-800",
    huntr: "bg-purple-100 text-purple-800",
    ziprecruiter: "bg-orange-100 text-orange-800",
    company_site: "bg-gray-100 text-gray-800",
  };
  return colors[platform] || "bg-gray-100 text-gray-800";
}

/**
 * Format confidence score as percentage
 */
export function formatConfidence(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

/**
 * Check if job is from a specific platform
 */
export function isFromPlatform(
  job: { application_platform?: string | null },
  platform: string
): boolean {
  return job.application_platform === platform;
}

/**
 * Get all unique platforms from jobs
 */
export function getUniquePlatforms(
  jobs: Array<{ application_platform?: string | null }>
): string[] {
  const platforms = new Set<string>();
  jobs.forEach((job) => {
    if (job.application_platform) {
      platforms.add(job.application_platform);
    }
  });
  return Array.from(platforms);
}

/**
 * Group jobs by platform
 */
export function groupJobsByPlatform(
  jobs: Array<{ application_platform?: string | null }>
): Record<string, number> {
  const grouped: Record<string, number> = {};
  jobs.forEach((job) => {
    const platform = job.application_platform || "unknown";
    grouped[platform] = (grouped[platform] || 0) + 1;
  });
  return grouped;
}