// controllers/jobOpportunity.controller.ts
import { Response } from "express";
import { prisma } from "../db";
import { Prisma } from "@prisma/client";
import {
  validateJobOpportunity,
  validateJobOpportunityUpdate,
} from "../validators/jobOpportunity.validator";
import { sendErrorResponse } from "../utils/errorResponse";
import { AuthRequest } from "../middleware/auth.middleware";
import CacheService from "../services/cache.service";

// Helper function to link job to A/B test if the resume/cover letter is part of an active test
async function linkJobToABTest(jobId: string, userId: string, resumeId?: string | null, coverLetterId?: string | null) {
  console.log('[A/B Test] linkJobToABTest called:', { jobId, userId, resumeId, coverLetterId });

  if (!resumeId && !coverLetterId) {
    console.log('[A/B Test] No resumeId or coverLetterId provided, skipping');
    return;
  }

  try {
    // Find active A/B tests that include this resume or cover letter
    const activeTests = await prisma.aBTest.findMany({
      where: {
        userId,
        status: 'active',
      },
      include: {
        variants: true,
      },
    });

    console.log('[A/B Test] Found active tests:', activeTests.length);

    for (const test of activeTests) {
      // Find the variant that matches the resume/cover letter used
      const matchingVariant = test.variants.find(v => {
        if (test.testType === 'resume' && resumeId) {
          return v.resumeId === resumeId;
        }
        if (test.testType === 'cover_letter' && coverLetterId) {
          return v.coverLetterId === coverLetterId;
        }
        if (test.testType === 'both') {
          return (resumeId && v.resumeId === resumeId) || (coverLetterId && v.coverLetterId === coverLetterId);
        }
        return false;
      });

      if (matchingVariant) {
        console.log('[A/B Test] Found matching variant:', matchingVariant.id, matchingVariant.name);

        // Check if result already exists for this job
        const existingResult = await prisma.aBTestResult.findFirst({
          where: {
            variantId: matchingVariant.id,
            jobId,
          },
        });

        if (!existingResult) {
          // Create the A/B test result
          console.log('[A/B Test] Creating new result for variant:', matchingVariant.id);
          await prisma.aBTestResult.create({
            data: {
              variantId: matchingVariant.id,
              jobId,
              applicationDate: new Date(),
              responseReceived: false,
              interviewInvite: false,
              offerReceived: false,
            },
          });
          console.log('[A/B Test] Result created successfully');
        } else {
          console.log('[A/B Test] Result already exists, skipping');
        }
      } else {
        console.log('[A/B Test] No matching variant found in test:', test.id, test.name);
        console.log('[A/B Test] Test variants:', test.variants.map(v => ({ id: v.id, resumeId: v.resumeId, coverLetterId: v.coverLetterId })));
      }
    }
  } catch (error) {
    console.error('Error linking job to A/B test:', error);
    // Don't fail the job creation if A/B test linking fails
  }
}

// Helper function to update A/B test results when job status changes
async function updateABTestResults(jobId: string, status: string, offerReceived?: boolean) {
  try {
    // Find any A/B test results linked to this job
    const results = await prisma.aBTestResult.findMany({
      where: { jobId },
    });

    for (const result of results) {
      const updates: any = {};

      // Map job statuses to A/B test result fields
      if (status === 'rejected' || status === 'interview' || status === 'offer' || status === 'accepted') {
        updates.responseReceived = true;
        updates.responseDate = new Date();
      }

      if (status === 'interview') {
        updates.interviewInvite = true;
        updates.responseType = 'interview';
      }

      if (status === 'offer' || status === 'accepted' || offerReceived) {
        updates.offerReceived = true;
        updates.responseType = 'offer';
      }

      if (status === 'rejected') {
        updates.responseType = 'rejected';
      }

      // Calculate days to response
      if (updates.responseReceived && updates.responseDate) {
        const daysToResponse = Math.floor(
          (updates.responseDate.getTime() - result.applicationDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        updates.daysToResponse = daysToResponse;
      }

      if (Object.keys(updates).length > 0) {
        await prisma.aBTestResult.update({
          where: { id: result.id },
          data: updates,
        });
      }
    }
  } catch (error) {
    console.error('Error updating A/B test results:', error);
  }
}

export const createJobOpportunity = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;

    const validationErrors = validateJobOpportunity({ ...req.body, userId });
    if (validationErrors.length > 0) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Invalid input data",
        validationErrors
      );
      return;
    }

    // Auto-set version labels from resume/cover letter names if not explicitly provided
    const jobData: any = { ...req.body, userId };
    
    if (req.body.resumeId && !req.body.resume_version_label) {
      try {
        const resume = await prisma.resume.findUnique({
          where: { id: req.body.resumeId },
          select: { name: true },
        });
        if (resume) {
          jobData.resume_version_label = resume.name;
        }
      } catch (error) {
        console.error("Error fetching resume for version label:", error);
        // Continue without setting label if resume fetch fails
      }
    }

    if (req.body.coverLetterId && !req.body.cover_letter_version_label) {
      try {
        const coverLetter = await prisma.cover_letters.findUnique({
          where: { id: req.body.coverLetterId },
          select: { title: true },
        });
        if (coverLetter) {
          jobData.cover_letter_version_label = coverLetter.title;
        }
      } catch (error) {
        console.error("Error fetching cover letter for version label:", error);
        // Continue without setting label if cover letter fetch fails
      }
    }

    const jobOpportunity = await prisma.jobOpportunity.create({
      data: jobData,
    });

    // UC-063: Company research is automatically triggered by the frontend
    // after job creation (see jobManagement.tsx handleSubmit)
    // This ensures the response is sent immediately and research happens in background

    // Link job to A/B test if resume/cover letter is part of an active test
    await linkJobToABTest(jobOpportunity.id, userId, req.body.resumeId, req.body.coverLetterId);

    // Invalidate user's job list cache
    await CacheService.deletePattern(`http:*:/api/job-opportunities/user/${userId}`);

    res.status(201).json(jobOpportunity);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
        return;
      }
    }
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to create job opportunity"
    );
  }
};

