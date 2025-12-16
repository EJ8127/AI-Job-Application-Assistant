/**
 * Platform Application Service
 *
 * Handles:
 * 1. Detect which platform the email is from
 * 2. Extract job details automatically
 * 3. Create job opportunities from platform emails
 * 4. Detect and handle duplicates
 */

import { prisma } from "../db";
import { processEmailForPlatformApplication } from "./platformDetectionService";
import {
  findPotentialDuplicates,
  autoDetectAndMarkDuplicates,
} from "./applicationDeduplicationService";

export interface PlatformApplicationResult {
  emailId: string;
  platform: string | null;
  isApplicationEmail: boolean;
  jobCreated: boolean;
  jobId: string | null;
  isDuplicate: boolean;
  duplicateOfJobId: string | null;
  extractedData: any;
}

/**
 * Process a tracked email for platform application import
 */
export async function processEmailForApplicationImport(
  emailId: string,
  userId: string
): Promise<PlatformApplicationResult> {
  // Get the email
  const email = await prisma.trackedEmail.findUnique({
    where: { id: emailId },
  });

  if (!email) {
    throw new Error("Email not found");
  }

  // Process email for platform detection and extraction
  const { detection, extractedData } =
    await processEmailForPlatformApplication(
      emailId,
      email.sender,
      email.subject,
      email.snippet || "",
      email.bodyPreview || undefined
    );

  // If not an application email, return early
  if (!detection.isApplicationEmail || !detection.platform) {
    return {
      emailId,
      platform: detection.platform,
      isApplicationEmail: detection.isApplicationEmail,
      jobCreated: false,
      jobId: null,
      isDuplicate: false,
      duplicateOfJobId: null,
      extractedData: null,
    };
  }

  // Check if we already created a job from this email
  if (email.jobOpportunityId) {
    return {
      emailId,
      platform: detection.platform,
      isApplicationEmail: true,
      jobCreated: false,
      jobId: email.jobOpportunityId,
      isDuplicate: false,
      duplicateOfJobId: null,
      extractedData,
    };
  }

  // Create job opportunity from extracted data
  if (extractedData && extractedData.company) {
    const newJob = await createJobFromPlatformEmail(
      userId,
      detection.platform,
      extractedData,
      email.receivedAt
    );

    // Link email to job
    await prisma.trackedEmail.update({
      where: { id: emailId },
      data: { jobOpportunityId: newJob.id },
    });

    // Check for duplicates
    const potentialDuplicates = await findPotentialDuplicates(newJob.id, userId);
    let isDuplicate = false;
    let duplicateOfJobId: string | null = null;

    if (potentialDuplicates.length > 0) {
      // Auto-mark as duplicate if confidence is very high
      const highestMatch = potentialDuplicates[0];
      if (highestMatch.confidenceScore >= 0.9) {
        await prisma.jobOpportunity.update({
          where: { id: newJob.id },
          data: {
            is_duplicate: true,
            master_job_id: highestMatch.masterJobId,
          },
        });
        isDuplicate = true;
        duplicateOfJobId = highestMatch.masterJobId;
      }
    }

    return {
      emailId,
      platform: detection.platform,
      isApplicationEmail: true,
      jobCreated: true,
      jobId: newJob.id,
      isDuplicate,
      duplicateOfJobId,
      extractedData,
    };
  }

  return {
    emailId,
    platform: detection.platform,
    isApplicationEmail: true,
    jobCreated: false,
    jobId: null,
    isDuplicate: false,
    duplicateOfJobId: null,
    extractedData,
  };
}

/**
 * Create a job opportunity from platform email data
 */
async function createJobFromPlatformEmail(
  userId: string,
  platform: string,
  extractedData: {
    title: string | null;
    company: string | null;
    location: string | null;
    platformJobId: string | null;
    applicationUrl: string | null;
    platformSpecificData: Record<string, unknown>;
  },
  applicationDate: Date
) {
  const newJob = await prisma.jobOpportunity.create({
    data: {
      userId,
      title: extractedData.title || "Untitled Position",
      company: extractedData.company || "Unknown Company",
      location: extractedData.location,
      industry: "Technology", // Default, user can update
      jobType: "Full-time", // Default, user can update
      application_platform: platform,
      platform_job_id: extractedData.platformJobId,
      platform_application_url: extractedData.applicationUrl,
      platform_data: extractedData.platformSpecificData as object,
      application_date: applicationDate,
      currentStatus: "applied",
      personalNotes: `Automatically imported from ${platform} email`,
    },
  });

  // Create ApplicationHistory entry for the "applied" status
  await prisma.applicationHistory.create({
    data: {
      jobId: newJob.id,
      status: "applied",
      timestamp: applicationDate,
    },
  });

  return newJob;
}

