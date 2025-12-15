import { prisma } from "../db";

export interface SuccessMetrics {
  responseRate: number;
  interviewConversion: number;
  offerRate: number;
  totalApplications: number;
  totalResponses: number;
  totalInterviews: number;
  totalOffers: number;
}

export interface MaterialPerformance {
  versionLabel: string;
  type: "resume" | "cover_letter";
  applicationsCount: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
  averageResponseTime: number | null;
}

export interface ApproachAnalysis {
  method: string;
  applicationsCount: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
  recommendation?: string;
}

export interface TimingAnalysis {
  optimalDay: {
    day: string;
    successRate: number;
    applicationsCount: number;
  };
  optimalHour: {
    hour: number;
    successRate: number;
    applicationsCount: number;
  };
  dayBreakdown: Array<{
    day: string;
    successRate: number;
    applicationsCount: number;
  }>;
  hourBreakdown: Array<{
    hour: number;
    successRate: number;
    applicationsCount: number;
  }>;
}

export interface RoleAnalysis {
  roleCategory: string;
  applicationsCount: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
}

export interface Recommendation {
  type: string;
  priority: number;
  title: string;
  description: string;
  actionItems: string[];
  data?: any;
}

export interface TrendData {
  period: string;
  responseRate: number;
  interviewConversion: number;
  offerRate: number;
  applicationsCount: number;
}

/**
 * Calculate success metrics for a user
 */
export async function calculateSuccessMetrics(
  userId: string
): Promise<SuccessMetrics> {
  const applications = await prisma.jobOpportunity.findMany({
    where: { userId },
    include: {
      applicationHistory: {
        orderBy: { timestamp: "desc" },
      },
    },
  });

  const totalApplications = applications.length;

  // Count applications with responses (status changed from applied to any response status)
  const applicationsWithResponse = applications.filter((app) => {
    const hasResponse = app.applicationHistory.some(
      (history) =>
        history.status === "phone_screen" ||
        history.status === "interview" ||
        history.status === "offer" ||
        history.status === "rejected"
    );
    return hasResponse || app.first_response_date !== null;
  });

  // Count interviews
  const applicationsWithInterview = applications.filter((app) => {
    return app.applicationHistory.some(
      (history) => history.status === "interview"
    );
  });

  // Count offers
  const applicationsWithOffer = applications.filter((app) => {
    return (
      app.offer_received ||
      app.applicationHistory.some((history) => history.status === "offer")
    );
  });

  const responseRate =
    totalApplications > 0
      ? (applicationsWithResponse.length / totalApplications) * 100
      : 0;

  const interviewConversion =
    totalApplications > 0
      ? (applicationsWithInterview.length / totalApplications) * 100
      : 0;

  const offerRate =
    totalApplications > 0
      ? (applicationsWithOffer.length / totalApplications) * 100
      : 0;

  return {
    responseRate: Math.round(responseRate * 100) / 100,
    interviewConversion: Math.round(interviewConversion * 100) / 100,
    offerRate: Math.round(offerRate * 100) / 100,
    totalApplications,
    totalResponses: applicationsWithResponse.length,
    totalInterviews: applicationsWithInterview.length,
    totalOffers: applicationsWithOffer.length,
  };
}

/**
 * Analyze performance of different resume/cover letter versions
 */
