/**
 * Platform Detection Service
 * 
 * Detects which job platform an email is from based on sender, subject, and body patterns.
 * Supports: LinkedIn, Indeed, Glassdoor, Huntr, ZipRecruiter, and generic company sites.
 */

import { prisma } from "../db";

export interface PlatformDetectionResult {
  platform: string | null;
  confidence: number; // 0.0 to 1.0
  matchedPatterns: string[];
  isApplicationEmail: boolean;
}

export interface ExtractedJobData {
  title: string | null;
  company: string | null;
  location: string | null;
  platformJobId: string | null;
  applicationUrl: string | null;
  externalTrackingId: string | null;
  platformSpecificData: Record<string, any>;
}

/**
 * Platform-specific regex patterns for extracting job data
 */
const PLATFORM_EXTRACTORS: Record<
  string,
  {
    title?: RegExp;
    company?: RegExp;
    location?: RegExp;
    jobId?: RegExp;
    url?: RegExp;
    trackingId?: RegExp;
  }
> = {
  linkedin: {
    title: /(?:for|to)\s+([^at]+?)\s+(?:at|·)/i,
    company: /(?:at|to)\s+([^\n·]+?)(?:\s+·|\n|$)/i,
    location: /·\s*([^·\n]+(?:,\s*[A-Z]{2})?)/i,
    jobId: /linkedin\.com\/jobs\/view\/(\d+)/i,
    url: /https?:\/\/(?:www\.)?linkedin\.com\/jobs\/view\/\d+/i,
  },
  indeed: {
    title: /job[:\s]+([^\n]+?)(?:\s+at|\n)/i,
    company: /(?:at|with)\s+([^\n]+?)(?:\s+in|\n|$)/i,
    location: /in\s+([^,\n]+,\s*[A-Z]{2})/i,
    jobId: /indeed\.com\/viewjob\?jk=([a-zA-Z0-9]+)/i,
    url: /https?:\/\/(?:www\.)?indeed\.com\/viewjob\?jk=[a-zA-Z0-9]+/i,
  },
  glassdoor: {
    title: /position[:\s]+([^\n]+?)(?:\s+at|\n)/i,
    company: /(?:at|with)\s+([^\n]+?)(?:\n|$)/i,
    jobId: /glassdoor\.com\/job\/([a-zA-Z0-9-]+)/i,
    url: /https?:\/\/(?:www\.)?glassdoor\.com\/job\/[a-zA-Z0-9-]+/i,
  },
  huntr: {
    title: /Job submitted:\s*([^\n]+)/i,
    company: /Company:\s*([^\n]+)/i,
    location: /Location:\s*([^\n]+)/i,
    trackingId: /Job ID:\s*([a-zA-Z0-9-]+)/i,
  },
  ziprecruiter: {
    title: /Applied to:\s+([^\n]+)/i,
    company: /at\s+([^\n]+?)(?:\s+in|\n|$)/i,
    jobId: /ziprecruiter\.com\/jobs\/([a-zA-Z0-9-]+)/i,
    url: /https?:\/\/(?:www\.)?ziprecruiter\.com\/jobs\/[a-zA-Z0-9-]+/i,
  },
};

/**
 * Detect which platform an email is from
 */
export async function detectPlatform(
  sender: string,
  subject: string,
  bodyPreview: string
): Promise<PlatformDetectionResult> {
  // Get all active patterns from database
  const patterns = await prisma.platform_email_patterns.findMany({
    where: { is_active: true },
    orderBy: { priority: "asc" },
  });

  const platformScores: Map<string, number> = new Map();
  const matchedPatterns: string[] = [];

  // Check each pattern
  for (const pattern of patterns) {
    let content = "";
    switch (pattern.pattern_type) {
      case "sender":
        content = sender.toLowerCase();
        break;
      case "subject":
        content = subject.toLowerCase();
        break;
      case "body":
        content = bodyPreview.toLowerCase();
        break;
    }

    if (content.includes(pattern.pattern.toLowerCase())) {
      const currentScore = platformScores.get(pattern.platform) || 0;
      platformScores.set(pattern.platform, currentScore + pattern.priority);
      matchedPatterns.push(
        `${pattern.platform}:${pattern.pattern_type}:${pattern.pattern}`
      );
    }
  }

  // Find platform with highest score
  let detectedPlatform: string | null = null;
  let maxScore = 0;

  for (const [platform, score] of platformScores.entries()) {
    if (score > maxScore) {
      maxScore = score;
      detectedPlatform = platform;
    }
  }

  // Calculate confidence (normalize score)
  const confidence = Math.min(maxScore / 3, 1.0); // Max score of 3+ = 100% confidence

  // Check if this is an application confirmation email
  const isApplicationEmail = checkIfApplicationEmail(subject, bodyPreview);

  return {
    platform: detectedPlatform,
    confidence,
    matchedPatterns,
    isApplicationEmail,
  };
}

