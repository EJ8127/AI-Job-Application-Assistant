// controllers/blsBenchmarks.controller.ts

import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { sendErrorResponse } from "../utils/errorResponse";
import prisma from "../config/database";
import { BLSService } from "../services/blsService";
import { SOCMappingService } from "../services/socMappingService";
import { lookupMetroAreaByCity } from "../services/metroAreaService";
import { parseLocation } from "../utils/locationParser";

const blsService = new BLSService();
const socMappingService = new SOCMappingService();

// Cache TTL: 90 days (BLS data updates annually)
const CACHE_TTL_DAYS = 90;

interface BenchmarkResponse {
  socCode: string;
  socTitle: string;
  metroArea: string | null;
  dataYear: number;
  percentiles: {
    p25: number;
    p50: number;
    p75: number;
    p90?: number;
  };
  employmentCount?: number;
  currency: string;
  lastUpdated: string;
  disclaimer: string;
  cached: boolean;
}

/**
 * GET /api/bls-benchmarks/job/:jobId
 * Get salary benchmarks for a specific job opportunity
 */
export const getBenchmarksForJob = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { jobId } = req.params;
    const userId = req.userId!;

    // Fetch job from database
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    // Verify ownership
    if (job.userId !== userId) {
      sendErrorResponse(res, 403, "FORBIDDEN", "Access denied");
      return;
    }

    // Extract job title and location
    const jobTitle = job.title;
    const location = job.location;

    if (!jobTitle) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job title is required");
      return;
    }

    // Process the benchmark request
    const benchmarkData = await fetchBenchmarkData(jobTitle, location);

    res.status(200).json({
      success: true,
      data: benchmarkData,
    });
  } catch (error: any) {
    console.error("[BLS Benchmarks] Error fetching job benchmarks:", error);

    if (error.message?.includes("No data available")) {
      sendErrorResponse(
        res,
        404,
        "NO_DATA_AVAILABLE",
        "BLS does not have salary data for this occupation in the specified location"
      );
      return;
    }

    if (error.message?.includes("rate limit")) {
      sendErrorResponse(
        res,
        429,
        "RATE_LIMIT",
        "BLS API rate limit exceeded. Please try again later."
      );
      return;
    }

    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch salary benchmarks"
    );
  }
};

/**
 * POST /api/bls-benchmarks/lookup
 * Manual lookup of salary benchmarks by job title and location
 */
export const lookupBenchmarks = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { jobTitle, city, state } = req.body;

    if (!jobTitle) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job title is required");
      return;
    }

    // Construct location string
    const location =
      city && state ? `${city}, ${state}` : city || state || null;

    // Process the benchmark request
    const benchmarkData = await fetchBenchmarkData(jobTitle, location);

    res.status(200).json({
      success: true,
      data: benchmarkData,
    });
  } catch (error: any) {
    console.error("[BLS Benchmarks] Error in manual lookup:", error);

    if (error.message?.includes("No data available")) {
      sendErrorResponse(
        res,
        404,
        "NO_DATA_AVAILABLE",
        "BLS does not have salary data for this occupation in the specified location"
      );
      return;
    }

    if (error.message?.includes("rate limit")) {
      sendErrorResponse(
        res,
        429,
        "RATE_LIMIT",
        "BLS API rate limit exceeded. Please try again later."
      );
      return;
    }

    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch salary benchmarks"
    );
  }
};

/**
 * Core function to fetch benchmark data with caching
 */
