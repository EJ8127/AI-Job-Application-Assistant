// services/geocodingService.ts
import { prisma } from "../db";
import { Decimal } from "@prisma/client/runtime/library";

export interface GeocodingResult {
  latitude: number;
  longitude: number;
  displayName: string;
  city: string | null;
  state: string | null;
  country: string | null;
  countryCode: string | null;
  timezone: string | null;
  confidence: number;
}

export interface CommuteInfo {
  distanceKm: number;
  distanceMiles: number;
  estimatedDriveMinutes: number;
  estimatedTransitMinutes: number;
  estimatedFlightMinutes?: number;  // For long distances where driving isn't practical
  requiresFlight: boolean;          // True if distance > 500 miles or overseas
}

interface NominatimResponse {
  lat: string;
  lon: string;
  displayName: string;
  address: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    state?: string;
    country?: string;
    countryCode?: string;
  };
  importance?: number;
}

// Rate limiting for Nominatim (1 request per second as per usage policy)
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1100; // 1.1 seconds between requests

/**
 * Normalize a location query for caching consistency
 */
export function normalizeQuery(query: string): string {
  return query
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s,.-]/g, '');
}

/**
 * Wait for rate limiting
 */
async function waitForRateLimit(): Promise<void> {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;

  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    await new Promise(resolve =>
      setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest)
    );
  }
  lastRequestTime = Date.now();
}

/**
 * Geocode a location using OpenStreetMap Nominatim with caching
 */
export async function geocodeLocation(
  locationQuery: string,
  forceRefresh: boolean = false
): Promise<GeocodingResult | null> {
  if (!locationQuery || locationQuery.trim().length === 0) {
    return null;
  }

  const normalizedQuery = normalizeQuery(locationQuery);

  // Check cache first (unless force refresh)
  const cached = await prisma.geocodingCache.findUnique({
    where: { locationQuery: normalizedQuery },
  });

  // If force refresh, delete the cached entry
  if (forceRefresh && cached) {
    await prisma.geocodingCache.delete({
      where: { id: cached.id },
    });
  } else if (cached && cached.expiresAt && cached.expiresAt > new Date()) {
    // Update hit count
    await prisma.geocodingCache.update({
      where: { id: cached.id },
      data: { hitCount: { increment: 1 } },
    });

    return {
      latitude: Number(cached.latitude),
      longitude: Number(cached.longitude),
      displayName: cached.displayName || locationQuery,
      city: cached.city,
      state: cached.state,
      country: cached.country,
      countryCode: cached.countryCode,
      timezone: cached.timezone,
      confidence: cached.confidence ? Number(cached.confidence) : 0.8,
    };
  } else if (cached) {
    // Cache entry exists but is expired, remove it
    await prisma.geocodingCache.delete({
      where: { id: cached.id },
    });
  }

  // Rate limit and call Nominatim
  await waitForRateLimit();

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", locationQuery);
    url.searchParams.set("format", "json");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "5"); // Get multiple results to find best match
    url.searchParams.set("countrycodes", "us"); // Prioritize US results

    const response = await fetch(url.toString(), {
      headers: {
        "User-Agent": "JobBuddy/1.0 (job search application)",
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      console.error(`[Geocoding] Nominatim error: ${response.status}`);
      return null;
    }

    const data = (await response.json()) as NominatimResponse[];

    if (!data || data.length === 0) {
      console.log(`[Geocoding] No results for: ${locationQuery}`);
      return null;
    }

    // Try to find the best match based on state abbreviation in the query
    // Common US state abbreviations
    const stateAbbreviations: Record<string, string> = {
      'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas',
      'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware',
      'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho',
      'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas',
      'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland',
      'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi',
      'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada',
      'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York',
      'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma',
      'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina',
      'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah',
      'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia',
      'WI': 'Wisconsin', 'WY': 'Wyoming', 'DC': 'District of Columbia'
    };

    // Extract state from query (look for 2-letter abbreviation or full state name)
    const queryUpper = locationQuery.toUpperCase();
    let expectedState: string | null = null;

    for (const [abbr, fullName] of Object.entries(stateAbbreviations)) {
      // Check for abbreviation with word boundary (e.g., ", FL" or " FL ")
      const abbrRegex = new RegExp(`\\b${abbr}\\b`);
      if (abbrRegex.test(queryUpper)) {
        expectedState = fullName;
        break;
      }
      // Also check for full state name
      if (queryUpper.includes(fullName.toUpperCase())) {
        expectedState = fullName;
        break;
      }
    }

    // Find the best matching result
    let result = data[0];
    if (expectedState && data.length > 1) {
      const matchingResult = data.find(r =>
        r.address.state?.toLowerCase() === expectedState?.toLowerCase()
      );
      if (matchingResult) {
        result = matchingResult;
        console.log(`[Geocoding] Found better match in ${expectedState} for: ${locationQuery}`);
      }
    }
    const latitude = parseFloat(result.lat);
    const longitude = parseFloat(result.lon);

    // Extract city from various address fields
    const city = result.address.city ||
                 result.address.town ||
                 result.address.village ||
                 result.address.municipality ||
                 null;

    // Get timezone using lat/lon (simplified approach - use offset-based timezone)
    const timezone = await getTimezoneFromCoordinates(latitude, longitude);

    const geocodeResult: GeocodingResult = {
      latitude,
      longitude,
      displayName: result.displayName,
      city,
      state: result.address.state || null,
      country: result.address.country || null,
      countryCode: result.address.countryCode?.toUpperCase() || null,
      timezone,
      confidence: result.importance || 0.5,
    };

    // Cache the result (expires in 30 days)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    await prisma.geocodingCache.create({
      data: {
        locationQuery: normalizedQuery,
        normalizedQuery: normalizedQuery,
        latitude: new Decimal(latitude.toFixed(8)),
        longitude: new Decimal(longitude.toFixed(8)),
        displayName: result.displayName,
        city,
        state: result.address.state || null,
        country: result.address.country || null,
        countryCode: result.address.countryCode?.toUpperCase() || null,
        timezone,
        confidence: geocodeResult.confidence ? new Decimal(geocodeResult.confidence.toFixed(4)) : null,
        source: "nominatim",
        expiresAt: expiresAt,
        hitCount: 1,
      },
    });

    return geocodeResult;
  } catch (error) {
    console.error("[Geocoding] Error:", error);
    return null;
  }
}