export async function analyzeMaterialPerformance(
  userId: string
): Promise<MaterialPerformance[]> {
  // Get all applications that have either version labels OR resume/cover letter IDs
  const applications = await prisma.jobOpportunity.findMany({
    where: {
      userId,
      OR: [
        { resume_version_label: { not: null } },
        { cover_letter_version_label: { not: null } },
        { resumeId: { not: null } },
        { coverLetterId: { not: null } },
      ],
    },
    include: {
      applicationHistory: true,
    },
  });

  // Fetch all unique resume and cover letter IDs to get their names
  const resumeIds = applications
    .map((app) => app.resumeId)
    .filter((id): id is string => id !== null);
  const coverLetterIds = applications
    .map((app) => app.coverLetterId)
    .filter((id): id is string => id !== null);

  const resumes = await prisma.resume.findMany({
    where: { id: { in: resumeIds } },
    select: { id: true, name: true },
  });

  const coverLetters = await prisma.cover_letters.findMany({
    where: { id: { in: coverLetterIds } },
    select: { id: true, title: true },
  });

  const resumeMap = new Map(resumes.map((r) => [r.id, r.name]));
  const coverLetterMap = new Map(coverLetters.map((cl) => [cl.id, cl.title]));

  const versionMap = new Map<
    string,
    {
      type: "resume" | "cover_letter";
      applications: typeof applications;
    }
  >();

  // Group by resume version - use version_label if set, otherwise use resume name
  applications.forEach((app) => {
    const resumeLabel =
      app.resume_version_label ||
      (app.resumeId ? resumeMap.get(app.resumeId) : null);
    if (resumeLabel) {
      const key = `resume_${resumeLabel}`;
      const existing = versionMap.get(key) || {
        type: "resume" as const,
        applications: [],
      };
      existing.applications.push(app);
      versionMap.set(key, existing);
    }
  });

  // Group by cover letter version - use version_label if set, otherwise use cover letter title
  applications.forEach((app) => {
    const coverLetterLabel =
      app.cover_letter_version_label ||
      (app.coverLetterId ? coverLetterMap.get(app.coverLetterId) : null);
    if (coverLetterLabel) {
      const key = `cover_letter_${coverLetterLabel}`;
      const existing = versionMap.get(key) || {
        type: "cover_letter" as const,
        applications: [],
      };
      existing.applications.push(app);
      versionMap.set(key, existing);
    }
  });

  const results: MaterialPerformance[] = [];

  versionMap.forEach((data, key) => {
    const versionLabel = key.split("_").slice(1).join("_");
    const apps = data.applications;
    const total = apps.length;

    const withResponse = apps.filter((app) => {
      return (
        app.first_response_date !== null ||
        app.applicationHistory.some(
          (h) =>
            h.status === "phone_screen" ||
            h.status === "interview" ||
            h.status === "offer" ||
            h.status === "rejected"
        )
      );
    });

    const withInterview = apps.filter((app) => {
      return app.applicationHistory.some((h) => h.status === "interview");
    });

    const withOffer = apps.filter((app) => {
      return (
        app.offer_received ||
        app.applicationHistory.some((h) => h.status === "offer")
      );
    });

    const responseRate = total > 0 ? (withResponse.length / total) * 100 : 0;
    const interviewRate = total > 0 ? (withInterview.length / total) * 100 : 0;
    const offerRate = total > 0 ? (withOffer.length / total) * 100 : 0;

    // Calculate average response time
    const responseTimes = apps
      .filter((app) => app.days_to_first_response !== null)
      .map((app) => app.days_to_first_response!);

    const averageResponseTime =
      responseTimes.length > 0
        ? responseTimes.reduce((sum, time) => sum + time, 0) /
          responseTimes.length
        : null;

    results.push({
      versionLabel,
      type: data.type,
      applicationsCount: total,
      responseRate: Math.round(responseRate * 100) / 100,
      interviewRate: Math.round(interviewRate * 100) / 100,
      offerRate: Math.round(offerRate * 100) / 100,
      averageResponseTime:
        averageResponseTime !== null
          ? Math.round(averageResponseTime * 100) / 100
          : null,
    });
  });

  return results;
}

/**
 * Analyze effectiveness of different application approaches
 */