/**
 * Batch process unanalyzed emails for platform applications
 */
export async function batchProcessPlatformEmails(
  userId: string,
  limit: number = 20
): Promise<{
  processed: number;
  imported: number;
  duplicates: number;
  results: PlatformApplicationResult[];
}> {
  // Get Gmail integration
  const integration = await prisma.gmailIntegration.findUnique({
    where: { userId },
  });

  if (!integration) {
    throw new Error("Gmail integration not found");
  }

  // Get unprocessed emails that haven't been checked for platform applications
  const unprocessedEmails = await prisma.trackedEmail.findMany({
    where: {
      gmailIntegrationId: integration.id,
      application_detected: false, // Not yet checked
    },
    take: limit,
    orderBy: { receivedAt: "desc" },
  });

  const results: PlatformApplicationResult[] = [];
  let imported = 0;
  let duplicates = 0;

  for (const email of unprocessedEmails) {
    try {
      const result = await processEmailForApplicationImport(email.id, userId);
      results.push(result);

      if (result.jobCreated) imported++;
      if (result.isDuplicate) duplicates++;
    } catch (error) {
      console.error(`Error processing email ${email.id}:`, error);
    }
  }

  return {
    processed: unprocessedEmails.length,
    imported,
    duplicates,
    results,
  };
}

/**
 * Get application import suggestions (emails that could be imported)
 */
export async function getApplicationImportSuggestions(
  userId: string,
  limit: number = 10
): Promise<
  Array<{
    emailId: string;
    subject: string;
    sender: string;
    receivedAt: Date;
    platform: string | null;
    extractedData: any;
    confidence: number;
  }>
> {
  const integration = await prisma.gmailIntegration.findUnique({
    where: { userId },
  });

  if (!integration) return [];

  // Get emails that look like applications but haven't created jobs yet
  const candidateEmails = await prisma.trackedEmail.findMany({
    where: {
      gmailIntegrationId: integration.id,
      application_detected: true,
      jobOpportunityId: null, // Not yet linked to a job
    },
    take: limit,
    orderBy: { receivedAt: "desc" },
  });

  const suggestions = [];

  for (const email of candidateEmails) {
    const extractedData = email.extracted_job_data as any;

    // Show suggestion if we have company OR title (don't require both)
    // Also show if we at least detected it as an application even without extraction
    if (extractedData && (extractedData.company || extractedData.title)) {
      suggestions.push({
        emailId: email.id,
        subject: email.subject,
        sender: email.sender,
        receivedAt: email.receivedAt,
        platform: email.platform_detected,
        extractedData,
        confidence: email.confidence ? parseFloat(email.confidence.toString()) : 0,
      });
    } else {
      // Still show the email as a suggestion, just with empty extracted data
      suggestions.push({
        emailId: email.id,
        subject: email.subject,
        sender: email.sender,
        receivedAt: email.receivedAt,
        platform: email.platform_detected,
        extractedData: extractedData || { title: null, company: null },
        confidence: email.confidence ? parseFloat(email.confidence.toString()) : 0,
      });
    }
  }

  return suggestions;
}

/**
 * Manually import a job from an email with optional platform override
 */
export async function manuallyImportJobFromEmail(
  emailId: string,
  userId: string,
  overrides?: {
    title?: string;
    company?: string;
    location?: string;
    industry?: string;
    jobType?: string;
    platform?: string; // Allow manual platform selection
  }
): Promise<{ jobId: string; isDuplicate: boolean }> {
  const email = await prisma.trackedEmail.findUnique({
    where: { id: emailId },
  });

  if (!email) {
    throw new Error("Email not found");
  }

  const extractedData = email.extracted_job_data as Record<string, unknown> | null;
  const platform = overrides?.platform || email.platform_detected || "other";

  const jobData = {
    userId,
    title: overrides?.title || (extractedData?.title as string) || "Untitled Position",
    company: overrides?.company || (extractedData?.company as string) || "Unknown Company",
    location: overrides?.location || (extractedData?.location as string) || null,
    industry: overrides?.industry || "Technology",
    jobType: overrides?.jobType || "Full-time",
    application_platform: platform,
    platform_job_id: (extractedData?.platformJobId as string) || null,
    platform_application_url: (extractedData?.applicationUrl as string) || null,
    platform_data: (extractedData?.platformSpecificData as object) || null,
    application_date: email.receivedAt,
    currentStatus: "applied" as const,
    personalNotes: `Imported from ${platform} email`,
  };

  const newJob = await prisma.jobOpportunity.create({ data: jobData });

  // Create ApplicationHistory entry for the "applied" status
  await prisma.applicationHistory.create({
    data: {
      jobId: newJob.id,
      status: "applied",
      timestamp: email.receivedAt,
    },
  });

  // Link email to job
  await prisma.trackedEmail.update({
    where: { id: emailId },
    data: { jobOpportunityId: newJob.id },
  });

  // Check for duplicates
  const duplicates = await autoDetectAndMarkDuplicates(newJob.id, userId);

  return {
    jobId: newJob.id,
    isDuplicate: duplicates.length > 0,
  };
}

