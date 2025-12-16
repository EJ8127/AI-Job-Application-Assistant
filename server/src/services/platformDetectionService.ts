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
    "noreply@indeed.com",
    "indeedapply@indeed.com",
    "@indeed.com",
  ],
  glassdoor: [
    "noreply@glassdoor.com",
    "jobs@glassdoor.com",
    "@glassdoor.com",
  ],
  ziprecruiter: [
    "noreply@ziprecruiter.com",
    "alert@ziprecruiter.com",
    "@ziprecruiter.com",
  ],
  // ATS systems
  greenhouse: ["@greenhouse.io", "no-reply@greenhouse.io"],
  lever: ["@hire.lever.co", "notifications@hire.lever.co"],
  workday: ["@myworkday.com", "@wd3.myworkdaysite.com", "@apple.com"],
  icims: ["@icims.com"],
  taleo: ["@taleo.net"],
  // Company direct
  company_direct: [
    "@google.com",
    "@meta.com",
    "@stripe.com",
    "@spotify.com",
    "@coinbase.com",
    "@discord.com",
  ],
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
    "your application was submitted",
    "application was submitted",
    "you applied to",
    "application submitted",
    "thank you for applying",
  ],
  glassdoor: [
    "application submitted",
    "you applied to",
    "thank you for applying",
  ],
  ziprecruiter: [
    "you applied to",
    "application sent",
    "your application to",
    "application was sent",
  ],
  greenhouse: [
    "application received",
    "we received your application",
    "thank you for applying",
    "thanks for applying",
  ],
  lever: ["application received", "we received your application"],
  workday: [
    "application submitted",
    "application received",
    "application has been received",
    "thank you for applying",
  ],
  company_direct: [
    "thank you for applying",
    "we received your application",
    "application received",
    "interview invitation",
    "next steps",
    "offer letter",
    "congratulations",
  ],
  generic: [
    "thank you for applying",
    "thanks for applying",
    "we received your application",
    "application received",
    "application submitted",
    "application confirmation",
    "interview invitation",
    "next steps",
    "offer letter",
    "we'd like to move forward",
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

  // If no platform detected from sender, try to detect from content (body/subject)
  // This helps detect test emails and forwarded emails from job platforms
  if (!detectedPlatform) {
    // Check for platform names in body content - prioritize by specificity
    const platformContentPatterns: Record<string, string[]> = {
      linkedin: [
        "linkedin",
        "jobs-noreply@linkedin",
        "linkedin.com",
        "linkedin corporation",
      ],
      indeed: ["indeed", "noreply@indeed", "indeed.com"],
      glassdoor: ["glassdoor", "jobs@glassdoor", "glassdoor.com"],
      ziprecruiter: ["ziprecruiter", "alert@ziprecruiter", "ziprecruiter.com"],
      greenhouse: ["greenhouse.io", "no-reply@greenhouse"],
      lever: ["lever.co", "hire.lever.co"],
      workday: ["workday", "myworkday.com"],
      // Company direct patterns - detect by company name mentions
      company_direct: [
        "careers@coinbase.com",
        "recruiting@discord.com",
        "@coinbase.com",
        "@discord.com",
      ],
    };

    for (const [platform, patterns] of Object.entries(platformContentPatterns)) {
      for (const pattern of patterns) {
        if (lowerBody.includes(pattern) || lowerSubject.includes(pattern)) {
          detectedPlatform = platform;
          matchedPatterns.push(`content:${pattern}`);
          confidence = 0.8; // Good confidence from content match
          break;
        }
      }
      if (detectedPlatform) break;
    }
  }

  // If platform detected from content, check for application keywords
  if (detectedPlatform && !isApplicationEmail) {
    // Check platform-specific keywords
    if (APPLICATION_KEYWORDS[detectedPlatform]) {
      for (const keyword of APPLICATION_KEYWORDS[detectedPlatform]) {
        if (lowerSubject.includes(keyword) || lowerBody.includes(keyword)) {
          isApplicationEmail = true;
          matchedPatterns.push(`keyword:${keyword}`);
          confidence = Math.min(confidence + 0.1, 1.0);
          break;
        }
      }
    }
    // Also check generic keywords
    if (!isApplicationEmail) {
      for (const keyword of APPLICATION_KEYWORDS.generic) {
        if (lowerSubject.includes(keyword) || lowerBody.includes(keyword)) {
          isApplicationEmail = true;
          matchedPatterns.push(`keyword:${keyword}`);
          break;
        }
      }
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
 * Strip HTML tags and decode entities for text extraction
 */
function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ") // Remove HTML tags
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ") // Normalize whitespace
    .trim();
}

/**
 * Extract job details using standardized format (DEMO)
 * Handles: "Application Received: [Job Title] at [Company]"
 * And body: "[Platform] - Your application for [Job Title] at [Company] has been received."
 */
function extractStandardizedJobData(
  subject: string,
  body: string
): ExtractedJobData | null {
  // Primary pattern: "Application Received: [Job Title] at [Company]"
  const subjectMatch = subject.match(/application received:\s*(.+?)\s+at\s+(.+)/i);
  if (subjectMatch) {
    const title = subjectMatch[1].trim();
    const company = subjectMatch[2].trim();
    return {
      title,
      company,
      location: null,
      platformJobId: null,
      applicationUrl: null,
      platformSpecificData: {
        extractedFrom: "standardized",
        format: "demo",
      },
    };
  }

  // Fallback: Check body for "[Platform] - Your application for [Job Title] at [Company]"
  const cleanBody = stripHtml(body);
  const bodyMatch = cleanBody.match(/your application for\s+(.+?)\s+at\s+(.+?)\s+has been received/i);
  if (bodyMatch) {
    const title = bodyMatch[1].trim();
    const company = bodyMatch[2].trim();
    return {
      title,
      company,
      location: null,
      platformJobId: null,
      applicationUrl: null,
      platformSpecificData: {
        extractedFrom: "standardized",
        format: "demo",
      },
    };
  }

  return null;
}

/**
 * Extract job details from LinkedIn email
 * Format: "Your application was sent to [Company]"
 * Body: "applying to [Job Title] at [Company]" or "applied to [Job Title] at [Company]"
 */
function extractLinkedInJobData(
  subject: string,
  body: string
): ExtractedJobData {
  // First try standardized format (for demo purposes)
  const standardized = extractStandardizedJobData(subject, body);
  if (standardized) {
    standardized.platformSpecificData.extractedFrom = "linkedin";
    return standardized;
  }

  let company: string | null = null;
  let title: string | null = null;
  let location: string | null = null;

  // Extract company from subject: "Your application was sent to [Company]"
  const subjectMatch = subject.match(/application was sent to\s+(.+)/i);
  if (subjectMatch) {
    company = subjectMatch[1].trim();
  }

  // Also try: "Application submitted: [Job Title] at [Company]"
  const submittedMatch = subject.match(/application submitted:\s*(.+?)\s+at\s+(.+)/i);
  if (submittedMatch) {
    title = submittedMatch[1].trim();
    company = submittedMatch[2].trim();
  }

  // Also try: "Your application to [Company] was submitted"
  const toCompanyMatch = subject.match(/your application to\s+(.+?)\s+was submitted/i);
  if (toCompanyMatch && !company) {
    company = toCompanyMatch[1].trim();
  }

  // Strip HTML from body for parsing
  const cleanBody = stripHtml(body);

  // Extract job title from body: "applying to [Job Title] at [Company]"
  // or "applied to [Job Title] at [Company]"
  if (!title) {
    const bodyPatterns = [
      /appl(?:ying|ied) to\s+(.+?)\s+at\s+(.+?)[\.\,\!]/i,
      /interest in the\s+(.+?)\s+position at\s+(.+?)[\.\,\!]/i,
      /position at\s+(.+?)[\.\,\!]/i,
    ];

    for (const pattern of bodyPatterns) {
      const match = cleanBody.match(pattern);
      if (match) {
        if (match[2]) {
          title = match[1].trim();
          if (!company) company = match[2].trim();
        }
        break;
      }
    }
  }

  // Try to find location: "Seattle, WA" or similar
  const locPattern = /(?:Location|in)[:\s]+([A-Za-z\s]+,\s*[A-Z]{2})/i;
  const locMatch = cleanBody.match(locPattern);
  if (locMatch) {
    location = locMatch[1].trim();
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
 * Extract job details from Indeed/Glassdoor email
 * Handles formats like:
 * - "You applied to [Job Title] at [Company] on Indeed"
 * - "Indeed Application: [Job Title] at [Company]"
 * - "Your application to [Company] has been submitted"
 */
function extractIndeedJobData(subject: string, body: string): ExtractedJobData {
  // First try standardized format (for demo purposes)
  const standardized = extractStandardizedJobData(subject, body);
  if (standardized) {
    standardized.platformSpecificData.extractedFrom = "indeed";
    return standardized;
  }

  let company: string | null = null;
  let title: string | null = null;
  let location: string | null = null;

  // Clean subject - remove " on Indeed" suffix for parsing
  const cleanSubject = subject.replace(/\s+on\s+indeed$/i, "").trim();

  // Multiple subject patterns for Indeed/Glassdoor/ZipRecruiter
  const patterns = [
    // "Indeed Application: Full Stack Developer at Stripe"
    /indeed application:\s*(.+?)\s+at\s+(.+)/i,
    // "You applied to Backend Engineer at Airbnb"
    /you applied to\s+(.+?)\s+at\s+(.+)/i,
    // "Your application to Full Stack Developer at Stripe"
    /application to\s+(.+?)\s+at\s+(.+)/i,
    // "Your application has been submitted to Netflix"
    /application.*submitted.*to\s+(.+)/i,
    // "Application Received: Data Engineer at Spotify"
    /application received:\s*(.+?)\s+at\s+(.+)/i,
    // "Your application to Microsoft was sent!"
    /your application to\s+(.+?)\s+was sent/i,
    // "ZipRecruiter: Application sent to Microsoft"
    /application sent to\s+(.+)/i,
  ];

  for (const pattern of patterns) {
    const match = cleanSubject.match(pattern);
    if (match) {
      if (match[2]) {
        title = match[1].trim();
        company = match[2].trim();
      } else if (match[1]) {
        company = match[1].trim();
      }
      break;
    }
  }

  // Clean company name - remove platform suffixes
  if (company) {
    company = company
      .replace(/\s+on\s+(?:indeed|glassdoor|ziprecruiter)$/i, "")
      .replace(/\s+through\s+(?:indeed|glassdoor|ziprecruiter)$/i, "")
      .trim();
  }

  // Try to extract title from body if not found in subject
  if (!title) {
    const cleanBody = stripHtml(body);
    const bodyPatterns = [
      /application for\s+(.+?)\s+at\s+/i,
      /applied.*for\s+(.+?)\s+at\s+/i,
      /position[:\s]+(.+?)\s+at\s+/i,
      /for the\s+(.+?)\s+position/i,
    ];
    for (const pattern of bodyPatterns) {
      const match = cleanBody.match(pattern);
      if (match) {
        title = match[1].trim();
        break;
      }
    }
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
 * Extract job details from company direct emails
 * Handles formats like:
 * - "Thank you for applying to [Company]"
 * - "Application Received: [Job Title] at [Company]"
 * - "We've received your application for [Job Title]"
 */
function extractCompanyDirectJobData(subject: string, body: string): ExtractedJobData {
  // First try standardized format (for demo purposes)
  const standardized = extractStandardizedJobData(subject, body);
  if (standardized) {
    standardized.platformSpecificData.extractedFrom = "company_direct";
    return standardized;
  }

  let company: string | null = null;
  let title: string | null = null;

  // Subject patterns for company direct emails
  const subjectPatterns = [
    // "Application Received: Site Reliability Engineer at Discord"
    /application received:\s*(.+?)\s+at\s+(.+)/i,
    // "Thank you for applying to Coinbase"
    /thank you for applying to\s+(.+)/i,
    // "We've received your application for Blockchain Engineer"
    /received your application for\s+(.+)/i,
    // "Your application to [Company]"
    /your application to\s+(.+)/i,
  ];

  for (const pattern of subjectPatterns) {
    const match = subject.match(pattern);
    if (match) {
      if (match[2]) {
        title = match[1].trim();
        company = match[2].trim();
      } else if (match[1]) {
        // Could be company or title - check if it looks like a job title
        const text = match[1].trim();
        if (/engineer|developer|manager|designer|analyst|architect|director|specialist/i.test(text)) {
          title = text;
        } else {
          company = text;
        }
      }
      break;
    }
  }

  // Extract from body if needed
  const cleanBody = stripHtml(body);

  // Try to find title in body
  if (!title) {
    const bodyTitlePatterns = [
      /application for the\s+(.+?)\s+(?:role|position)/i,
      /application for\s+(.+?)\s+at\s+/i,
      /for the\s+(.+?)\s+position/i,
      /interest in the\s+(.+?)\s+(?:role|position)/i,
    ];
    for (const pattern of bodyTitlePatterns) {
      const match = cleanBody.match(pattern);
      if (match) {
        title = match[1].trim();
        break;
      }
    }
  }

  // Try to find company in body
  if (!company) {
    const bodyCompanyPatterns = [
      /interest in\s+(.+?)[\!\.\,]/i,
      /joining\s+(.+?)[\!\.\,]/i,
      /at\s+(.+?)[\!\.\,]/i,
    ];
    for (const pattern of bodyCompanyPatterns) {
      const match = cleanBody.match(pattern);
      if (match) {
        const text = match[1].trim();
        // Only use if it looks like a company name (not too long, no job title words)
        if (text.length < 50 && !/engineer|developer|manager|position|role/i.test(text)) {
          company = text;
          break;
        }
      }
    }
  }

  return {
    title,
    company,
    location: null,
    platformJobId: null,
    applicationUrl: null,
    platformSpecificData: {
      extractedFrom: "company_direct",
    },
  };
}

/**
 * Extract job details from ATS emails (Greenhouse, Lever, Workday, etc.)
 */
function extractATSJobData(
  platform: string,
  subject: string,
  body: string
): ExtractedJobData {
  // First try standardized format (for demo purposes)
  const standardized = extractStandardizedJobData(subject, body);
  if (standardized) {
    standardized.platformSpecificData.atsType = platform;
    return standardized;
  }

  let company: string | null = null;
  let title: string | null = null;

  // Common patterns for ATS confirmation emails
  const patterns = [
    /application received\s*[-–:]\s*(.+?)\s+at\s+(.+)/i,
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
    case "company_direct":
      return extractCompanyDirectJobData(subject, body);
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
  limit: number = 100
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
