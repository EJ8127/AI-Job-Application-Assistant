import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { sendErrorResponse } from "../utils/errorResponse";
import {
  geocodeLocation,
  geocodeJobLocation,
  setUserHomeLocation,
  getJobsWithLocations,
  batchGeocodeJobs,
  calculateCommuteInfo,
  getCacheStats,
  cleanupExpiredCache,
} from "../services/geocodingService";
import { prisma } from "../db";

export const geocodeAddress = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { address } = req.body;

    if (!address || typeof address !== "string") {
      sendErrorResponse(res, 400, "INVALID_INPUT", "Address is required");
      return;
    }

    const result = await geocodeLocation(address);

    if (!result) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Could not geocode the address");
      return;
    }

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("[JobLocation] Geocode error:", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to geocode address");
  }
};

export const setHomeLocation = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { address } = req.body;

    if (!address || typeof address !== "string") {
      sendErrorResponse(res, 400, "INVALID_INPUT", "Address is required");
      return;
    }

    const result = await setUserHomeLocation(userId, address);

    if (!result) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Could not geocode the home address");
      return;
    }

    res.status(200).json({
      success: true,
      message: "Home location set successfully",
      data: result,
    });
  } catch (error) {
    console.error("[JobLocation] Set home error:", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to set home location");
  }
};

export const getHomeLocation = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const profile = await prisma.userProfile.findUnique({
      where: { userId },
      select: {
        homeLatitude: true,
        homeLongitude: true,
        homeTimezone: true,
        locationCity: true,
        locationState: true,
        locationCountry: true,
      },
    });

    if (!profile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        latitude: profile.homeLatitude ? Number(profile.homeLatitude) : null,
        longitude: profile.homeLongitude ? Number(profile.homeLongitude) : null,
        timezone: profile.homeTimezone,
        city: profile.locationCity,
        state: profile.locationState,
        country: profile.locationCountry,
      },
    });
  } catch (error) {
    console.error("[JobLocation] Get home error:", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to get home location");
  }
};

export const geocodeJob = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { jobId } = req.params;
    const { forceRefresh } = req.body;

    const job = await prisma.jobOpportunity.findFirst({
      where: { id: jobId, userId },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job not found");
      return;
    }

    const success = await geocodeJobLocation(jobId, forceRefresh !== false);

    if (!success) {
      sendErrorResponse(res, 400, "GEOCODE_FAILED", "Could not geocode job location");
      return;
    }

    const updatedJob = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
    });

    res.status(200).json({
      success: true,
      message: "Job location geocoded successfully",
      data: {
        latitude: updatedJob?.locationLatitude ? Number(updatedJob.locationLatitude) : null,
        longitude: updatedJob?.locationLongitude ? Number(updatedJob.locationLongitude) : null,
        timezone: updatedJob?.locationTimezone,
        locationType: updatedJob?.locationType,
      },
    });
  } catch (error) {
    console.error("[JobLocation] Geocode job error:", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to geocode job");
  }
};

export const geocodeAllJobs = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const jobs = await prisma.jobOpportunity.findMany({
      where: {
        userId,
        locationLatitude: null,
        location: { not: null },
      },
      select: { id: true },
    });

    if (jobs.length === 0) {
      res.status(200).json({
        success: true,
        message: "No jobs to geocode",
        data: { success: 0, failed: 0 },
      });
      return;
    }

    const result = await batchGeocodeJobs(jobs.map(j => j.id));

    res.status(200).json({
      success: true,
      message: `Geocoded ${result.success} of ${jobs.length} jobs`,
      data: result,
    });
  } catch (error) {
    console.error("[JobLocation] Batch geocode error:", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to batch geocode jobs");
  }
};

export const getJobsForMap = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { maxDistanceKm, locationType } = req.query;

    const options = {
      maxDistanceKm: maxDistanceKm ? parseInt(maxDistanceKm as string) : undefined,
      locationType: locationType as string | undefined,
    };

    const results = await getJobsWithLocations(userId, options);

    const mapData = results.map(({ job, commuteInfo }) => ({
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      locationType: job.locationType,
      status: job.currentStatus,
      latitude: job.locationLatitude ? Number(job.locationLatitude) : null,
      longitude: job.locationLongitude ? Number(job.locationLongitude) : null,
      timezone: job.locationTimezone,
      commute: commuteInfo,
    }));

    res.status(200).json({ success: true, data: mapData });
  } catch (error) {
    console.error("[JobLocation] Get jobs for map error:", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to get jobs");
  }
};

