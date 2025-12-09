// controllers/coverLetter.controller.ts
import { Request, Response } from "express";
import { sendErrorResponse } from "../utils/errorResponse";
import { prisma } from "../db";

export const createCoverLetter = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { userId, jobId, title, content, tone, culture } = req.body;

    if (!userId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "User ID is required", [
        { field: "userId", message: "User ID is required" },
      ]);
      return;
    }

    if (!title) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Title is required", [
        { field: "title", message: "Title is required" },
      ]);
      return;
    }

    if (!content) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Content is required", [
        { field: "content", message: "Content is required" },
      ]);
      return;
    }

    const coverLetter = await prisma.cover_letters.create({
      data: {
        user_id: userId,
        job_id: jobId || null,
        title,
        content,
        tone: tone || null,
        culture: culture || null,
      },
    });

    res.status(201).json({
      success: true,
      data: coverLetter,
    });
  } catch (error) {
    console.error("[Create Cover Letter Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to create cover letter"
    );
  }
};

export const getCoverLetter = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const coverLetter = await prisma.cover_letters.findUnique({
      where: { id },
      include: {
        job_opportunity: true,
      },
    });

    if (!coverLetter) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Cover letter not found");
      return;
    }

    res.status(200).json({
      success: true,
      data: coverLetter,
    });
  } catch (error) {
    console.error("[Get Cover Letter Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to retrieve cover letter"
    );
  }
};

export const getCoverLettersByUserId = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { userId } = req.params;

    const coverLetters = await prisma.cover_letters.findMany({
      where: { user_id: userId },
      include: {
        job_opportunity: {
          select: {
            id: true,
            title: true,
            company: true,
          },
        },
      },
      orderBy: { created_at: "desc" },
    });

    res.status(200).json({
      success: true,
      data: coverLetters,
    });
  } catch (error) {
    console.error("[Get Cover Letters by User Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to retrieve cover letters"
    );
  }
};

export const getCoverLettersByJobId = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { jobId } = req.params;

    const coverLetters = await prisma.cover_letters.findMany({
      where: { job_id: jobId },
      orderBy: { created_at: "desc" },
    });

    res.status(200).json({
      success: true,
      data: coverLetters,
    });
  } catch (error) {
    console.error("[Get Cover Letters by Job Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to retrieve cover letters"
    );
  }
};

export const updateCoverLetter = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, content, tone, culture } = req.body;

    const coverLetter = await prisma.cover_letters.findUnique({
      where: { id },
    });

    if (!coverLetter) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Cover letter not found");
      return;
    }

    // Check if content actually changed
    const contentChanged = content !== undefined && content !== coverLetter.content;

    // If content changed, create a new version
    if (contentChanged) {
      const newVersionNumber = (coverLetter.current_version || 0) + 1;

      // Create version record with the NEW content
      await prisma.coverLetterVersion.create({
        data: {
          coverLetterId: id,
          versionNumber: newVersionNumber,
          content: content,
          title: title || coverLetter.title,
          changeNotes: 'Auto-saved',
        },
      });

      // Update with new version number
      const updated = await prisma.cover_letters.update({
        where: { id },
        data: {
          title: title || coverLetter.title,
          content: content || coverLetter.content,
          tone: tone !== undefined ? tone : coverLetter.tone,
          culture: culture !== undefined ? culture : coverLetter.culture,
          current_version: newVersionNumber,
        },
      });

      res.status(200).json({
        success: true,
        data: updated,
      });
    } else {
      // No content change, just update without versioning
      const updated = await prisma.cover_letters.update({
        where: { id },
        data: {
          title: title || coverLetter.title,
          content: content || coverLetter.content,
          tone: tone !== undefined ? tone : coverLetter.tone,
          culture: culture !== undefined ? culture : coverLetter.culture,
        },
      });

      res.status(200).json({
        success: true,
        data: updated,
      });
    }
  } catch (error) {
    console.error("[Update Cover Letter Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to update cover letter"
    );
  }
};

export const deleteCoverLetter = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    const coverLetter = await prisma.cover_letters.findUnique({
      where: { id },
    });

    if (!coverLetter) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Cover letter not found");
      return;
    }

    await prisma.cover_letters.delete({
      where: { id },
    });

    res.status(204).send();
  } catch (error) {
    console.error("[Delete Cover Letter Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to delete cover letter"
    );
  }
};

// ============================================
// VERSION MANAGEMENT
// ============================================

function extractUserId(req: Request): string | null {
  const anyReq = req as any;
  return anyReq.userId || anyReq.user?.id || anyReq.user?.userId || null;
}