/**
 * Get platform statistics for user
 */
export async function getUserPlatformApplicationStats(userId: string): Promise<{
  totalApplications: number;
  byPlatform: Record<string, number>;
  duplicatesFound: number;
  unlinkedEmails: number;
}> {
  const jobs = await prisma.jobOpportunity.findMany({
    where: { userId },
    select: {
      application_platform: true,
      is_duplicate: true,
    },
  });

  const byPlatform: Record<string, number> = {};
  let duplicatesFound = 0;

  jobs.forEach((job: { application_platform: string | null; is_duplicate: boolean }) => {
    if (job.application_platform) {
      byPlatform[job.application_platform] =
        (byPlatform[job.application_platform] || 0) + 1;
    }
    if (job.is_duplicate) {
      duplicatesFound++;
    }
  });

  const integration = await prisma.gmailIntegration.findUnique({
    where: { userId },
  });

  let unlinkedEmails = 0;
  if (integration) {
    unlinkedEmails = await prisma.trackedEmail.count({
      where: {
        gmailIntegrationId: integration.id,
        application_detected: true,
        jobOpportunityId: null,
      },
    });
  }

  return {
    totalApplications: jobs.length,
    byPlatform,
    duplicatesFound,
    unlinkedEmails,
  };
}

/**
 * Create a job application directly (manual entry without email)
 */
export async function createManualApplication(
  userId: string,
  data: {
    title: string;
    company: string;
    location?: string;
    industry?: string;
    jobType?: string;
    platform: string;
    postingUrl?: string;
    applicationDate?: Date;
    description?: string;
    personalNotes?: string;
  }
): Promise<{ jobId: string; isDuplicate: boolean; duplicateOfJobId: string | null }> {
  const jobData = {
    userId,
    title: data.title,
    company: data.company,
    location: data.location || null,
    industry: data.industry || "Technology",
    jobType: data.jobType || "Full-time",
    application_platform: data.platform,
    postingUrl: data.postingUrl || null,
    application_date: data.applicationDate || new Date(),
    description: data.description || null,
    personalNotes: data.personalNotes || `Added via ${data.platform}`,
    currentStatus: "applied" as const,
  };

  const newJob = await prisma.jobOpportunity.create({ data: jobData });

  // Create ApplicationHistory entry for the "applied" status
  await prisma.applicationHistory.create({
    data: {
      jobId: newJob.id,
      status: "applied",
      timestamp: data.applicationDate || new Date(),
    },
  });

  // Check for duplicates
  const duplicates = await findPotentialDuplicates(newJob.id, userId);
  let isDuplicate = false;
  let duplicateOfJobId: string | null = null;

  if (duplicates.length > 0 && duplicates[0].confidenceScore >= 0.9) {
    await prisma.jobOpportunity.update({
      where: { id: newJob.id },
      data: {
        is_duplicate: true,
        master_job_id: duplicates[0].masterJobId,
      },
    });
    isDuplicate = true;
    duplicateOfJobId = duplicates[0].masterJobId;
  }

  return {
    jobId: newJob.id,
    isDuplicate,
    duplicateOfJobId,
  };
}

/**
 * Get all applications with platform info for export
 */
export async function getApplicationsForExport(userId: string): Promise<{
  applications: Array<{
    id: string;
    title: string;
    company: string;
    location: string | null;
    platform: string | null;
    status: string | null;
    applicationDate: Date | null;
    industry: string;
    jobType: string;
    postingUrl: string | null;
    isDuplicate: boolean;
    createdAt: Date | null;
  }>;
  exportedAt: Date;
}> {
  const jobs = await prisma.jobOpportunity.findMany({
    where: { userId },
    select: {
      id: true,
      title: true,
      company: true,
      location: true,
      application_platform: true,
      currentStatus: true,
      application_date: true,
      industry: true,
      jobType: true,
      postingUrl: true,
      is_duplicate: true,
      createdAt: true,
    },
    orderBy: { application_date: "desc" },
  });

  return {
    applications: jobs.map((job) => ({
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      platform: job.application_platform,
      status: job.currentStatus,
      applicationDate: job.application_date,
      industry: job.industry,
      jobType: job.jobType,
      postingUrl: job.postingUrl,
      isDuplicate: job.is_duplicate,
      createdAt: job.createdAt,
    })),
    exportedAt: new Date(),
  };
}