export async function analyzeApplicationApproach(
  userId: string
): Promise<ApproachAnalysis[]> {
  const applications = await prisma.jobOpportunity.findMany({
    where: {
      userId,
      application_method: { not: null },
    },
    include: {
      applicationHistory: true,
    },
  });

  const methodMap = new Map<
    string,
    {
      applications: typeof applications;
    }
  >();

  applications.forEach((app) => {
    if (app.application_method) {
      const existing = methodMap.get(app.application_method) || {
        applications: [],
      };
      existing.applications.push(app);
      methodMap.set(app.application_method, existing);
    }
  });

  const results: ApproachAnalysis[] = [];

  methodMap.forEach((data, method) => {
    const apps = data.applications;
    const total = apps.length;

    const withResponse = apps.filter((app) => {
      return (
        app.first_response_date !== null ||
        app.applicationHistory.some(
          (h) =>
            h.status === "phone_screen" ||
            h.status === "interview" ||
            h.status === "offer" ||
            h.status === "rejected"
        )
      );
    });

    const withInterview = apps.filter((app) => {
      return app.applicationHistory.some((h) => h.status === "interview");
    });

    const withOffer = apps.filter((app) => {
      return (
        app.offer_received ||
        app.applicationHistory.some((h) => h.status === "offer")
      );
    });

    const responseRate = total > 0 ? (withResponse.length / total) * 100 : 0;
    const interviewRate = total > 0 ? (withInterview.length / total) * 100 : 0;
    const offerRate = total > 0 ? (withOffer.length / total) * 100 : 0;

    let recommendation: string | undefined;
    if (offerRate > 10) {
      recommendation = `Continue using ${method} - it's showing strong results with ${offerRate.toFixed(1)}% offer rate.`;
    } else if (responseRate < 15) {
      recommendation = `Consider diversifying your application approach. ${method} has a ${responseRate.toFixed(1)}% response rate.`;
    }

    results.push({
      method,
      applicationsCount: total,
      responseRate: Math.round(responseRate * 100) / 100,
      interviewRate: Math.round(interviewRate * 100) / 100,
      offerRate: Math.round(offerRate * 100) / 100,
      recommendation,
    });
  });

  return results.sort((a, b) => b.offerRate - a.offerRate);
}

/**
 * Analyze optimal timing patterns
 */
export async function analyzeOptimalTiming(
  userId: string
): Promise<TimingAnalysis> {
  const historyEntries = await prisma.applicationHistory.findMany({
    where: {
      jobOpportunity: { userId },
      submission_day_of_week: { not: null },
      submission_hour: { not: null },
    },
    include: {
      jobOpportunity: {
        include: {
          applicationHistory: true,
        },
      },
    },
  });

  const dayMap = new Map<
    number,
    { total: number; successful: number }
  >();
  const hourMap = new Map<
    number,
    { total: number; successful: number }
  >();

  const dayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];

  historyEntries.forEach((entry) => {
    if (entry.submission_day_of_week !== null) {
      const existing = dayMap.get(entry.submission_day_of_week) || {
        total: 0,
        successful: 0,
      };
      existing.total += 1;

      // Consider successful if it led to interview or offer
      const isSuccessful = entry.jobOpportunity.applicationHistory.some(
        (h) => h.status === "interview" || h.status === "offer"
      );
      if (isSuccessful) {
        existing.successful += 1;
      }

      dayMap.set(entry.submission_day_of_week, existing);
    }

    if (entry.submission_hour !== null) {
      const existing = hourMap.get(entry.submission_hour) || {
        total: 0,
        successful: 0,
      };
      existing.total += 1;

      const isSuccessful = entry.jobOpportunity.applicationHistory.some(
        (h) => h.status === "interview" || h.status === "offer"
      );
      if (isSuccessful) {
        existing.successful += 1;
      }

      hourMap.set(entry.submission_hour, existing);
    }
  });

  // Find optimal day
  let optimalDay = { day: "Monday", successRate: 0, applicationsCount: 0 };
  const dayBreakdown: Array<{
    day: string;
    successRate: number;
    applicationsCount: number;
  }> = [];

  dayMap.forEach((data, dayOfWeek) => {
    const successRate =
      data.total > 0 ? (data.successful / data.total) * 100 : 0;
    const dayName = dayNames[dayOfWeek] || `Day ${dayOfWeek}`;

    dayBreakdown.push({
      day: dayName,
      successRate: Math.round(successRate * 100) / 100,
      applicationsCount: data.total,
    });

    if (data.total >= 3 && successRate > optimalDay.successRate) {
      optimalDay = {
        day: dayName,
        successRate: Math.round(successRate * 100) / 100,
        applicationsCount: data.total,
      };
    }
  });

  // Find optimal hour
  let optimalHour = { hour: 9, successRate: 0, applicationsCount: 0 };
  const hourBreakdown: Array<{
    hour: number;
    successRate: number;
    applicationsCount: number;
  }> = [];

  hourMap.forEach((data, hour) => {
    const successRate =
      data.total > 0 ? (data.successful / data.total) * 100 : 0;

    hourBreakdown.push({
      hour,
      successRate: Math.round(successRate * 100) / 100,
      applicationsCount: data.total,
    });

    if (data.total >= 3 && successRate > optimalHour.successRate) {
      optimalHour = {
        hour,
        successRate: Math.round(successRate * 100) / 100,
        applicationsCount: data.total,
      };
    }
  });

  return {
    optimalDay,
    optimalHour,
    dayBreakdown: dayBreakdown.sort((a, b) => b.successRate - a.successRate),
    hourBreakdown: hourBreakdown.sort((a, b) => b.successRate - a.successRate),
  };
}

