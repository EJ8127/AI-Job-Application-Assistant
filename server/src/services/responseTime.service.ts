import { prisma } from "../db";

export interface ResponseTimeStats {
  average: number | null;
  fastest: number | null;
  slowest: number | null;
  totalResponses: number;
  byCompanySize: Array<{
    size: string;
    average: number;
    count: number;
  }>;
  byIndustry: Array<{
    industry: string;
    average: number;
    count: number;
  }>;
}

export interface TrendData {
  period: string; // e.g., "2024-01", "2024-W01"
  average: number;
  count: number;
}

/**
 * Calculate average response time for a user's applications
 */
export async function calculateUserAverageResponseTime(
  userId: string
): Promise<number | null> {
  const applications = await prisma.jobOpportunity.findMany({
    where: {
      userId,
      days_to_first_response: { not: null },
    },
    select: {
      days_to_first_response: true,
    },
  });

  if (applications.length === 0) {
    return null;
  }

  const totalDays = applications.reduce(
    (sum, app) => sum + (app.days_to_first_response || 0),
    0
  );

  return Math.round((totalDays / applications.length) * 100) / 100;
}

/**
 * Get comprehensive response time statistics for a user
 */
export async function getResponseTimeStats(
  userId: string
): Promise<ResponseTimeStats> {
  const applications = await prisma.jobOpportunity.findMany({
    where: {
      userId,
      days_to_first_response: { not: null },
    },
    select: {
      days_to_first_response: true,
      company_size: true,
      industry: true,
    },
  });

  if (applications.length === 0) {
    return {
      average: null,
      fastest: null,
      slowest: null,
      totalResponses: 0,
      byCompanySize: [],
      byIndustry: [],
    };
  }

  const responseTimes = applications
    .map((app) => app.days_to_first_response!)
    .filter((time) => time !== null);

  const average =
    responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length;
  const fastest = Math.min(...responseTimes);
  const slowest = Math.max(...responseTimes);

  // Group by company size
  const byCompanySizeMap = new Map<string, { total: number; count: number }>();
  applications.forEach((app) => {
    if (app.company_size && app.days_to_first_response !== null) {
      const existing = byCompanySizeMap.get(app.company_size) || {
        total: 0,
        count: 0,
      };
      existing.total += app.days_to_first_response;
      existing.count += 1;
      byCompanySizeMap.set(app.company_size, existing);
    }
  });

  const byCompanySize = Array.from(byCompanySizeMap.entries()).map(
    ([size, data]) => ({
      size,
      average: Math.round((data.total / data.count) * 100) / 100,
      count: data.count,
    })
  );

  // Group by industry
  const byIndustryMap = new Map<string, { total: number; count: number }>();
  applications.forEach((app) => {
    if (app.industry && app.days_to_first_response !== null) {
      const existing = byIndustryMap.get(app.industry) || {
        total: 0,
        count: 0,
      };
      existing.total += app.days_to_first_response;
      existing.count += 1;
      byIndustryMap.set(app.industry, existing);
    }
  });

  const byIndustry = Array.from(byIndustryMap.entries()).map(
    ([industry, data]) => ({
      industry,
      average: Math.round((data.total / data.count) * 100) / 100,
      count: data.count,
    })
  );

  return {
    average: Math.round(average * 100) / 100,
    fastest,
    slowest,
    totalResponses: applications.length,
    byCompanySize,
    byIndustry,
  };
}

/**
 * Get response time trends over time
 */
export async function getResponseTimeTrends(
  userId: string,
  timeframe: string = "30d"
): Promise<TrendData[]> {
  let daysBack = 30;
  if (timeframe === "7d") daysBack = 7;
  else if (timeframe === "90d") daysBack = 90;
  else if (timeframe === "365d") daysBack = 365;

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysBack);

  const applications = await prisma.jobOpportunity.findMany({
    where: {
      userId,
      first_response_date: { not: null, gte: cutoffDate },
      days_to_first_response: { not: null },
    },
    select: {
      first_response_date: true,
      days_to_first_response: true,
    },
    orderBy: {
      first_response_date: "asc",
    },
  });

  // Group by month
  const monthlyMap = new Map<string, { total: number; count: number }>();

  applications.forEach((app) => {
    if (app.first_response_date && app.days_to_first_response !== null) {
      const date = new Date(app.first_response_date);
      const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

      const existing = monthlyMap.get(period) || { total: 0, count: 0 };
      existing.total += app.days_to_first_response;
      existing.count += 1;
      monthlyMap.set(period, existing);
    }
  });

  return Array.from(monthlyMap.entries())
    .map(([period, data]) => ({
      period,
      average: Math.round((data.total / data.count) * 100) / 100,
      count: data.count,
    }))
    .sort((a, b) => a.period.localeCompare(b.period));
}