export const getCoverLetterVersions = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = extractUserId(req);
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Unauthorized");
      return;
    }

    const coverLetter = await prisma.cover_letters.findUnique({
      where: { id },
      select: { user_id: true },
    });

    if (!coverLetter) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Cover letter not found");
      return;
    }

    if (coverLetter.user_id !== userId) {
      sendErrorResponse(res, 403, "FORBIDDEN", "Not authorized to view this cover letter");
      return;
    }

    const versions = await prisma.coverLetterVersion.findMany({
      where: { coverLetterId: id },
      orderBy: { versionNumber: "desc" },
      select: {
        id: true,
        versionNumber: true,
        title: true,
        changeNotes: true,
        createdAt: true,
      },
    });

    res.status(200).json({
      success: true,
      data: versions,
    });
  } catch (error) {
    console.error("[Get Cover Letter Versions Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch cover letter versions"
    );
  }
};

export const getCoverLetterVersion = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id, versionId } = req.params;
    const userId = extractUserId(req);
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Unauthorized");
      return;
    }

    const coverLetter = await prisma.cover_letters.findUnique({
      where: { id },
      select: { user_id: true },
    });

    if (!coverLetter) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Cover letter not found");
      return;
    }

    if (coverLetter.user_id !== userId) {
      sendErrorResponse(res, 403, "FORBIDDEN", "Not authorized to view this cover letter");
      return;
    }

    const version = await prisma.coverLetterVersion.findUnique({
      where: { id: versionId },
    });

    if (!version || version.coverLetterId !== id) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Version not found");
      return;
    }

    res.status(200).json({
      success: true,
      data: version,
    });
  } catch (error) {
    console.error("[Get Cover Letter Version Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch cover letter version"
    );
  }
};

export const saveCoverLetterVersion = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { changeNotes } = req.body;
    const userId = extractUserId(req);
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Unauthorized");
      return;
    }

    const coverLetter = await prisma.cover_letters.findUnique({
      where: { id },
    });

    if (!coverLetter) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Cover letter not found");
      return;
    }

    if (coverLetter.user_id !== userId) {
      sendErrorResponse(res, 403, "FORBIDDEN", "Not authorized to modify this cover letter");
      return;
    }

    // Create a new version with current content
    const newVersion = await prisma.coverLetterVersion.create({
      data: {
        coverLetterId: id,
        versionNumber: coverLetter.current_version,
        content: coverLetter.content as any,
        title: coverLetter.title,
        changeNotes: changeNotes || null,
      },
    });

    // Increment the version number on the cover letter
    await prisma.cover_letters.update({
      where: { id },
      data: {
        current_version: coverLetter.current_version + 1,
        updated_at: new Date(),
      },
    });

    res.status(201).json({
      success: true,
      data: {
        id: newVersion.id,
        versionNumber: newVersion.versionNumber,
        title: newVersion.title,
        changeNotes: newVersion.changeNotes,
        createdAt: newVersion.createdAt,
      },
    });
  } catch (error) {
    console.error("[Save Cover Letter Version Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to save cover letter version"
    );
  }
};

export const restoreCoverLetterVersion = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id, versionId } = req.params;
    const userId = extractUserId(req);
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Unauthorized");
      return;
    }

    const coverLetter = await prisma.cover_letters.findUnique({
      where: { id },
    });

    if (!coverLetter) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Cover letter not found");
      return;
    }

    if (coverLetter.user_id !== userId) {
      sendErrorResponse(res, 403, "FORBIDDEN", "Not authorized to modify this cover letter");
      return;
    }

    const version = await prisma.coverLetterVersion.findUnique({
      where: { id: versionId },
    });

    if (!version || version.coverLetterId !== id) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Version not found");
      return;
    }

    // Get the highest version number to avoid conflicts
    const latestVersion = await prisma.coverLetterVersion.findFirst({
      where: { coverLetterId: id },
      orderBy: { versionNumber: 'desc' },
      select: { versionNumber: true },
    });
    const nextVersionNumber = (latestVersion?.versionNumber || coverLetter.current_version || 0) + 1;

    // Save current state as a new version before restoring
    await prisma.coverLetterVersion.create({
      data: {
        coverLetterId: id,
        versionNumber: nextVersionNumber,
        content: coverLetter.content as any,
        title: coverLetter.title,
        changeNotes: `Auto-saved before restoring to version ${version.versionNumber}`,
      },
    });

    // Restore the content from the selected version
    const updated = await prisma.cover_letters.update({
      where: { id },
      data: {
        content: version.content as any,
        title: version.title,
        current_version: nextVersionNumber + 1,
        updated_at: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      data: {
        ...updated,
        restoredFromVersion: version.versionNumber,
      },
    });
  } catch (error) {
    console.error("[Restore Cover Letter Version Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to restore cover letter version"
    );
  }
};