/**
 * Analyze performance by role category
 */
export async function analyzeRoleTypePerformance(
  userId: string
): Promise<RoleAnalysis[]> {
  const applications = await prisma.jobOpportunity.findMany({
    where: {
      userId,
      role_category: { not: null },
    },
    include: {
      applicationHistory: true,
    },
  });

  const categoryMap = new Map<
    string,
    {
      applications: typeof applications;
    }
  >();

  applications.forEach((app) => {
    if (app.role_category) {
      const existing = categoryMap.get(app.role_category) || {
        applications: [],
      };
      existing.applications.push(app);
      categoryMap.set(app.role_category, existing);
    }
  });

  const results: RoleAnalysis[] = [];

  categoryMap.forEach((data, roleCategory) => {
    const apps = data.applications;
    const total = apps.length;

    const withResponse = apps.filter((app) => {
      return (
        app.first_response_date !== null ||
        app.applicationHistory.some(
          (h) =>
            h.status === "phone_screen" ||
            h.status === "interview" ||
            h.status === "offer" ||
            h.status === "rejected"
        )
      );
    });

    const withInterview = apps.filter((app) => {
      return app.applicationHistory.some((h) => h.status === "interview");
    });

    const withOffer = apps.filter((app) => {
      return (
        app.offer_received ||
        app.applicationHistory.some((h) => h.status === "offer")
      );
    });

    const responseRate = total > 0 ? (withResponse.length / total) * 100 : 0;
    const interviewRate = total > 0 ? (withInterview.length / total) * 100 : 0;
    const offerRate = total > 0 ? (withOffer.length / total) * 100 : 0;

    results.push({
      roleCategory,
      applicationsCount: total,
      responseRate: Math.round(responseRate * 100) / 100,
      interviewRate: Math.round(interviewRate * 100) / 100,
      offerRate: Math.round(offerRate * 100) / 100,
    });
  });

  return results.sort((a, b) => b.offerRate - a.offerRate);
}

/**
 * Generate actionable recommendations
 */