/**
 * Identify gaps in application history
 * Returns periods where user had no applications and suggests platforms to check
 */
export async function identifyApplicationGaps(userId: string): Promise<{
  gaps: Array<{
    startDate: Date;
    endDate: Date;
    daysMissing: number;
    suggestion: string;
  }>;
  platformsWithoutRecentActivity: string[];
  averageApplicationsPerWeek: number;
  totalApplications: number;
}> {
  const jobs = await prisma.jobOpportunity.findMany({
    where: {
      userId,
      application_date: { not: null },
    },
    select: {
      application_date: true,
      application_platform: true,
    },
    orderBy: { application_date: "asc" },
  });

  const gaps: Array<{
    startDate: Date;
    endDate: Date;
    daysMissing: number;
    suggestion: string;
  }> = [];

  // Calculate gaps (periods > 7 days without applications)
  const GAP_THRESHOLD_DAYS = 7;
  for (let i = 1; i < jobs.length; i++) {
    const prevDate = jobs[i - 1].application_date;
    const currDate = jobs[i].application_date;
    if (prevDate && currDate) {
      const daysDiff = Math.floor(
        (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysDiff > GAP_THRESHOLD_DAYS) {
        gaps.push({
          startDate: prevDate,
          endDate: currDate,
          daysMissing: daysDiff,
          suggestion: `No applications logged for ${daysDiff} days. Check your email for any applications you may have forgotten to log.`,
        });
      }
    }
  }

  // Find platforms without recent activity (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const recentPlatforms = new Set(
    jobs
      .filter((j) => j.application_date && j.application_date >= thirtyDaysAgo)
      .map((j) => j.application_platform)
      .filter(Boolean)
  );

  const allPlatforms = new Set(
    jobs.map((j) => j.application_platform).filter(Boolean)
  );

  const platformsWithoutRecentActivity = Array.from(allPlatforms).filter(
    (p) => !recentPlatforms.has(p)
  ) as string[];

  // Calculate average applications per week
  let averageApplicationsPerWeek = 0;
  if (jobs.length > 0) {
    const firstDate = jobs[0].application_date;
    const lastDate = jobs[jobs.length - 1].application_date;
    if (firstDate && lastDate) {
      const totalWeeks = Math.max(
        1,
        (lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24 * 7)
      );
      averageApplicationsPerWeek = Math.round((jobs.length / totalWeeks) * 10) / 10;
    }
  }

  return {
    gaps,
    platformsWithoutRecentActivity,
    averageApplicationsPerWeek,
    totalApplications: jobs.length,
  };
}

/**
 * Get all applications grouped by platform with status breakdown
 */
export async function getApplicationsByPlatform(userId: string): Promise<{
  platforms: Array<{
    platform: string;
    total: number;
    byStatus: Record<string, number>;
    recentApplications: Array<{
      id: string;
      title: string;
      company: string;
      status: string | null;
      applicationDate: Date | null;
    }>;
  }>;
}> {
  const jobs = await prisma.jobOpportunity.findMany({
    where: { userId },
    select: {
      id: true,
      title: true,
      company: true,
      application_platform: true,
      currentStatus: true,
      application_date: true,
    },
    orderBy: { application_date: "desc" },
  });

  const platformMap = new Map<
    string,
    {
      total: number;
      byStatus: Record<string, number>;
      recentApplications: Array<{
        id: string;
        title: string;
        company: string;
        status: string | null;
        applicationDate: Date | null;
      }>;
    }
  >();

  jobs.forEach((job) => {
    const platform = job.application_platform || "unknown";
    if (!platformMap.has(platform)) {
      platformMap.set(platform, {
        total: 0,
        byStatus: {},
        recentApplications: [],
      });
    }

    const platformData = platformMap.get(platform)!;
    platformData.total++;

    const status = job.currentStatus || "unknown";
    platformData.byStatus[status] = (platformData.byStatus[status] || 0) + 1;

    // Keep only 5 most recent per platform
    if (platformData.recentApplications.length < 5) {
      platformData.recentApplications.push({
        id: job.id,
        title: job.title,
        company: job.company,
        status: job.currentStatus,
        applicationDate: job.application_date,
      });
    }
  });

  return {
    platforms: Array.from(platformMap.entries()).map(([platform, data]) => ({
      platform,
      ...data,
    })),
  };
}