/**
 * Get timezone from coordinates (simplified - for accurate results use a timezone API)
 */
async function getTimezoneFromCoordinates(
  lat: number,
  lon: number
): Promise<string | null> {
  // Simple offset-based timezone estimation based on longitude
  // For accurate timezones, integrate with a timezone API like TimeZoneDB
  const offsetHours = Math.round(lon / 15);

  // Map common US timezones based on longitude ranges
  if (lon >= -125 && lon <= -114) {
    return "America/Los_Angeles";
  } else if (lon > -114 && lon <= -102) {
    return "America/Denver";
  } else if (lon > -102 && lon <= -87) {
    return "America/Chicago";
  } else if (lon > -87 && lon <= -67) {
    return "America/New_York";
  }

  // For other locations, return UTC offset format
  const sign = offsetHours >= 0 ? "+" : "";
  return `UTC${sign}${offsetHours}`;
}

/**
 * Calculate distance between two coordinates using Haversine formula
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Calculate commute info between two locations
 */
export function calculateCommuteInfo(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number
): CommuteInfo {
  const distanceKm = calculateDistance(fromLat, fromLon, toLat, toLon);
  const distanceMiles = distanceKm * 0.621371;

  // Determine if flight is required (> 500 miles or impractical driving distance)
  const requiresFlight = distanceMiles > 500;

  // Estimate drive time (average 40 km/h in urban areas, accounting for traffic)
  const estimatedDriveMinutes = Math.round((distanceKm / 40) * 60);

  // Estimate transit time (average 25 km/h, accounting for wait times and transfers)
  const estimatedTransitMinutes = Math.round((distanceKm / 25) * 60);

  // Estimate flight time for long distances
  // Average commercial flight speed ~800 km/h, plus 2 hours for airport time (check-in, security, boarding, deplaning)
  let estimatedFlightMinutes: number | undefined;
  if (requiresFlight) {
    const flightTimeMinutes = Math.round((distanceKm / 800) * 60);
    estimatedFlightMinutes = flightTimeMinutes + 120; // Add 2 hours for airport overhead
  }

  return {
    distanceKm: Math.round(distanceKm * 10) / 10,
    distanceMiles: Math.round(distanceMiles * 10) / 10,
    estimatedDriveMinutes,
    estimatedTransitMinutes,
    estimatedFlightMinutes,
    requiresFlight,
  };
}

/**
 * Geocode and update a job opportunity's location
 */
