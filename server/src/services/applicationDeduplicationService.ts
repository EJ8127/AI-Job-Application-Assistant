/**
 * Application Deduplication Service
 * 
 * Detects and merges duplicate job applications that were submitted
 * through different platforms (e.g., same job on LinkedIn and company site).
 */

import { prisma } from "../db";
import { Prisma } from "@prisma/client";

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

/**
 * Find potential duplicates for a job
 */
export async function findPotentialDuplicates(
  jobId: string,
  userId: string
): Promise<DuplicateMatch[]> {
  // Get the job to check
  const job = await prisma.jobOpportunity.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      title: true,
      company: true,
      location: true,
      platform_job_id: true,
      application_platform: true,
    },
  });

  if (!job) return [];

  // Get all other jobs for this user
  const otherJobs = await prisma.jobOpportunity.findMany({
    where: {
      userId,
      id: { not: jobId },
      is_duplicate: false, // Don't match against already-marked duplicates
    },
    select: {
      id: true,
      title: true,
      company: true,
      location: true,
      platform_job_id: true,
      application_platform: true,
    },
  });

  const matches: DuplicateMatch[] = [];

  for (const otherJob of otherJobs) {
    const match = calculateDuplicateMatch(job, otherJob);
    if (match.confidenceScore >= 0.7) {
      // 70% threshold
      matches.push(match);
    }
  }

  // Sort by confidence score (highest first)
  matches.sort((a, b) => b.confidenceScore - a.confidenceScore);

  return matches;
}

/**
 * Calculate similarity between two jobs
 */
function calculateDuplicateMatch(job1: any, job2: any): DuplicateMatch {
  const matchedFields = {
    title: false,
    company: false,
    location: false,
    platformJobId: false,
  };

  let score = 0;
  const reasons: string[] = [];

  // Check company name (most important - 40% weight)
  if (job1.company && job2.company) {
    const companySimilarity = stringSimilarity(
      job1.company.toLowerCase(),
      job2.company.toLowerCase()
    );
    if (companySimilarity > 0.8) {
      matchedFields.company = true;
      score += 0.4;
      reasons.push("Same company");
    }
  }

  // Check job title (30% weight)
  if (job1.title && job2.title) {
    const titleSimilarity = stringSimilarity(
      job1.title.toLowerCase(),
      job2.title.toLowerCase()
    );
    if (titleSimilarity > 0.75) {
      matchedFields.title = true;
      score += 0.3;
      reasons.push("Similar title");
    }
  }

  // Check location (20% weight)
  if (job1.location && job2.location) {
    const locationSimilarity = stringSimilarity(
      job1.location.toLowerCase(),
      job2.location.toLowerCase()
    );
    if (locationSimilarity > 0.8) {
      matchedFields.location = true;
      score += 0.2;
      reasons.push("Same location");
    }
  }

  // Check platform job ID (10% weight - bonus if available)
  if (job1.platform_job_id && job2.platform_job_id) {
    if (job1.platform_job_id === job2.platform_job_id) {
      matchedFields.platformJobId = true;
      score += 0.1;
      reasons.push("Same platform job ID");
    }
  }

  // Different platforms increase confidence (bonus)
  if (
    job1.application_platform &&
    job2.application_platform &&
    job1.application_platform !== job2.application_platform
  ) {
    score *= 1.1; // 10% bonus for different platforms
    reasons.push(
      `Applied via different platforms (${job1.application_platform} & ${job2.application_platform})`
    );
  }

  return {
    masterJobId: job1.id,
    duplicateJobId: job2.id,
    confidenceScore: Math.min(score, 1.0),
    matchedFields,
    reason: reasons.join(", "),
  };
}

/**
 * Calculate string similarity (Levenshtein-based)
 */
function stringSimilarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;

  if (longer.length === 0) return 1.0;

  const distance = levenshteinDistance(longer, shorter);
  return (longer.length - distance) / longer.length;
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[str2.length][str1.length];
}

/**
 * Mark a job as a duplicate
 */
export async function markAsDuplicate(
  duplicateJobId: string,
  masterJobId: string,
  matchedFields: DuplicateMatch["matchedFields"],
  confidenceScore: number,
  method: "automatic" | "manual" | "user_confirmed" = "automatic"
): Promise<void> {
  await prisma.$transaction([
    // Mark the duplicate job
    prisma.jobOpportunity.update({
      where: { id: duplicateJobId },
      data: {
        is_duplicate: true,
        master_job_id: masterJobId,
      },
    }),

    // Log the deduplication
    prisma.application_deduplication_log.create({
      data: {
        master_job_id: masterJobId,
        duplicate_job_id: duplicateJobId,
        confidence_score: confidenceScore,
        matched_fields: matchedFields as any,
        deduplication_method: method,
      },
    }),
  ]);
}

