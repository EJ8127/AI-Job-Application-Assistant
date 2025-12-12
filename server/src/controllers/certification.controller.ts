import { Response } from "express";
import { prisma } from "../db";
import { Prisma } from "@prisma/client";
import {
  validateCertification,
  validateCertificationUpdate,
} from "../validators/certification.validator";
import { sendErrorResponse } from "../utils/errorResponse";
import { AuthRequest } from "../middleware/auth.middleware";
import { badgeUpload } from "../middleware/upload.middleware";
import fs from "fs";
import path from "path";

// Export the upload middleware for use in routes
export const uploadBadgeImage = badgeUpload.single("badgeImage");

export const createCertification = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;

    const validationErrors = validateCertification({ ...req.body, userId });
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

    const certification = await prisma.certification.create({
      data: { ...req.body, userId },
    });
    res.status(201).json(certification);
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
      "Failed to create certification"
    );
  }
};

export const getCertification = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const certification = await prisma.certification.findUnique({
      where: { id },
      include: {
        userProfile: {
          select: {
            userId: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!certification) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Certification not found");
      return;
    }

    if (certification.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to access this certification"
      );
      return;
    }

    res.json(certification);
  } catch (error) {
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch certification"
    );
  }
};

export const getCertificationsByUserId = async (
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
        "Not authorized to access these certifications"
      );
      return;
    }

    const { category, platform } = req.query;

    const where: any = { userId };

    if (category) {
      where.category = category;
    }

    if (platform) {
      where.issuingOrganization = {
        contains: platform as string,
        mode: 'insensitive'
      };
    }

    const certifications = await prisma.certification.findMany({
      where,
      orderBy: [
        { displayOrder: 'asc' },
        { issueDate: "desc" }
      ],
    });
    res.json(certifications);
  } catch (error) {
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch certifications"
    );
  }
};

export const getPublicCertifications = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { userId } = req.params;

    const certifications = await prisma.certification.findMany({
      where: {
        userId,
        isVisible: true
      },
      orderBy: [
        { displayOrder: 'asc' },
        { issueDate: "desc" }
      ],
      select: {
        id: true,
        name: true,
        issuingOrganization: true,
        category: true,
        customCategory: true,
        description: true,
        badgeImageUrl: true,
        verificationUrl: true,
        score: true,
        percentile: true,
        skillsValidated: true,
        issueDate: true,
        expirationDate: true,
        doesNotExpire: true,
      }
    });
    res.json(certifications);
  } catch (error) {
    console.error("Error fetching public certifications:", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch certifications"
    );
  }
};

export const reorderCertifications = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { certificationIds } = req.body;

    if (!Array.isArray(certificationIds)) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "certificationIds must be an array"
      );
      return;
    }

    // Verify all certifications belong to user
    const certifications = await prisma.certification.findMany({
      where: {
        id: { in: certificationIds },
        userId
      }
    });

    if (certifications.length !== certificationIds.length) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to reorder some of these certifications"
      );
      return;
    }

    // Update display order for each certification
    await Promise.all(
      certificationIds.map((id: string, index: number) =>
        prisma.certification.update({
          where: { id },
          data: { displayOrder: index }
        })
      )
    );

    res.json({ message: "Certifications reordered successfully" });
  } catch (error) {
    console.error("Error reordering certifications:", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to reorder certifications"
    );
  }
};

export const updateCertification = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const existingCertification = await prisma.certification.findUnique({
      where: { id },
    });

    if (!existingCertification) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Certification not found");
      return;
    }

    if (existingCertification.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to update this certification"
      );
      return;
    }

    const validationErrors = validateCertificationUpdate(req.body);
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

    const certification = await prisma.certification.update({
      where: { id },
      data: req.body,
    });
    res.json(certification);
  } catch (error) {
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to update certification"
    );
  }
};

export const deleteCertification = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const existingCertification = await prisma.certification.findUnique({
      where: { id },
    });

    if (!existingCertification) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Certification not found");
      return;
    }

    if (existingCertification.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to delete this certification"
      );
      return;
    }

    await prisma.certification.delete({
      where: { id },
    });
    res.status(204).send();
  } catch (error) {
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to delete certification"
    );
  }
};

export const uploadBadge = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;

    if (!req.file) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "No image file uploaded", [
        { field: "badgeImage", message: "Badge image is required" },
      ]);
      return;
    }

    // Return the URL path to access the uploaded image
    const badgeImageUrl = `/uploads/badges/${req.file.filename}`;

    res.status(200).json({
      badgeImageUrl,
      message: "Badge image uploaded successfully",
    });
  } catch (error) {
    console.error("Error uploading badge image:", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to upload badge image"
    );
  }
};

export const deleteBadgeImage = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    // Verify certification belongs to user
    const certification = await prisma.certification.findUnique({
      where: { id },
    });

    if (!certification) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Certification not found");
      return;
    }

    if (certification.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to modify this certification"
      );
      return;
    }

    // Delete the image file if it exists and is a local upload
    if (certification.badgeImageUrl && certification.badgeImageUrl.startsWith("/uploads/badges/")) {
      const filename = certification.badgeImageUrl.replace("/uploads/badges/", "");
      const filePath = path.join(__dirname, "../../uploads/badges", filename);

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    // Update certification to remove badge URL
    await prisma.certification.update({
      where: { id },
      data: { badgeImageUrl: null },
    });

    res.status(200).json({ message: "Badge image deleted successfully" });
  } catch (error) {
    console.error("Error deleting badge image:", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to delete badge image"
    );
  }
};