export const getJobOpportunity = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const jobOpportunity = await prisma.jobOpportunity.findUnique({
      where: { id },
      include: {
        jobContacts: true,
        applicationHistory: {
          orderBy: { timestamp: "desc" },
        },
      },
    });

    if (!jobOpportunity) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    if (jobOpportunity.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to access this job opportunity"
      );
      return;
    }

    res.json(jobOpportunity);
  } catch (error) {
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch job opportunity"
    );
  }
};

export const getJobOpportunitiesByUserId = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const authenticatedUserId = req.userId!;
    const { userId } = req.params;

    if (authenticatedUserId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to access these job opportunities"
      );
      return;
    }

    const jobOpportunities = await prisma.jobOpportunity.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        jobContacts: true,
        applicationHistory: {
          orderBy: { timestamp: "desc" },
          take: 1,
        },
      },
    });
    res.json(jobOpportunities);
  } catch (error) {
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch job opportunities"
    );
  }
};

export const updateJobOpportunity = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const existingJob = await prisma.jobOpportunity.findUnique({
      where: { id },
    });

    if (!existingJob) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    if (existingJob.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to update this job opportunity"
      );
      return;
    }

    const validationErrors = validateJobOpportunityUpdate(req.body);
    if (validationErrors.length > 0) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Invalid input data",
        validationErrors
      );
      return;
    }

    // If location changed, clear the geocoded coordinates so it can be re-geocoded
    const updateData: any = { ...req.body };
    if (req.body.location && req.body.location !== existingJob.location) {
      updateData.locationLatitude = null;
      updateData.locationLongitude = null;
      updateData.locationTimezone = null;
    }

    // Auto-set version labels from resume/cover letter names if resumeId/coverLetterId changed
    if (req.body.resumeId && req.body.resumeId !== existingJob.resumeId && !req.body.resume_version_label) {
      try {
        const resume = await prisma.resume.findUnique({
          where: { id: req.body.resumeId },
          select: { name: true },
        });
        if (resume) {
          updateData.resume_version_label = resume.name;
        }
      } catch (error) {
        console.error("Error fetching resume for version label:", error);
      }
    }

    if (req.body.coverLetterId && req.body.coverLetterId !== existingJob.coverLetterId && !req.body.cover_letter_version_label) {
      try {
        const coverLetter = await prisma.cover_letters.findUnique({
          where: { id: req.body.coverLetterId },
          select: { title: true },
        });
        if (coverLetter) {
          updateData.cover_letter_version_label = coverLetter.title;
        }
      } catch (error) {
        console.error("Error fetching cover letter for version label:", error);
      }
    }

    // Auto-calculate days_to_first_response if first_response_date is set
    if (req.body.first_response_date && !req.body.days_to_first_response) {
      const applicationDate =
        existingJob.application_date ||
        (existingJob.application_timestamp
          ? new Date(existingJob.application_timestamp)
          : null);

      if (applicationDate) {
        const responseDate = new Date(req.body.first_response_date);
        const diffTime =
          responseDate.getTime() - new Date(applicationDate).getTime();
        const daysToResponse = Math.floor(
          diffTime / (1000 * 60 * 60 * 24)
        );
        if (daysToResponse >= 0) {
          updateData.days_to_first_response = daysToResponse;
        }
      }
    }

    // Set outcome_marked_at if application_outcome is being set
    if (req.body.application_outcome && !req.body.outcome_marked_at) {
      updateData.outcome_marked_at = new Date();
    }

    const jobOpportunity = await prisma.jobOpportunity.update({
      where: { id },
      data: updateData,
    });

    // If resume/cover letter was added/changed, link to A/B test
    if (req.body.resumeId || req.body.coverLetterId) {
      await linkJobToABTest(id, userId, req.body.resumeId || existingJob.resumeId, req.body.coverLetterId || existingJob.coverLetterId);
    }

    // If status changed, update A/B test results
    if (req.body.currentStatus && req.body.currentStatus !== existingJob.currentStatus) {
      await updateABTestResults(id, req.body.currentStatus, req.body.offer_received);
    }

    // Invalidate cache for this specific job and user's job list
    await CacheService.deletePattern(`http:*:/api/job-opportunities/${id}`);
    await CacheService.deletePattern(`http:*:/api/job-opportunities/user/${userId}`);

    res.json(jobOpportunity);
  } catch (error) {
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to update job opportunity"
    );
  }
};

export const deleteJobOpportunity = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const existingJob = await prisma.jobOpportunity.findUnique({
      where: { id },
    });

    if (!existingJob) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    if (existingJob.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to delete this job opportunity"
      );
      return;
    }

    await prisma.jobOpportunity.delete({
      where: { id },
    });

    // Invalidate cache for this specific job and user's job list
    await CacheService.deletePattern(`http:*:/api/job-opportunities/${id}`);
    await CacheService.deletePattern(`http:*:/api/job-opportunities/user/${userId}`);

    res.status(204).send();
  } catch (error) {
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to delete job opportunity"
    );
  }
};