export const archiveCoverLetter = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = extractUserId(req);
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Unauthorized");
      return;
    }

    const coverLetter = await prisma.cover_letters.findUnique({
      where: { id },
    });

    if (!coverLetter) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Cover letter not found");
      return;
    }

    if (coverLetter.user_id !== userId) {
      sendErrorResponse(res, 403, "FORBIDDEN", "Not authorized to modify this cover letter");
      return;
    }

    const updated = await prisma.cover_letters.update({
      where: { id },
      data: { is_archived: true },
    });

    res.status(200).json({
      success: true,
      message: "Cover letter archived",
      data: { id: updated.id },
    });
  } catch (error) {
    console.error("[Archive Cover Letter Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to archive cover letter"
    );
  }
};

export const unarchiveCoverLetter = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = extractUserId(req);
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Unauthorized");
      return;
    }

    const coverLetter = await prisma.cover_letters.findUnique({
      where: { id },
    });

    if (!coverLetter) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Cover letter not found");
      return;
    }

    if (coverLetter.user_id !== userId) {
      sendErrorResponse(res, 403, "FORBIDDEN", "Not authorized to modify this cover letter");
      return;
    }

    const updated = await prisma.cover_letters.update({
      where: { id },
      data: { is_archived: false },
    });

    res.status(200).json({
      success: true,
      message: "Cover letter unarchived",
      data: { id: updated.id },
    });
  } catch (error) {
    console.error("[Unarchive Cover Letter Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to unarchive cover letter"
    );
  }
};

export const getCoverLetterPerformanceStats = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = extractUserId(req);
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Unauthorized");
      return;
    }

    const coverLetters = await prisma.cover_letters.findMany({
      where: { user_id: userId, is_archived: false },
      select: { id: true, title: true },
    });

    const jobs = await prisma.jobOpportunity.findMany({
      where: {
        userId,
        coverLetterId: { not: null }
      },
      select: {
        id: true,
        coverLetterId: true,
        currentStatus: true,
        createdAt: true,
      },
    });

    const coverLetterStats = coverLetters.map(coverLetter => {
      const coverLetterJobs = jobs.filter(j => j.coverLetterId === coverLetter.id);
      const totalApplications = coverLetterJobs.length;

      const responses = coverLetterJobs.filter(j =>
        j.currentStatus && ['rejected', 'interview', 'phone_screen', 'offer', 'accepted'].includes(j.currentStatus)
      ).length;

      const interviews = coverLetterJobs.filter(j =>
        j.currentStatus && ['interview', 'phone_screen', 'offer', 'accepted'].includes(j.currentStatus)
      ).length;

      const offers = coverLetterJobs.filter(j =>
        j.currentStatus && ['offer', 'accepted'].includes(j.currentStatus)
      ).length;

      const responseRate = totalApplications > 0 ? Math.round((responses / totalApplications) * 100) : 0;
      const interviewRate = totalApplications > 0 ? Math.round((interviews / totalApplications) * 100) : 0;
      const offerRate = totalApplications > 0 ? Math.round((offers / totalApplications) * 100) : 0;

      return {
        coverLetterId: coverLetter.id,
        coverLetterName: coverLetter.title,
        totalApplications,
        responses,
        interviews,
        offers,
        responseRate,
        interviewRate,
        offerRate,
      };
    });

    const totalJobs = jobs.length;
    const totalResponses = jobs.filter(j =>
      j.currentStatus && ['rejected', 'interview', 'phone_screen', 'offer', 'accepted'].includes(j.currentStatus)
    ).length;
    const totalInterviews = jobs.filter(j =>
      j.currentStatus && ['interview', 'phone_screen', 'offer', 'accepted'].includes(j.currentStatus)
    ).length;
    const totalOffers = jobs.filter(j =>
      j.currentStatus && ['offer', 'accepted'].includes(j.currentStatus)
    ).length;

    const allUserJobs = await prisma.jobOpportunity.count({
      where: { userId },
    });
    const unlinkedJobsCount = allUserJobs - jobs.length;

    res.status(200).json({
      success: true,
      data: {
        coverLetterStats: coverLetterStats.filter(c => c.totalApplications > 0),
        allCoverLetters: coverLetterStats,
        overall: {
          totalApplications: totalJobs,
          responses: totalResponses,
          interviews: totalInterviews,
          offers: totalOffers,
          responseRate: totalJobs > 0 ? Math.round((totalResponses / totalJobs) * 100) : 0,
          interviewRate: totalJobs > 0 ? Math.round((totalInterviews / totalJobs) * 100) : 0,
          offerRate: totalJobs > 0 ? Math.round((totalOffers / totalJobs) * 100) : 0,
        },
        unlinkedJobsCount,
      },
    });
  } catch (error) {
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get cover letter performance stats"
    );
  }
};