/**
 * Check if email is an application confirmation
 */
function checkIfApplicationEmail(subject: string, body: string): boolean {
  const applicationKeywords = [
    "application was sent",
    "application sent",
    "applied to",
    "application submitted",
    "thank you for applying",
    "we received your application",
    "application received",
    "job submitted",
    "application tracked",
  ];

  const lowerSubject = subject.toLowerCase();
  const lowerBody = body.toLowerCase();

  return applicationKeywords.some(
    (keyword) =>
      lowerSubject.includes(keyword) || lowerBody.includes(keyword)
  );
}

/**
 * Extract job details from platform email
 */
export async function extractJobDataFromEmail(
  platform: string,
  subject: string,
  bodyPreview: string,
  fullBody?: string
): Promise<ExtractedJobData> {
  const extractor = PLATFORM_EXTRACTORS[platform];
  if (!extractor) {
    return {
      title: null,
      company: null,
      location: null,
      platformJobId: null,
      applicationUrl: null,
      externalTrackingId: null,
      platformSpecificData: {},
    };
  }

  const searchText = fullBody || bodyPreview;

  // Extract each field using platform-specific regex
  const title = extractor.title
    ? searchText.match(extractor.title)?.[1]?.trim() || null
    : null;

  const company = extractor.company
    ? searchText.match(extractor.company)?.[1]?.trim() || null
    : null;

  const location = extractor.location
    ? searchText.match(extractor.location)?.[1]?.trim() || null
    : null;

  const platformJobId = extractor.jobId
    ? searchText.match(extractor.jobId)?.[1]?.trim() || null
    : null;

  const applicationUrl = extractor.url
    ? searchText.match(extractor.url)?.[0]?.trim() || null
    : null;

  const externalTrackingId = extractor.trackingId
    ? searchText.match(extractor.trackingId)?.[1]?.trim() || null
    : null;

  // Also try to extract from subject line
  const subjectTitle =
    !title && extractor.title
      ? subject.match(extractor.title)?.[1]?.trim() || null
      : null;
  const subjectCompany =
    !company && extractor.company
      ? subject.match(extractor.company)?.[1]?.trim() || null
      : null;

  return {
    title: title || subjectTitle,
    company: company || subjectCompany,
    location,
    platformJobId,
    applicationUrl,
    externalTrackingId,
    platformSpecificData: {
      extractedFrom: platform,
      hasJobId: !!platformJobId,
      hasUrl: !!applicationUrl,
    },
  };
}

/**
 * Process email and detect + extract in one operation
 */
export async function processEmailForPlatformApplication(
  emailId: string,
  sender: string,
  subject: string,
  snippet: string,
  bodyPreview?: string
): Promise<{
  detection: PlatformDetectionResult;
  extractedData: ExtractedJobData | null;
}> {
  // Detect platform
  const detection = await detectPlatform(sender, subject, bodyPreview || snippet);

  // If not an application email or no platform detected, return early
  if (!detection.isApplicationEmail || !detection.platform) {
    return { detection, extractedData: null };
  }

  // Extract job data
  const extractedData = await extractJobDataFromEmail(
    detection.platform,
    subject,
    snippet,
    bodyPreview
  );

  // Update the tracked email with detection results
  await prisma.trackedEmail.update({
    where: { id: emailId },
    data: {
      platform_detected: detection.platform,
      application_detected: detection.isApplicationEmail,
      extracted_job_data: extractedData as any,
    },
  });

  return { detection, extractedData };
}

/**
 * Add a new pattern for platform detection (admin function)
 */
export async function addPlatformPattern(
  platform: string,
  patternType: "sender" | "subject" | "body",
  pattern: string,
  priority: number = 1
): Promise<void> {
  await prisma.platform_email_patterns.create({
    data: {
      platform,
      pattern_type: patternType,
      pattern,
      priority,
      is_active: true,
    },
  });
}

/**
 * Get all detected platforms for a user
 */
export async function getUserPlatformStats(
  userId: string
): Promise<Record<string, number>> {
  const integration = await prisma.gmailIntegration.findUnique({
    where: { userId },
  });

  if (!integration) return {};

  const emails = await prisma.trackedEmail.groupBy({
    by: ["platform_detected"],
    where: {
      gmailIntegrationId: integration.id,
      application_detected: true,
      platform_detected: { not: null },
    },
    _count: {
      id: true,
    },
  });

  const stats: Record<string, number> = {};
  emails.forEach((group: { platform_detected: string | null; _count: { id: number } }) => {
    if (group.platform_detected) {
      stats[group.platform_detected] = group._count.id;
    }
  });

  return stats;
}