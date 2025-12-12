import { prisma } from "../db";
import { aiService } from "./aiService";

// Hardcoded quality threshold
const QUALITY_THRESHOLD = 50;

interface ScheduleApplicationInput {
  userId: string;
  jobId: string;
  resumeId?: string;
  coverLetterId?: string;
  scheduledTime: Date;
  notes?: string;
}

/**
 * Schedule an application submission reminder
 */
export async function scheduleApplication(input: ScheduleApplicationInput) {
  const {
    userId,
    jobId,
    resumeId: rawResumeId,
    coverLetterId: rawCoverLetterId,
    scheduledTime,
    notes,
  } = input;

  // Convert empty strings to undefined
  const resumeId = rawResumeId || undefined;
  const coverLetterId = rawCoverLetterId || undefined;

  // Verify the job exists and belongs to the user
  const job = await prisma.jobOpportunity.findFirst({
    where: { id: jobId, userId },
  });

  if (!job) {
    throw new Error("Job opportunity not found or access denied");
  }

  // Verify resume if provided
  if (resumeId) {
    const resume = await prisma.resume.findFirst({
      where: { id: resumeId, userId },
    });
    if (!resume) {
      throw new Error("Resume not found or access denied");
    }
  }

  // Verify cover letter if provided
  if (coverLetterId) {
    const coverLetter = await prisma.cover_letters.findFirst({
      where: { id: coverLetterId, user_id: userId },
    });
    if (!coverLetter) {
      throw new Error("Cover letter not found or access denied");
    }
  }

  // Get initial quality score
  let initialQualityScore = null;
  // if (resumeId || coverLetterId) {
  //   try {
  //     const qualityAnalysis = await aiService.analyzeApplicationQuality({
  //       jobId,
  //       resumeId,
  //       coverLetterId,
  //       userId,
  //       forceRefresh: false,
  //     });
  //     initialQualityScore = qualityAnalysis.applicationQualityScore;
  //   } catch (error) {
  //     console.error("Failed to get initial quality score:", error);
  //   }
  // }

  // Create the scheduled application
  const scheduledApp = await prisma.scheduledApplication.create({
    data: {
      userId,
      jobId,
      resumeId,
      coverLetterId,
      scheduledTime,
      lastQualityScore: initialQualityScore,
      lastQualityCheckAt: initialQualityScore ? new Date() : null,
      notes,
    },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          company: true,
        },
      },
      resume: {
        select: {
          id: true,
          name: true,
        },
      },
      coverLetter: {
        select: {
          id: true,
          title: true,
        },
      },
    },
  });

  return scheduledApp;
}

/**
 * Update a scheduled application
 */
export async function updateScheduledApplication(
  id: string,
  userId: string,
  updates: Partial<ScheduleApplicationInput>
) {
  const existing = await prisma.scheduledApplication.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new Error("Scheduled application not found or access denied");
  }

  if (existing.status === "submitted") {
    throw new Error("Cannot update an already submitted application");
  }

  const updatedApp = await prisma.scheduledApplication.update({
    where: { id },
    data: {
      scheduledTime: updates.scheduledTime,
      resumeId: updates.resumeId,
      coverLetterId: updates.coverLetterId,
      notes: updates.notes,
      status: updates.scheduledTime ? "pending" : existing.status,
    },
    include: {
      job: true,
      resume: true,
      coverLetter: true,
    },
  });

  return updatedApp;
}

/**
 * Cancel a scheduled application
 */
export async function cancelScheduledApplication(id: string, userId: string) {
  const existing = await prisma.scheduledApplication.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new Error("Scheduled application not found or access denied");
  }

  if (existing.status === "submitted") {
    throw new Error("Cannot cancel an already submitted application");
  }

  const cancelled = await prisma.scheduledApplication.update({
    where: { id },
    data: {
      status: "cancelled",
    },
    include: {
      job: true,
    },
  });

  return cancelled;
}

/**
 * Check if user can submit application (quality >= threshold)
 * Fetches the cached quality score from job_match_analysis table
 */
export async function checkCanSubmit(
  jobId: string,
  _resumeId: string | undefined,
  _coverLetterId: string | undefined,
  userId: string
): Promise<{
  canSubmit: boolean;
  qualityScore: number | null;
  message: string;
}> {
  try {
    // Fetch the cached quality score from job_match_analysis table
    const analysis = await prisma.job_match_analysis.findFirst({
      where: {
        job_id: jobId,
        user_id: userId,
      },
      orderBy: {
        analysis_date: "desc", // Get the most recent analysis
      },
    });

    if (!analysis || analysis.application_quality_score === null) {
      return {
        canSubmit: false,
        qualityScore: null,
        message:
          "No quality analysis found. Please analyze the application quality first in the Quality tab.",
      };
    }

    const qualityScore = analysis.application_quality_score;
    const canSubmit = qualityScore >= QUALITY_THRESHOLD;

    return {
      canSubmit,
      qualityScore,
      message: canSubmit
        ? `Quality score ${qualityScore} meets threshold of ${QUALITY_THRESHOLD}`
        : `Quality score ${qualityScore} is below threshold of ${QUALITY_THRESHOLD}`,
    };
  } catch (error) {
    console.error("Failed to check quality:", error);
    return {
      canSubmit: false,
      qualityScore: null,
      message: "Failed to fetch application quality",
    };
  }
}

/**
 * Submit a scheduled application immediately
 */
