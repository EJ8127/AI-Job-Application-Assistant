/**
 * Platform Detection Service
 *
 * Detects which job platform an email is from based on sender, subject, and body patterns.
 * Supports: LinkedIn, Indeed, Glassdoor, ZipRecruiter, and generic ATS systems.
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
  platformSpecificData: Record<string, unknown>;
}

/**
 * Known platform sender patterns
 */
const PLATFORM_SENDERS: Record<string, string[]> = {
  linkedin: [
    "jobs-noreply@linkedin.com",
    "jobs@linkedin.com",
    "@linkedin.com",
  ],
  indeed: [
    "indeed@indeed.com",
    "no-reply@indeed.com",
    "indeedapply@indeed.com",
    "@indeed.com",
  ],
  glassdoor: ["noreply@glassdoor.com", "@glassdoor.com"],
  ziprecruiter: ["noreply@ziprecruiter.com", "@ziprecruiter.com"],
  // ATS systems
  greenhouse: ["@greenhouse.io", "no-reply@greenhouse.io"],
  lever: ["@hire.lever.co", "notifications@hire.lever.co"],
  workday: ["@myworkday.com", "@wd3.myworkdaysite.com"],
  icims: ["@icims.com"],
  taleo: ["@taleo.net"],
};

/**
 * Application confirmation keywords by platform
 */
const APPLICATION_KEYWORDS: Record<string, string[]> = {
  linkedin: [
    "your application was sent",
    "application was sent to",
    "you applied to",
    "applied on linkedin",
  ],
  indeed: [
    "your application has been submitted",
    "you applied to",
    "application submitted",
    "thank you for applying",
  ],
  glassdoor: ["application submitted", "thank you for applying"],
  ziprecruiter: ["you applied to", "application sent"],
  greenhouse: [
    "application received",
    "we received your application",
    "thank you for applying",
  ],
  lever: ["application received", "we received your application"],
  workday: ["application submitted", "application received"],
  generic: [
    "thank you for applying",
    "we received your application",
    "application received",
    "application submitted",
    "application confirmation",
  ],
};

/**
 * Detect which platform an email is from using hardcoded patterns
 */
export async function detectPlatform(
  sender: string,
  subject: string,
  bodyPreview: string
): Promise<PlatformDetectionResult> {
  const lowerSender = sender.toLowerCase();
  const lowerSubject = subject.toLowerCase();
  const lowerBody = bodyPreview.toLowerCase();

  const matchedPatterns: string[] = [];
  let detectedPlatform: string | null = null;
  let confidence = 0;

  // Check sender against known platforms
  for (const [platform, patterns] of Object.entries(PLATFORM_SENDERS)) {
    for (const pattern of patterns) {
      if (lowerSender.includes(pattern.toLowerCase())) {
        detectedPlatform = platform;
        matchedPatterns.push(`sender:${pattern}`);
        confidence = 0.9; // High confidence from sender match
        break;
      }
    }
    if (detectedPlatform) break;
  }

  // Check for application keywords
  let isApplicationEmail = false;

  if (detectedPlatform && APPLICATION_KEYWORDS[detectedPlatform]) {
    for (const keyword of APPLICATION_KEYWORDS[detectedPlatform]) {
      if (lowerSubject.includes(keyword) || lowerBody.includes(keyword)) {
        isApplicationEmail = true;
        matchedPatterns.push(`keyword:${keyword}`);
        confidence = Math.min(confidence + 0.1, 1.0);
        break;
      }
    }
  }

  // Also check generic keywords if platform-specific didn't match
  if (!isApplicationEmail) {
    for (const keyword of APPLICATION_KEYWORDS.generic) {
      if (lowerSubject.includes(keyword) || lowerBody.includes(keyword)) {
        isApplicationEmail = true;
        matchedPatterns.push(`keyword:${keyword}`);
        break;
      }
    }
  }

  // If no platform detected from sender, try to detect from content
  if (!detectedPlatform && isApplicationEmail) {
    if (lowerBody.includes("linkedin") || lowerSubject.includes("linkedin")) {
      detectedPlatform = "linkedin";
      matchedPatterns.push("content:linkedin");
      confidence = 0.7;
    } else if (
      lowerBody.includes("indeed") ||
      lowerSubject.includes("indeed")
    ) {
      detectedPlatform = "indeed";
      matchedPatterns.push("content:indeed");
      confidence = 0.7;
    } else if (lowerBody.includes("glassdoor")) {
      detectedPlatform = "glassdoor";
      matchedPatterns.push("content:glassdoor");
      confidence = 0.7;
    }
  }

  return {
    platform: detectedPlatform,
    confidence,
    matchedPatterns,
    isApplicationEmail,
  };
}

