// routes/jobLocation.routes.ts
import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import {
  geocodeAddress,
  setHomeLocation,
  getHomeLocation,
  geocodeJob,
  geocodeAllJobs,
  getJobsForMap,
  getJobCommute,
  compareJobLocations,
  updateJobLocationType,
  getGeocodingCacheStats,
  cleanupCache,
} from "../controllers/jobLocation.controller";

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// Geocoding endpoints
router.post("/geocode", geocodeAddress);

// User home location
router.get("/home", getHomeLocation);
router.post("/home", setHomeLocation);

// Job location endpoints
router.get("/jobs", getJobsForMap);
router.post("/jobs/geocode-all", geocodeAllJobs);
router.post("/jobs/:jobId/geocode", geocodeJob);
router.get("/jobs/:jobId/commute", getJobCommute);
router.patch("/jobs/:jobId/type", updateJobLocationType);

// Compare locations
router.post("/compare", compareJobLocations);

// Cache management (admin)
router.get("/cache/stats", getGeocodingCacheStats);
router.delete("/cache/expired", cleanupCache);

export default router;
