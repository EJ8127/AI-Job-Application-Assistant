import { prisma } from "../db";
import { GeminiProvider } from "./llm/providers/gemini";

interface EmailAnalysis {
  emailType: string;
  confidence: number;
  suggestedStatus: string | null;
  suggestedAction: string | null;
  companyDetected: string | null;
}

const EMAIL_TYPES = {
  INTERVIEW_INVITATION: "interview_invitation",
  INTERVIEW_CONFIRMATION: "interview_confirmation",
  INTERVIEW_RESCHEDULE: "interview_reschedule",
  REJECTION: "rejection",
  OFFER: "offer",
  APPLICATION_RECEIVED: "application_received",
  FOLLOW_UP: "follow_up",
  RECRUITER_OUTREACH: "recruiter_outreach",
  ASSESSMENT: "assessment",
  BACKGROUND_CHECK: "background_check",
  UNKNOWN: "unknown",
};

const STATUS_MAPPING: Record<string, string> = {
  interview_invitation: "interviewing",
  interview_confirmation: "interviewing",
  interview_reschedule: "interviewing",
  rejection: "rejected",
  offer: "offer",
  application_received: "applied",
  assessment: "interviewing",
  background_check: "offer",
};

const emailAnalysisSchema = {
  type: "object",
  properties: {
    emailType: { type: "string" },
    confidence: { type: "number" },
    suggestedAction: { type: "string", nullable: true },
    companyDetected: { type: "string", nullable: true },
  },
  required: ["emailType", "confidence"],
};

export async function analyzeEmail(
  subject: string,
  snippet: string,
  sender: string
): Promise<EmailAnalysis> {
  try {
    const llmProvider = new GeminiProvider();

    const prompt = `Analyze this job application email and categorize it.

Email Details:
- Subject: ${subject}
- From: ${sender}
- Preview: ${snippet}

Categorize as one of:
- interview_invitation: Inviting to schedule/attend an interview
- interview_confirmation: Confirming scheduled interview
- interview_reschedule: Rescheduling an interview
- rejection: Declining/rejecting the application
- offer: Job offer or offer details
- application_received: Acknowledging application receipt
- follow_up: Follow-up on application status
- recruiter_outreach: Recruiter reaching out about opportunity
- assessment: Technical assessment or test
- background_check: Background check related
- unknown: Not job-related or unclear

Return JSON with:
- emailType: the category
- confidence: 0.0-1.0
- suggestedAction: brief action suggestion or null
- companyDetected: company name if found or null`;

    const response = await llmProvider.generate<{
      emailType: string;
      confidence: number;
      suggestedAction: string | null;
      companyDetected: string | null;
    }>({
      prompt,
      systemPrompt: "You are an expert at analyzing job application emails. Respond with valid JSON only.",
      jsonSchema: emailAnalysisSchema,
      temperature: 0.3,
      maxTokens: 500,
    });

    const analysis = response.content;

    return {
      emailType: analysis.emailType || EMAIL_TYPES.UNKNOWN,
      confidence: Math.min(Math.max(analysis.confidence || 0, 0), 1),
      suggestedStatus: STATUS_MAPPING[analysis.emailType] || null,
      suggestedAction: analysis.suggestedAction || null,
      companyDetected: analysis.companyDetected || null,
    };
  } catch (error) {
    console.error("[Email Analysis Error]", error);
    return {
      emailType: EMAIL_TYPES.UNKNOWN,
      confidence: 0,
      suggestedStatus: null,
      suggestedAction: null,
      companyDetected: null,
    };
  }
}

export async function processUnanalyzedEmails(userId: string): Promise<number> {
  const integration = await prisma.gmailIntegration.findUnique({
    where: { userId },
  });

  if (!integration) return 0;

  const unprocessedEmails = await prisma.trackedEmail.findMany({
    where: {
      gmailIntegrationId: integration.id,
      isProcessed: false,
    },
    take: 10,
  });

  let processedCount = 0;

  for (const email of unprocessedEmails) {
    try {
      const analysis = await analyzeEmail(
        email.subject,
        email.snippet || "",
        email.sender
      );

      await prisma.trackedEmail.update({
        where: { id: email.id },
        data: {
          emailType: analysis.emailType,
          confidence: analysis.confidence,
          suggestedStatus: analysis.suggestedStatus,
          suggestedAction: analysis.suggestedAction,
          companyDetected: analysis.companyDetected,
          isProcessed: true,
        },
      });

      if (analysis.companyDetected && !email.jobOpportunityId) {
        const matchingJob = await prisma.jobOpportunity.findFirst({
          where: {
            userId,
            company: {
              contains: analysis.companyDetected,
              mode: "insensitive",
            },
          },
          orderBy: { createdAt: "desc" },
        });

        if (matchingJob) {
          await prisma.trackedEmail.update({
            where: { id: email.id },
            data: { jobOpportunityId: matchingJob.id },
          });
        }
      }

      processedCount++;
    } catch (error) {
      console.error(`[Process Email ${email.id} Error]`, error);
    }
  }

  return processedCount;
}

/**
 * Use AI to extract job details from an email when regex patterns fail
 */