async function fetchBenchmarkData(
  jobTitle: string,
  location: string | null
): Promise<BenchmarkResponse> {
  // Step 1: Map job title to SOC code
  console.log(`[BLS Benchmarks] Mapping job title: ${jobTitle}`);
  const socMapping = await socMappingService.mapJobTitleToSOC(jobTitle);
  console.log(
    `[BLS Benchmarks] Mapped to SOC: ${socMapping.socCode} - ${socMapping.socTitle}`
  );

  // Step 2: Parse location to get state
  const parsedLocation = parseLocation(location);
  const stateCode = parsedLocation.stateCode;

  // Step 2.5: Lookup metro area if city is available
  const metroArea = lookupMetroAreaByCity(parsedLocation.city, stateCode);
  const metroAreaCode = metroArea?.code || null;

  if (stateCode) {
    console.log(`[BLS Benchmarks] Using state-level data for ${stateCode}`);
  } else {
    console.log(`[BLS Benchmarks] Using national average data`);
  }

  // Step 3: Check cache
  const cacheKey = {
    socCode: socMapping.socCode,
    stateCode: stateCode || null,
    metroAreaCode: metroAreaCode,
  };

  const cacheCutoff = new Date();
  cacheCutoff.setDate(cacheCutoff.getDate() - CACHE_TTL_DAYS);

  const cached = await prisma.salaryMarketBenchmark.findFirst({
    where: {
      socCode: cacheKey.socCode,
      metroAreaCode: cacheKey.metroAreaCode,
      lastUpdated: {
        gte: cacheCutoff,
      },
    },
    orderBy: {
      lastUpdated: "desc",
    },
  });

  if (cached) {
    console.log(
      `[BLS Benchmarks] Cache hit! Returning cached data from ${cached.lastUpdated}`
    );
    const displayName =
      cached.metroAreaName ||
      (stateCode
        ? parsedLocation.state || stateCode
        : "United States (National Average)");
    return formatCachedData(cached, socMapping.socTitle, displayName);
  }

  console.log(`[BLS Benchmarks] Cache miss. Fetching from file...`);

  // Step 4: Fetch from OEWS file (state-specific or national)
  const blsData = await blsService.fetchSalaryData(
    socMapping.socCode,
    socMapping.socTitle,
    stateCode || undefined,
    parsedLocation.state || undefined
  );

  // Step 5: Store in cache
  await prisma.salaryMarketBenchmark.upsert({
    where: {
      industry_roleLevel_locationCity_locationState_locationCountry: {
        industry: "Technology", // Default for now
        roleLevel: "mid", // Must be: entry, mid, or senior
        locationCity: parsedLocation.city || "National",
        locationState: parsedLocation.state || "All States",
        locationCountry: "USA",
      },
    },
    create: {
      industry: "Technology",
      roleLevel: "mid",
      locationCity: parsedLocation.city || "National",
      locationState: parsedLocation.state || "All States",
      locationCountry: "USA",
      percentile25: blsData.percentiles.p25 || 0,
      percentile50: blsData.percentiles.p50,
      percentile75: blsData.percentiles.p75 || 0,
      percentile90: blsData.percentiles.p90,
      sampleSize: blsData.employmentCount,
      source: stateCode ? `BLS OEWS ${stateCode}` : "BLS OEWS National Average",
      socCode: blsData.socCode,
      socTitle: blsData.socTitle,
      metroAreaCode: stateCode,
      metroAreaName: blsData.metroAreaName,
      dataYear: blsData.dataYear,
      employmentCount: blsData.employmentCount,
      lastUpdated: new Date(),
    },
    update: {
      percentile25: blsData.percentiles.p25 || 0,
      percentile50: blsData.percentiles.p50,
      percentile75: blsData.percentiles.p75 || 0,
      percentile90: blsData.percentiles.p90,
      sampleSize: blsData.employmentCount,
      source: "BLS OEWS National Average",
      socCode: blsData.socCode,
      socTitle: blsData.socTitle,
      metroAreaCode: null,
      metroAreaName: "United States (National Average)",
      dataYear: blsData.dataYear,
      employmentCount: blsData.employmentCount,
      lastUpdated: new Date(),
    },
  });

  console.log(`[BLS Benchmarks] Cached new data from BLS`);

  // Format and return
  const isStateLevel = !!stateCode;
  return {
    socCode: blsData.socCode,
    socTitle: blsData.socTitle,
    metroArea: blsData.metroAreaName || null,
    dataYear: blsData.dataYear,
    percentiles: {
      p25: blsData.percentiles.p25 || 0,
      p50: blsData.percentiles.p50,
      p75: blsData.percentiles.p75 || 0,
      p90: blsData.percentiles.p90,
    },
    employmentCount: blsData.employmentCount,
    currency: "USD",
    lastUpdated: new Date().toISOString(),
    disclaimer: getDisclaimer(blsData.dataYear, isStateLevel),
    cached: false,
  };
}

/**
 * Format cached data for response
 */
function formatCachedData(
  cached: any,
  socTitle: string,
  metroAreaName?: string | null
): BenchmarkResponse {
  const isStateLevel = !!cached.metroAreaCode;
  return {
    socCode: cached.socCode || "",
    socTitle: cached.socTitle || socTitle,
    metroArea: cached.metroAreaName || metroAreaName || null,
    dataYear: cached.dataYear || new Date().getFullYear() - 1,
    percentiles: {
      p25: Number(cached.percentile25),
      p50: Number(cached.percentile50),
      p75: Number(cached.percentile75),
      p90: cached.percentile90 ? Number(cached.percentile90) : undefined,
    },
    employmentCount: cached.employmentCount,
    currency: "USD",
    lastUpdated: cached.lastUpdated?.toISOString() || new Date().toISOString(),
    disclaimer: getDisclaimer(cached.dataYear, isStateLevel),
    cached: true,
  };
}

/**
 * Generate disclaimer text
 */
function getDisclaimer(
  dataYear: number,
  isStateLevel: boolean = false
): string {
  const scope = isStateLevel ? "state-level" : "national average";
  const variability = isStateLevel
    ? "Actual compensation may vary based on city, experience, skills, company size, and other factors."
    : "Actual compensation may vary significantly based on location, experience, skills, company size, and other factors.";

  return `Salary data sourced from the US Bureau of Labor Statistics Occupational Employment and Wage Statistics (OEWS) program. Data represents ${dataYear} ${scope} estimates. ${variability} For informational purposes only.`;
}