/**
 * Unmark a job as duplicate (if user disagrees)
 */
export async function unmarkDuplicate(duplicateJobId: string): Promise<void> {
  const job = await prisma.jobOpportunity.findUnique({
    where: { id: duplicateJobId },
    select: { master_job_id: true },
  });

  if (!job?.master_job_id) return;

  await prisma.$transaction([
    // Unmark the job
    prisma.jobOpportunity.update({
      where: { id: duplicateJobId },
      data: {
        is_duplicate: false,
        master_job_id: null,
      },
    }),

    // Remove deduplication log entry
    prisma.application_deduplication_log.deleteMany({
      where: {
        duplicate_job_id: duplicateJobId,
        master_job_id: job.master_job_id,
      },
    }),
  ]);
}

/**
 * Auto-detect and mark duplicates for a specific job
 */
export async function autoDetectAndMarkDuplicates(
  jobId: string,
  userId: string
): Promise<DuplicateMatch[]> {
  const potentialDuplicates = await findPotentialDuplicates(jobId, userId);

  const markedDuplicates: DuplicateMatch[] = [];

  for (const match of potentialDuplicates) {
    // Only auto-mark if confidence is very high (>= 90%)
    if (match.confidenceScore >= 0.9) {
      await markAsDuplicate(
        match.duplicateJobId,
        match.masterJobId,
        match.matchedFields,
        match.confidenceScore,
        "automatic"
      );
      markedDuplicates.push(match);
    }
  }

  return markedDuplicates;
}

/**
 * Get all duplicates for a master job
 */
export async function getDuplicatesForJob(
  masterJobId: string
): Promise<any[]> {
  return prisma.jobOpportunity.findMany({
    where: {
      master_job_id: masterJobId,
      is_duplicate: true,
    },
    include: {
      applicationHistory: {
        orderBy: { timestamp: "desc" },
        take: 1,
      },
    },
  });
}

/**
 * Get consolidated view of a job with all its duplicates
 */
export async function getConsolidatedJobView(jobId: string): Promise<{
  master: any;
  duplicates: any[];
  platforms: string[];
  totalApplications: number;
}> {
  const masterJob = await prisma.jobOpportunity.findUnique({
    where: { id: jobId },
    include: {
      applicationHistory: true,
      trackedEmails: true,
    },
  });

  if (!masterJob) {
    throw new Error("Job not found");
  }

  const duplicates = await getDuplicatesForJob(jobId);

  // Collect all platforms
  const platforms = new Set<string>();
  if (masterJob.application_platform) {
    platforms.add(masterJob.application_platform);
  }
  duplicates.forEach((dup) => {
    if (dup.application_platform) {
      platforms.add(dup.application_platform);
    }
  });

  return {
    master: masterJob,
    duplicates,
    platforms: Array.from(platforms),
    totalApplications: duplicates.length + 1,
  };
}

/**
 * Scan all user's jobs for potential duplicates
 */
export async function scanAllJobsForDuplicates(
  userId: string
): Promise<{
  totalScanned: number;
  duplicatesFound: number;
  matches: DuplicateMatch[];
}> {
  const jobs = await prisma.jobOpportunity.findMany({
    where: {
      userId,
      is_duplicate: false,
    },
    select: { id: true },
  });

  let totalDuplicatesFound = 0;
  const allMatches: DuplicateMatch[] = [];

  for (const job of jobs) {
    const matches = await findPotentialDuplicates(job.id, userId);
    if (matches.length > 0) {
      totalDuplicatesFound += matches.length;
      allMatches.push(...matches);
    }
  }

  // Remove duplicate matches (A->B and B->A)
  const uniqueMatches = deduplicateMatches(allMatches);

  return {
    totalScanned: jobs.length,
    duplicatesFound: totalDuplicatesFound,
    matches: uniqueMatches,
  };
}

/**
 * Remove bidirectional duplicate matches
 */
function deduplicateMatches(matches: DuplicateMatch[]): DuplicateMatch[] {
  const seen = new Set<string>();
  const unique: DuplicateMatch[] = [];

  for (const match of matches) {
    const key1 = `${match.masterJobId}-${match.duplicateJobId}`;
    const key2 = `${match.duplicateJobId}-${match.masterJobId}`;

    if (!seen.has(key1) && !seen.has(key2)) {
      seen.add(key1);
      unique.push(match);
    }
  }

  return unique;
}