export async function submitScheduledApplicationNow(
  id: string,
  userId: string
) {
  const scheduledApp = await prisma.scheduledApplication.findFirst({
    where: { id, userId },
    include: { job: true },
  });

  if (!scheduledApp) {
    throw new Error("Scheduled application not found or access denied");
  }

  if (scheduledApp.status === "submitted") {
    throw new Error("Application already submitted");
  }

  if (scheduledApp.status === "cancelled") {
    throw new Error("Cannot submit a cancelled application");
  }

  // Check quality threshold
  const qualityCheck = await checkCanSubmit(
    scheduledApp.jobId,
    scheduledApp.resumeId || undefined,
    scheduledApp.coverLetterId || undefined,
    userId
  );

  if (!qualityCheck.canSubmit) {
    throw new Error(qualityCheck.message);
  }

  try {
    // Update job status to applied
    await prisma.jobOpportunity.update({
      where: { id: scheduledApp.jobId },
      data: {
        currentStatus: "applied",
        application_timestamp: new Date(),
        application_date: new Date(),
        resumeId: scheduledApp.resumeId,
        coverLetterId: scheduledApp.coverLetterId,
      },
    });

    // Create application history entry
    const now = new Date();
    await prisma.applicationHistory.create({
      data: {
        jobId: scheduledApp.jobId,
        status: "applied",
        timestamp: now,
        submission_day_of_week: now.getDay(),
        submission_hour: now.getHours(),
        notes: "Submitted from scheduled application",
      },
    });

    // Update scheduled application status
    await prisma.scheduledApplication.update({
      where: { id },
      data: {
        status: "submitted",
        submittedAt: now,
      },
    });

    return { success: true, submittedAt: now };
  } catch (error) {
    // Mark as failed
    await prisma.scheduledApplication.update({
      where: { id },
      data: {
        status: "failed",
        failureReason: error instanceof Error ? error.message : "Unknown error",
      },
    });

    throw error;
  }
}

/**
 * Get scheduled applications for a user
 */
export async function getScheduledApplications(
  userId: string,
  filters?: {
    status?: string;
    startDate?: Date;
    endDate?: Date;
  }
) {
  const where: any = { userId };

  if (filters?.status) {
    where.status = filters.status;
  }

  if (filters?.startDate || filters?.endDate) {
    where.scheduledTime = {};
    if (filters.startDate) {
      where.scheduledTime.gte = filters.startDate;
    }
    if (filters.endDate) {
      where.scheduledTime.lte = filters.endDate;
    }
  }

  const scheduled = await prisma.scheduledApplication.findMany({
    where,
    include: {
      job: {
        select: {
          id: true,
          title: true,
          company: true,
          location: true,
          deadline: true,
        },
      },
      resume: {
        select: {
          id: true,
          name: true,
        },
      },
      coverLetter: {
        select: {
          id: true,
          title: true,
        },
      },
    },
    orderBy: {
      scheduledTime: "asc",
    },
  });

  return scheduled;
}

/**
 * Get calendar events (scheduled applications and completed applications)
 */
export async function getCalendarEvents(
  userId: string,
  startDate: Date,
  endDate: Date
) {
  const [scheduledApps, completedApps] = await Promise.all([
    // Scheduled applications
    prisma.scheduledApplication.findMany({
      where: {
        userId,
        scheduledTime: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            company: true,
            location: true,
          },
        },
      },
    }),

    // Completed applications
    prisma.jobOpportunity.findMany({
      where: {
        userId,
        currentStatus: "applied",
        application_timestamp: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        id: true,
        title: true,
        company: true,
        location: true,
        application_timestamp: true,
        currentStatus: true,
      },
    }),
  ]);

  // Format events for calendar
  const events = [
    ...scheduledApps.map((app) => ({
      id: app.id,
      type: "scheduled" as const,
      title: `${app.job.title} at ${app.job.company}`,
      company: app.job.company,
      position: app.job.title,
      location: app.job.location,
      date: app.scheduledTime,
      status: app.status,
      jobId: app.jobId,
    })),
    ...completedApps.map((app) => ({
      id: app.id,
      type: "completed" as const,
      title: `${app.title} at ${app.company}`,
      company: app.company,
      position: app.title,
      location: app.location,
      date: app.application_timestamp,
      status: app.currentStatus,
      jobId: app.id,
    })),
  ];

  return events.sort((a, b) => a.date!.getTime() - b.date!.getTime());
}

/**
 * Get application timing best practices
 */
export function getApplicationTimingBestPractices() {
  return {
    threshold: QUALITY_THRESHOLD,
    bestTimes: {
      daysOfWeek: ["Tuesday", "Wednesday", "Thursday"],
      timeOfDay: "8:00 AM - 11:00 AM (local time)",
      avoid: [
        "Weekends",
        "Late evenings (after 6 PM)",
        "Mondays (high inbox volume)",
        "Fridays",
      ],
    },
    tips: [
      "Apply early in the week (Tuesday-Thursday) for better visibility",
      "Submit applications in the morning when hiring managers check emails",
      "Avoid weekends - applications may get buried by Monday morning",
      "Apply within the first week of job posting when possible",
      "Avoid late evenings - shows poor time management",
      "Consider company time zone when scheduling",
      "Apply at least 1 week before deadline for thoroughness impression",
    ],
    researchBased: [
      "Applications submitted on Tuesday have 30% higher response rates",
      "Morning submissions (8-11 AM) get 2x more views than afternoon",
      "Weekend applications have 50% lower response rates",
      "First 96 hours after posting get 5x more attention",
    ],
  };
}
