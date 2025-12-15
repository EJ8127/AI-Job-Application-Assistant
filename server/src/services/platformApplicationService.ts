/**
 * Enhanced Email Analysis Service with Multi-Platform Support
 * 
 * Extends the existing email analysis to:
 * 1. Detect which platform the email is from
 * 2. Extract job details automatically
 * 3. Create job opportunities from platform emails
 * 4. Detect and handle duplicates
 */

import { prisma } from "../db";
import { analyzeEmail } from "./emailAnalysisService";
import {
  detectPlatform,
  extractJobDataFromEmail,
  processEmailForPlatformApplication,
} from "./platformDetectionService";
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
  extractedData: any,
  applicationDate: Date
): Promise<any> {
  return prisma.jobOpportunity.create({
    data: {
      userId,
      title: extractedData.title || "Untitled Position",
      company: extractedData.company,
      location: extractedData.location,
      industry: "Technology", // Default, user can update
      jobType: "Full-time", // Default, user can update
      application_platform: platform,
      platform_job_id: extractedData.platformJobId,
      platform_application_url: extractedData.applicationUrl,
      external_tracking_id: extractedData.externalTrackingId,
      platform_data: extractedData.platformSpecificData as any,
      application_date: applicationDate,
      application_timestamp: applicationDate,
      currentStatus: "applied",
      personalNotes: `Automatically imported from ${platform} email`,
    },
  });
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
      application_detected: null, // Not yet checked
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

    // Only suggest if we have at least company name
    if (extractedData && extractedData.company) {
      suggestions.push({
        emailId: email.id,
        subject: email.subject,
        sender: email.sender,
        receivedAt: email.receivedAt,
        platform: email.platform_detected,
        extractedData,
        confidence: email.confidence ? parseFloat(email.confidence.toString()) : 0,
      });
    }
  }

  return suggestions;
}

/**
 * Manually import a job from an email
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
  }
): Promise<{ jobId: string; isDuplicate: boolean }> {
  const email = await prisma.trackedEmail.findUnique({
    where: { id: emailId },
  });

  if (!email) {
    throw new Error("Email not found");
  }

  const extractedData = email.extracted_job_data as any;

  const jobData = {
    userId,
    title: overrides?.title || extractedData?.title || "Untitled Position",
    company: overrides?.company || extractedData?.company || "Unknown Company",
    location: overrides?.location || extractedData?.location,
    industry: overrides?.industry || "Technology",
    jobType: overrides?.jobType || "Full-time",
    application_platform: email.platform_detected || "email",
    platform_job_id: extractedData?.platformJobId,
    platform_application_url: extractedData?.applicationUrl,
    external_tracking_id: extractedData?.externalTrackingId,
    platform_data: extractedData?.platformSpecificData as any,
    application_date: email.receivedAt,
    application_timestamp: email.receivedAt,
    currentStatus: "applied" as const,
    personalNotes: `Manually imported from ${email.platform_detected || "email"}`,
  };

  const newJob = await prisma.jobOpportunity.create({ data: jobData });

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