export const getJobCommute = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { jobId } = req.params;

    const profile = await prisma.userProfile.findUnique({
      where: { userId },
      select: { homeLatitude: true, homeLongitude: true },
    });

    if (!profile?.homeLatitude || !profile?.homeLongitude) {
      sendErrorResponse(res, 400, "NO_HOME_LOCATION", "Home location not set");
      return;
    }

    const job = await prisma.jobOpportunity.findFirst({
      where: { id: jobId, userId },
      select: {
        id: true,
        title: true,
        company: true,
        location: true,
        locationLatitude: true,
        locationLongitude: true,
        locationType: true,
      },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job not found");
      return;
    }

    if (job.locationType === "remote") {
      res.status(200).json({
        success: true,
        data: {
          job: {
            id: job.id,
            title: job.title,
            company: job.company,
            location: job.location,
            locationType: job.locationType,
          },
          commute: null,
          message: "Remote job - no commute required",
        },
      });
      return;
    }

    if (!job.locationLatitude || !job.locationLongitude) {
      sendErrorResponse(res, 400, "NO_JOB_LOCATION", "Job location not geocoded");
      return;
    }

    const commuteInfo = calculateCommuteInfo(
      Number(profile.homeLatitude),
      Number(profile.homeLongitude),
      Number(job.locationLatitude),
      Number(job.locationLongitude)
    );

    res.status(200).json({
      success: true,
      data: {
        job: {
          id: job.id,
          title: job.title,
          company: job.company,
          location: job.location,
          locationType: job.locationType,
        },
        commute: commuteInfo,
      },
    });
  } catch (error) {
    console.error("[JobLocation] Get job commute error:", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to get commute info");
  }
};

export const compareJobLocations = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { jobIds } = req.body;

    if (!Array.isArray(jobIds) || jobIds.length < 2) {
      sendErrorResponse(res, 400, "INVALID_INPUT", "At least 2 job IDs required");
      return;
    }

    const profile = await prisma.userProfile.findUnique({
      where: { userId },
      select: { homeLatitude: true, homeLongitude: true, homeTimezone: true },
    });

    const jobs = await prisma.jobOpportunity.findMany({
      where: { id: { in: jobIds }, userId },
      select: {
        id: true,
        title: true,
        company: true,
        location: true,
        locationLatitude: true,
        locationLongitude: true,
        locationTimezone: true,
        locationType: true,
      },
    });

    const homeLatitude = profile?.homeLatitude ? Number(profile.homeLatitude) : null;
    const homeLongitude = profile?.homeLongitude ? Number(profile.homeLongitude) : null;

    const comparison = jobs.map((job) => {
      let commuteInfo = null;

      if (
        homeLatitude !== null &&
        homeLongitude !== null &&
        job.locationLatitude &&
        job.locationLongitude
      ) {
        commuteInfo = calculateCommuteInfo(
          homeLatitude,
          homeLongitude,
          Number(job.locationLatitude),
          Number(job.locationLongitude)
        );
      }

      return {
        id: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        locationType: job.locationType,
        latitude: job.locationLatitude ? Number(job.locationLatitude) : null,
        longitude: job.locationLongitude ? Number(job.locationLongitude) : null,
        timezone: job.locationTimezone,
        commute: commuteInfo,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        homeLocation: {
          latitude: homeLatitude,
          longitude: homeLongitude,
          timezone: profile?.homeTimezone,
        },
        jobs: comparison,
      },
    });
  } catch (error) {
    console.error("[JobLocation] Compare locations error:", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to compare locations");
  }
};

export const updateJobLocationType = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "User not authenticated");
      return;
    }

    const { jobId } = req.params;
    const { locationType } = req.body;

    const validTypes = ["remote", "hybrid", "on_site"];
    if (!validTypes.includes(locationType)) {
      sendErrorResponse(
        res,
        400,
        "INVALID_INPUT",
        `Location type must be one of: ${validTypes.join(", ")}`
      );
      return;
    }

    const job = await prisma.jobOpportunity.findFirst({
      where: { id: jobId, userId },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job not found");
      return;
    }

    await prisma.jobOpportunity.update({
      where: { id: jobId },
      data: { locationType },
    });

    res.status(200).json({ success: true, message: "Location type updated successfully" });
  } catch (error) {
    console.error("[JobLocation] Update location type error:", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to update location type");
  }
};

export const getGeocodingCacheStats = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const stats = await getCacheStats();
    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    console.error("[JobLocation] Cache stats error:", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to get cache stats");
  }
};

export const cleanupCache = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const deleted = await cleanupExpiredCache();
    res.status(200).json({
      success: true,
      message: `Deleted ${deleted} expired cache entries`,
      data: { deletedCount: deleted },
    });
  } catch (error) {
    console.error("[JobLocation] Cache cleanup error:", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to cleanup cache");
  }
};