/**
 * Extract job details from LinkedIn email
 * Format: "Your application was sent to [Company]"
 * Body: "[Company]\n[Job Title]\n[Company] · [Location] ([Type])"
 */
function extractLinkedInJobData(
  subject: string,
  body: string
): ExtractedJobData {
  let company: string | null = null;
  let title: string | null = null;
  let location: string | null = null;

  // Extract company from subject: "Your application was sent to [Company]"
  const subjectMatch = subject.match(/application was sent to\s+(.+)/i);
  if (subjectMatch) {
    company = subjectMatch[1].trim();
  }

  // Parse body - LinkedIn format:
  // Line 1: Company name (repeated)
  // Line 2: Job title
  // Line 3: Company · Location (Type)
  const lines = body
    .split(/\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Look for line with format "Company · Location (Type)" or "Company · Location"
    const locationMatch = line.match(/^(.+?)\s*·\s*(.+?)(?:\s*\(.*\))?$/);
    if (locationMatch) {
      if (!company) company = locationMatch[1].trim();
      location = locationMatch[2].trim();

      // Job title is usually the line before
      if (i > 0 && !title) {
        const prevLine = lines[i - 1];
        // Skip if previous line is same as company
        if (prevLine.toLowerCase() !== company?.toLowerCase()) {
          title = prevLine;
        } else if (i > 1) {
          // Try line before that
          title = lines[i - 2];
        }
      }
      break;
    }
  }

  // Extract LinkedIn job ID from body if present
  const jobIdMatch = body.match(/linkedin\.com\/jobs\/view\/(\d+)/i);
  const platformJobId = jobIdMatch ? jobIdMatch[1] : null;

  return {
    title,
    company,
    location,
    platformJobId,
    applicationUrl: platformJobId
      ? `https://www.linkedin.com/jobs/view/${platformJobId}`
      : null,
    platformSpecificData: {
      extractedFrom: "linkedin",
      rawSubject: subject,
    },
  };
}

/**
 * Extract job details from Indeed email
 */
function extractIndeedJobData(subject: string, body: string): ExtractedJobData {
  let company: string | null = null;
  let title: string | null = null;
  let location: string | null = null;

  // Indeed format varies, but typically:
  // Subject: "Your application to [Job Title] at [Company]" or "You applied to [Company]"
  const subjectMatch1 = subject.match(/application to\s+(.+?)\s+at\s+(.+)/i);
  const subjectMatch2 = subject.match(/you applied to\s+(.+)/i);

  if (subjectMatch1) {
    title = subjectMatch1[1].trim();
    company = subjectMatch1[2].trim();
  } else if (subjectMatch2) {
    company = subjectMatch2[1].trim();
  }

  // Try to extract from body
  const locationMatch = body.match(
    /(?:location|in)\s*[:\s]\s*([^,\n]+,\s*[A-Z]{2})/i
  );
  if (locationMatch) {
    location = locationMatch[1].trim();
  }

  // Indeed job ID
  const jobIdMatch = body.match(/indeed\.com\/viewjob\?jk=([a-zA-Z0-9]+)/i);

  return {
    title,
    company,
    location,
    platformJobId: jobIdMatch ? jobIdMatch[1] : null,
    applicationUrl: jobIdMatch
      ? `https://www.indeed.com/viewjob?jk=${jobIdMatch[1]}`
      : null,
    platformSpecificData: {
      extractedFrom: "indeed",
    },
  };
}

/**
 * Extract job details from ATS emails (Greenhouse, Lever, Workday, etc.)
 */