export async function generateRecommendations(
  userId: string
): Promise<Recommendation[]> {
  const [
    metrics,
    materialPerformance,
    approachAnalysis,
    timingAnalysis,
    roleAnalysis,
  ] = await Promise.all([
    calculateSuccessMetrics(userId),
    analyzeMaterialPerformance(userId),
    analyzeApplicationApproach(userId),
    analyzeOptimalTiming(userId),
    analyzeRoleTypePerformance(userId),
  ]);

  const recommendations: Recommendation[] = [];

  // Recommendation based on response rate
  if (metrics.responseRate < 20 && metrics.totalApplications >= 10) {
    recommendations.push({
      type: "response_rate",
      priority: 1,
      title: "Improve Application Response Rate",
      description: `Your current response rate is ${metrics.responseRate.toFixed(1)}%, which is below the industry average of ~12-15%.`,
      actionItems: [
        "Review and tailor your resume for each application",
        "Customize your cover letters to match job descriptions",
        "Apply to jobs within 24-48 hours of posting",
        "Consider using referrals when possible",
      ],
      data: { currentRate: metrics.responseRate },
    });
  }

  // Recommendation based on material performance
  if (materialPerformance.length >= 2) {
    const bestVersion = materialPerformance.sort(
      (a, b) => b.responseRate - a.responseRate
    )[0];
    const worstVersion = materialPerformance.sort(
      (a, b) => a.responseRate - b.responseRate
    )[0];

    if (
      bestVersion.responseRate - worstVersion.responseRate > 10 &&
      bestVersion.applicationsCount >= 5
    ) {
      recommendations.push({
        type: "material_optimization",
        priority: 2,
        title: "Optimize Application Materials",
        description: `${bestVersion.versionLabel} is performing ${(
          bestVersion.responseRate - worstVersion.responseRate
        ).toFixed(1)}% better than ${worstVersion.versionLabel}.`,
        actionItems: [
          `Use ${bestVersion.versionLabel} for future applications`,
          `Analyze what makes ${bestVersion.versionLabel} more effective`,
          `Update ${worstVersion.versionLabel} based on successful elements`,
        ],
        data: {
          bestVersion: bestVersion.versionLabel,
          worstVersion: worstVersion.versionLabel,
          difference: bestVersion.responseRate - worstVersion.responseRate,
        },
      });
    }
  }

  // Recommendation based on application approach
  if (approachAnalysis.length > 0) {
    const bestMethod = approachAnalysis[0];
    if (bestMethod.offerRate > 5 && bestMethod.applicationsCount >= 5) {
      recommendations.push({
        type: "application_method",
        priority: 3,
        title: "Focus on Most Effective Application Method",
        description: `Applications via ${bestMethod.method} are showing ${bestMethod.offerRate.toFixed(1)}% offer rate.`,
        actionItems: [
          `Prioritize ${bestMethod.method} applications when possible`,
          `Build relationships to increase ${bestMethod.method} opportunities`,
        ],
        data: { method: bestMethod.method, offerRate: bestMethod.offerRate },
      });
    }
  }

  // Recommendation based on timing
  if (timingAnalysis.optimalDay.applicationsCount >= 3) {
    recommendations.push({
      type: "timing_optimization",
      priority: 4,
      title: "Optimize Application Timing",
      description: `Applications submitted on ${timingAnalysis.optimalDay.day} show ${timingAnalysis.optimalDay.successRate.toFixed(1)}% success rate.`,
      actionItems: [
        `Target ${timingAnalysis.optimalDay.day} for application submissions`,
        `Apply during ${timingAnalysis.optimalHour.hour}:00 for best results`,
      ],
      data: {
        optimalDay: timingAnalysis.optimalDay.day,
        optimalHour: timingAnalysis.optimalHour.hour,
      },
    });
  }

  // Recommendation based on interview conversion
  if (
    metrics.interviewConversion < 15 &&
    metrics.totalResponses >= 5
  ) {
    recommendations.push({
      type: "interview_conversion",
      priority: 2,
      title: "Improve Interview Conversion Rate",
      description: `Only ${metrics.interviewConversion.toFixed(1)}% of your applications are converting to interviews.`,
      actionItems: [
        "Strengthen your resume to better match job requirements",
        "Highlight relevant experience more prominently",
        "Consider getting resume reviewed by industry professionals",
      ],
      data: { currentRate: metrics.interviewConversion },
    });
  }

  return recommendations.sort((a, b) => a.priority - b.priority);
}

/**
 * Get trends over time
 */
export async function getTrends(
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
      createdAt: { gte: cutoffDate },
    },
    include: {
      applicationHistory: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  // Group by month
  const monthlyMap = new Map<
    string,
    {
      applications: typeof applications;
    }
  >();

  applications.forEach((app) => {
    const date = new Date(app.createdAt || new Date());
    const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

    const existing = monthlyMap.get(period) || { applications: [] };
    existing.applications.push(app);
    monthlyMap.set(period, existing);
  });

  return Array.from(monthlyMap.entries())
    .map(([period, data]) => {
      const apps = data.applications;
      const total = apps.length;

      const withResponse = apps.filter((app) => {
        return (
          app.first_response_date !== null ||
          app.applicationHistory.some(
            (h) =>
              h.status === "phone_screen" ||
              h.status === "interview" ||
              h.status === "offer" ||
              h.status === "rejected"
          )
        );
      });

      const withInterview = apps.filter((app) => {
        return app.applicationHistory.some((h) => h.status === "interview");
      });

      const withOffer = apps.filter((app) => {
        return (
          app.offer_received ||
          app.applicationHistory.some((h) => h.status === "offer")
        );
      });

      const responseRate = total > 0 ? (withResponse.length / total) * 100 : 0;
      const interviewConversion =
        total > 0 ? (withInterview.length / total) * 100 : 0;
      const offerRate = total > 0 ? (withOffer.length / total) * 100 : 0;

      return {
        period,
        responseRate: Math.round(responseRate * 100) / 100,
        interviewConversion: Math.round(interviewConversion * 100) / 100,
        offerRate: Math.round(offerRate * 100) / 100,
        applicationsCount: total,
      };
    })
    .sort((a, b) => a.period.localeCompare(b.period));
}