export async function extractJobDataWithAI(
  subject: string,
  body: string,
  sender: string
): Promise<{
  title: string | null;
  company: string | null;
  platform: string | null;
  location: string | null;
  confidence: number;
}> {
  try {
    const llmProvider = new GeminiProvider();

    const jobExtractionSchema = {
      type: "object",
      properties: {
        title: { type: "string", nullable: true },
        company: { type: "string", nullable: true },
        platform: { type: "string", nullable: true },
        location: { type: "string", nullable: true },
        confidence: { type: "number" },
      },
      required: ["confidence"],
    };

    const prompt = `Extract job application details from this email.

Email Details:
- Subject: ${subject}
- From: ${sender}
- Body: ${body.substring(0, 2000)}

Extract the following information if present:
- title: The job title/position being applied for (e.g., "Software Engineer", "Product Manager")
- company: The company name (e.g., "Google", "Meta", "Stripe")
- platform: The job platform used (e.g., "LinkedIn", "Indeed", "Glassdoor", "ZipRecruiter", "Greenhouse", "Lever", "Workday", or company name if direct application)
- location: Job location if mentioned (e.g., "San Francisco, CA", "Remote")
- confidence: Your confidence in the extraction (0.0 to 1.0)

Return JSON with these fields. Use null for any field you cannot determine.`;

    const response = await llmProvider.generate<{
      title: string | null;
      company: string | null;
      platform: string | null;
      location: string | null;
      confidence: number;
    }>({
      prompt,
      systemPrompt: "You are an expert at extracting job application information from emails. Return valid JSON only. Be precise with company and job title extraction.",
      jsonSchema: jobExtractionSchema,
      temperature: 0.2,
      maxTokens: 500,
    });

    return {
      title: response.content.title || null,
      company: response.content.company || null,
      platform: response.content.platform || null,
      location: response.content.location || null,
      confidence: Math.min(Math.max(response.content.confidence || 0, 0), 1),
    };
  } catch (error) {
    console.error("[AI Job Extraction Error]", error);
    // Re-throw to let caller handle API errors properly
    throw error;
  }
}

/**
 * Analyze a specific email with AI and update its extracted job data
 */
export async function analyzeEmailWithAI(
  userId: string,
  emailId: string
): Promise<{
  success: boolean;
  extractedData: {
    title: string | null;
    company: string | null;
    platform: string | null;
    location: string | null;
  } | null;
  error?: string;
}> {
  try {
    const integration = await prisma.gmailIntegration.findUnique({
      where: { userId },
    });

    if (!integration) {
      return { success: false, extractedData: null, error: "Gmail integration not found" };
    }

    const email = await prisma.trackedEmail.findFirst({
      where: {
        id: emailId,
        gmailIntegrationId: integration.id,
      },
    });

    if (!email) {
      return { success: false, extractedData: null, error: "Email not found" };
    }

    // Use AI to extract job data
    const aiResult = await extractJobDataWithAI(
      email.subject,
      email.bodyPreview || email.snippet || "",
      email.sender
    );

    if (aiResult.confidence < 0.2) {
      return {
        success: false,
        extractedData: null,
        error: `AI confidence too low (${Math.round(aiResult.confidence * 100)}%) to extract reliable data`
      };
    }

    // Update the email with AI-extracted data
    const extractedJobData = {
      title: aiResult.title,
      company: aiResult.company,
      location: aiResult.location,
      platformJobId: null,
      applicationUrl: null,
      platformSpecificData: {
        extractedFrom: "ai",
        aiConfidence: aiResult.confidence,
      },
    };

    await prisma.trackedEmail.update({
      where: { id: emailId },
      data: {
        platform_detected: aiResult.platform?.toLowerCase() || email.platform_detected,
        application_detected: true,
        extracted_job_data: extractedJobData,
      },
    });

    return {
      success: true,
      extractedData: {
        title: aiResult.title,
        company: aiResult.company,
        platform: aiResult.platform,
        location: aiResult.location,
      },
    };
  } catch (error) {
    console.error("[Analyze Email With AI Error]", error);

    // Provide user-friendly error messages
    let errorMessage = "AI service unavailable. Please enter details manually.";
    if (error instanceof Error) {
      if (error.message.includes("GEMINI_API_KEY")) {
        errorMessage = "AI service not configured. Please enter details manually.";
      } else if (error.message.includes("API") || error.message.includes("fetch")) {
        errorMessage = "AI service temporarily unavailable. Please try again or enter manually.";
      }
    }

    return {
      success: false,
      extractedData: null,
      error: errorMessage
    };
  }
}

export async function suggestJobStatusUpdate(
  userId: string,
  emailId: string
): Promise<{ currentStatus: string; suggestedStatus: string; reason: string } | null> {
  const integration = await prisma.gmailIntegration.findUnique({
    where: { userId },
  });

  if (!integration) return null;

  const email = await prisma.trackedEmail.findFirst({
    where: {
      id: emailId,
      gmailIntegrationId: integration.id,
    },
    include: {
      jobOpportunity: true,
    },
  });

  if (!email || !email.jobOpportunity || !email.suggestedStatus) {
    return null;
  }

  const currentStatus = email.jobOpportunity.currentStatus || "interested";

  if (currentStatus === email.suggestedStatus) {
    return null;
  }

  const statusHierarchy = [
    "interested",
    "applied",
    "interviewing",
    "offer",
    "accepted",
    "rejected",
    "withdrawn",
  ];

  const currentIndex = statusHierarchy.indexOf(currentStatus);
  const suggestedIndex = statusHierarchy.indexOf(email.suggestedStatus);

  if (suggestedIndex <= currentIndex && email.suggestedStatus !== "rejected") {
    return null;
  }

  return {
    currentStatus,
    suggestedStatus: email.suggestedStatus,
    reason: `Email from ${email.sender} indicates ${email.emailType.replace(/_/g, " ")}`,
  };
}