function extractATSJobData(
  platform: string,
  subject: string,
  _body: string
): ExtractedJobData {
  let company: string | null = null;
  let title: string | null = null;

  // Common patterns for ATS confirmation emails
  const patterns = [
    /application received\s*[-–]\s*(.+?)\s+at\s+(.+)/i,
    /thank you for applying to\s+(.+?)\s+at\s+(.+)/i,
    /thank you for applying to\s+(.+)/i,
    /(.+?)\s*[-–]\s*application received/i,
    /your application for\s+(.+?)\s+at\s+(.+)/i,
    /your application for\s+(.+)/i,
  ];

  for (const pattern of patterns) {
    const match = subject.match(pattern);
    if (match) {
      if (match[2]) {
        title = match[1].trim();
        company = match[2].trim();
      } else if (match[1]) {
        const text = match[1].trim();
        // If it looks like a company name (short, no job-related words)
        if (
          text.length < 30 &&
          !/engineer|developer|manager|analyst|designer/i.test(text)
        ) {
          company = text;
        } else {
          title = text;
        }
      }
      break;
    }
  }

  return {
    title,
    company,
    location: null,
    platformJobId: null,
    applicationUrl: null,
    platformSpecificData: {
      extractedFrom: platform,
      atsType: platform,
    },
  };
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
  const body = fullBody || bodyPreview;

  switch (platform) {
    case "linkedin":
      return extractLinkedInJobData(subject, body);
    case "indeed":
      return extractIndeedJobData(subject, body);
    case "glassdoor":
    case "ziprecruiter":
      return extractIndeedJobData(subject, body);
    case "greenhouse":
    case "lever":
    case "workday":
    case "icims":
    case "taleo":
      return extractATSJobData(platform, subject, body);
    default:
      return extractATSJobData("generic", subject, body);
  }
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
  const detection = await detectPlatform(
    sender,
    subject,
    bodyPreview || snippet
  );

  // If not an application email, just update detection status and return
  if (!detection.isApplicationEmail) {
    await prisma.trackedEmail.update({
      where: { id: emailId },
      data: {
        platform_detected: detection.platform,
        application_detected: false,
      },
    });
    return { detection, extractedData: null };
  }

  // Extract job data
  const extractedData = await extractJobDataFromEmail(
    detection.platform || "generic",
    subject,
    snippet,
    bodyPreview
  );

  // Update the tracked email with detection results
  await prisma.trackedEmail.update({
    where: { id: emailId },
    data: {
      platform_detected: detection.platform,
      application_detected: true,
      extracted_job_data: extractedData as object,
    },
  });

  return { detection, extractedData };
}

/**
 * Batch process unprocessed emails for platform detection
 */
export async function batchProcessEmailsForPlatformDetection(
  userId: string,
  limit: number = 50
): Promise<{
  processed: number;
  applicationEmails: number;
  platforms: Record<string, number>;
}> {
  const integration = await prisma.gmailIntegration.findUnique({
    where: { userId },
  });

  if (!integration) {
    throw new Error("Gmail integration not found");
  }

  // Get unprocessed emails (platform_detected is still null)
  const emails = await prisma.trackedEmail.findMany({
    where: {
      gmailIntegrationId: integration.id,
      platform_detected: null, // Not yet checked
    },
    take: limit,
    orderBy: { receivedAt: "desc" },
  });

  let applicationEmails = 0;
  const platforms: Record<string, number> = {};

  for (const email of emails) {
    const result = await processEmailForPlatformApplication(
      email.id,
      email.sender,
      email.subject,
      email.snippet || "",
      email.bodyPreview || undefined
    );

    if (result.detection.isApplicationEmail) {
      applicationEmails++;
      const platform = result.detection.platform || "other";
      platforms[platform] = (platforms[platform] || 0) + 1;
    }
  }

  return {
    processed: emails.length,
    applicationEmails,
    platforms,
  };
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
  emails.forEach(
    (group: { platform_detected: string | null; _count: { id: number } }) => {
      if (group.platform_detected) {
        stats[group.platform_detected] = group._count.id;
      }
    }
  );

  return stats;
}