/**
 * Calculate days since submission for a specific job
 */
export async function calculateDaysSinceSubmission(
  jobId: string
): Promise<number | null> {
  const job = await prisma.jobOpportunity.findUnique({
    where: { id: jobId },
    select: {
      application_date: true,
      application_timestamp: true,
    },
  });

  if (!job) {
    return null;
  }

  const applicationDate =
    job.application_date ||
    (job.application_timestamp
      ? new Date(job.application_timestamp)
      : null);

  if (!applicationDate) {
    return null;
  }

  const today = new Date();
  const diffTime = today.getTime() - new Date(applicationDate).getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  return diffDays >= 0 ? diffDays : null;
}

/**
 * Update response date for a job and calculate days to response
 */
export async function updateResponseDate(
  jobId: string,
  responseDate: Date
): Promise<void> {
  const job = await prisma.jobOpportunity.findUnique({
    where: { id: jobId },
    select: {
      application_date: true,
      application_timestamp: true,
      userId: true,
    },
  });

  if (!job) {
    throw new Error("Job not found");
  }

  const applicationDate =
    job.application_date ||
    (job.application_timestamp
      ? new Date(job.application_timestamp)
      : null);

  let daysToResponse: number | null = null;
  if (applicationDate) {
    const diffTime =
      responseDate.getTime() - new Date(applicationDate).getTime();
    daysToResponse = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    if (daysToResponse < 0) daysToResponse = null;
  }

  await prisma.jobOpportunity.update({
    where: { id: jobId },
    data: {
      first_response_date: responseDate,
      days_to_first_response: daysToResponse,
    },
  });

  // Create application history entry if status indicates a response
  const existingHistory = await prisma.applicationHistory.findFirst({
    where: {
      jobId,
      status: { in: ["phone_screen", "interview", "offer", "rejected"] },
    },
    orderBy: { timestamp: "desc" },
  });

  if (!existingHistory) {
    await prisma.applicationHistory.create({
      data: {
        jobId,
        status: "phone_screen", // Default to phone_screen when response received
        timestamp: responseDate,
        response_date: responseDate,
        days_since_submission: daysToResponse,
      },
    });
  } else {
    // Update existing history entry
    await prisma.applicationHistory.update({
      where: { id: existingHistory.id },
      data: {
        response_date: responseDate,
        days_since_submission: daysToResponse,
      },
    });
  }
}

/**
 * Get applications that have exceeded the user's average response time
 */
export async function getApplicationsExceedingAverage(
  userId: string
): Promise<any[]> {
  const average = await calculateUserAverageResponseTime(userId);

  if (average === null) {
    return [];
  }

  const applications = await prisma.jobOpportunity.findMany({
    where: {
      userId,
      first_response_date: null, // No response yet
      application_date: { not: null },
    },
    select: {
      id: true,
      title: true,
      company: true,
      application_date: true,
      application_timestamp: true,
      currentStatus: true,
    },
  });

  const today = new Date();
  const exceeding: any[] = [];

  for (const app of applications) {
    const applicationDate =
      app.application_date ||
      (app.application_timestamp ? new Date(app.application_timestamp) : null);

    if (!applicationDate) continue;

    const daysSince = Math.floor(
      (today.getTime() - new Date(applicationDate).getTime()) /
        (1000 * 60 * 60 * 24)
    );

    if (daysSince > average) {
      exceeding.push({
        ...app,
        daysSinceSubmission: daysSince,
        averageResponseTime: average,
      });
    }
  }

  return exceeding;
}