export async function geocodeJobLocation(jobId: string, forceRefresh: boolean = false): Promise<boolean> {
  const job = await prisma.jobOpportunity.findUnique({
    where: { id: jobId },
    select: { id: true, location: true },
  });

  if (!job || !job.location) {
    return false;
  }

  // Skip remote jobs
  if (job.location.toLowerCase().includes("remote")) {
    await prisma.jobOpportunity.update({
      where: { id: jobId },
      data: { locationType: "remote" },
    });
    return true;
  }

  const result = await geocodeLocation(job.location, forceRefresh);

  if (!result) {
    return false;
  }

  // Determine location type based on job description/location
  let locationType = "on_site";
  if (job.location.toLowerCase().includes("hybrid")) {
    locationType = "hybrid";
  }

  await prisma.jobOpportunity.update({
    where: { id: jobId },
    data: {
      locationLatitude: new Decimal(result.latitude.toFixed(8)),
      locationLongitude: new Decimal(result.longitude.toFixed(8)),
      locationTimezone: result.timezone,
      locationType: locationType,
    },
  });

  return true;
}

/**
 * Set user's home location for commute calculations
 */
export async function setUserHomeLocation(
  userId: string,
  locationQuery: string
): Promise<GeocodingResult | null> {
  const result = await geocodeLocation(locationQuery);

  if (!result) {
    return null;
  }

  await prisma.userProfile.update({
    where: { userId },
    data: {
      homeLatitude: new Decimal(result.latitude.toFixed(8)),
      homeLongitude: new Decimal(result.longitude.toFixed(8)),
      homeTimezone: result.timezone,
    },
  });

  return result;
}

/**
 * Get jobs with location data for a user, with optional filtering
 */
export async function getJobsWithLocations(
  userId: string,
  options: {
    maxDistanceKm?: number;
    locationType?: string;
    includeRemote?: boolean;
  } = {}
): Promise<Array<{
  job: any;
  commuteInfo: CommuteInfo | null;
}>> {
  // Get user's home location
  const userProfile = await prisma.userProfile.findUnique({
    where: { userId },
    select: { homeLatitude: true, homeLongitude: true },
  });

  const homeLatitude = userProfile?.homeLatitude
    ? Number(userProfile.homeLatitude)
    : null;
  const homeLongitude = userProfile?.homeLongitude
    ? Number(userProfile.homeLongitude)
    : null;

  // Build query filters
  const whereClause: any = { userId };

  // If a specific location type is requested, filter by it
  if (options.locationType && options.locationType !== "all") {
    whereClause.locationType = options.locationType;
  }
  // Note: We no longer exclude remote jobs by default - all jobs are returned

  // Get jobs with location data
  const jobs = await prisma.jobOpportunity.findMany({
    where: whereClause,
  });

  // Calculate commute info for each job
  const results = jobs.map((job) => {
    let commuteInfo: CommuteInfo | null = null;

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

      // Filter by max distance if specified
      if (
        options.maxDistanceKm &&
        commuteInfo.distanceKm > options.maxDistanceKm
      ) {
        return null;
      }
    }

    return { job, commuteInfo };
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  // Sort by distance if home location is available
  if (homeLatitude !== null && homeLongitude !== null) {
    results.sort((a, b) => {
      const distA = a.commuteInfo?.distanceKm ?? Infinity;
      const distB = b.commuteInfo?.distanceKm ?? Infinity;
      return distA - distB;
    });
  }

  return results;
}

/**
 * Batch geocode multiple job locations
 */
export async function batchGeocodeJobs(
  jobIds: string[]
): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  for (const jobId of jobIds) {
    const result = await geocodeJobLocation(jobId);
    if (result) {
      success++;
    } else {
      failed++;
    }
    // Rate limiting is handled in geocodeLocation
  }

  return { success, failed };
}

/**
 * Get geocoding cache statistics
 */
export async function getCacheStats(): Promise<{
  totalEntries: number;
  totalHits: number;
  expiredEntries: number;
}> {
  const now = new Date();

  const [totalEntries, expiredCount, hitStats] = await Promise.all([
    prisma.geocodingCache.count(),
    prisma.geocodingCache.count({
      where: { expiresAt: { lt: now } },
    }),
    prisma.geocodingCache.aggregate({
      _sum: { hitCount: true },
    }),
  ]);

  return {
    totalEntries,
    totalHits: hitStats._sum.hitCount || 0,
    expiredEntries: expiredCount,
  };
}

/**
 * Clean up expired cache entries
 */
export async function cleanupExpiredCache(): Promise<number> {
  const result = await prisma.geocodingCache.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
  return result.count;
}
