import { Request, Response } from "express";
import { sendErrorResponse } from "../utils/errorResponse";
import { aiService } from "../services/aiService";
import { prisma } from "../db";
import multer from "multer";
import mammoth from "mammoth";
import { AuthRequest } from "../middleware/auth.middleware";
import {
  JobMatchWeights,
  JobMatchingInput,
  JobMatchPreferences as JobMatchPreferencesType,
  SkillsGapInput,
  ReferralTemplateInput,
  AnalyticsContext,
  AnalyticsInsights,
  CounterOfferInput,
  CompensationEvaluationInput,
  NegotiationPointsInput,
  SalaryResearchInput,
  FollowUpEmailInput,
} from "../types/ai.types";
import {
  LinkedInMessageInput,
  LinkedInProfileOptimizationInput,
  NetworkingStrategyInput,
  ContentSharingStrategyInput,
  NetworkingCampaignInput,
} from "../types/linkedin.types";
import { Prisma } from "@prisma/client";

// Configure multer for file uploads (DOCX/DOC/TXT only - no PDF)
const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
      "text/plain",
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Invalid file type. Only DOCX, DOC, and TXT files are allowed."
        )
      );
    }
  },
});

type WeightOverrideInput = Partial<JobMatchWeights>;

const DEFAULT_MATCH_WEIGHTS: JobMatchWeights = {
  skills: 1,
  experience: 1,
  education: 1,
  requirements: 1,
};

const MIN_WEIGHT_VALUE = 0.1;
const MAX_WEIGHT_VALUE = 3;

const clampWeightValue = (value?: unknown): number | null => {
  if (value === undefined || value === null) return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  if (numeric <= 0) return null;
  const clamped = Math.min(
    Math.max(numeric, MIN_WEIGHT_VALUE),
    MAX_WEIGHT_VALUE
  );
  return Math.round(clamped * 100) / 100;
};

const sanitizeCustomCriteria = (
  customCriteria?: Record<string, number>
): Record<string, number> | undefined => {
  if (!customCriteria) return undefined;
  const sanitizedEntries = Object.entries(customCriteria)
    .map(([key, value]) => [key.trim(), clampWeightValue(value)] as const)
    .filter(([key, value]) => Boolean(key) && value !== null)
    .map(([key, value]) => [key, value as number]);

  if (!sanitizedEntries.length) {
    return undefined;
  }

  return Object.fromEntries(sanitizedEntries);
};

const sanitizeWeightInput = (
  input?: WeightOverrideInput | null
): JobMatchWeights | null => {
  if (!input) return null;
  const sanitized: JobMatchWeights = {
    skills: clampWeightValue(input.skills) ?? DEFAULT_MATCH_WEIGHTS.skills,
    experience:
      clampWeightValue(input.experience) ?? DEFAULT_MATCH_WEIGHTS.experience,
    education:
      clampWeightValue(input.education) ?? DEFAULT_MATCH_WEIGHTS.education,
    requirements:
      clampWeightValue(input.requirements) ??
      DEFAULT_MATCH_WEIGHTS.requirements,
  };

  const custom = sanitizeCustomCriteria(input.customCriteria);
  if (custom) {
    sanitized.customCriteria = custom;
  }

  const hasOverrides =
    clampWeightValue(input.skills) !== null ||
    clampWeightValue(input.experience) !== null ||
    clampWeightValue(input.education) !== null ||
    clampWeightValue(input.requirements) !== null ||
    (custom && Object.keys(custom).length > 0);

  return hasOverrides ? sanitized : null;
};

const mergeWeightSets = (
  base: JobMatchWeights,
  preference?: JobMatchWeights | null,
  overrides?: JobMatchWeights | null
): JobMatchWeights => {
  const merged: JobMatchWeights = {
    skills: base.skills,
    experience: base.experience,
    education: base.education,
    requirements: base.requirements,
    customCriteria: base.customCriteria
      ? { ...base.customCriteria }
      : undefined,
  };

  const apply = (source?: JobMatchWeights | null) => {
    if (!source) return;
    merged.skills = clampWeightValue(source.skills) ?? merged.skills;
    merged.experience =
      clampWeightValue(source.experience) ?? merged.experience;
    merged.education = clampWeightValue(source.education) ?? merged.education;
    merged.requirements =
      clampWeightValue(source.requirements) ?? merged.requirements;
    if (source.customCriteria) {
      merged.customCriteria = {
        ...(merged.customCriteria || {}),
        ...sanitizeCustomCriteria(source.customCriteria),
      };
    }
  };

  apply(preference);
  apply(overrides);

  if (
    merged.skills <= 0 &&
    merged.experience <= 0 &&
    merged.education <= 0 &&
    merged.requirements <= 0 &&
    (!merged.customCriteria ||
      !Object.values(merged.customCriteria).some((value) => value > 0))
  ) {
    return { ...DEFAULT_MATCH_WEIGHTS };
  }

  if (merged.customCriteria && !Object.keys(merged.customCriteria).length) {
    delete merged.customCriteria;
  }

  return merged;
};

const sortWeightsForComparison = (weights: JobMatchWeights) => ({
  skills: Math.round(weights.skills * 10000) / 10000,
  experience: Math.round(weights.experience * 10000) / 10000,
  education: Math.round(weights.education * 10000) / 10000,
  requirements: Math.round(weights.requirements * 10000) / 10000,
  customCriteria: weights.customCriteria
    ? Object.fromEntries(
        Object.entries(weights.customCriteria)
          .map(([key, value]) => [
            String(key),
            Math.round(value * 10000) / 10000,
          ])
          .sort(([a], [b]) => String(a).localeCompare(String(b)))
      )
    : undefined,
});

const weightsEqual = (
  a: JobMatchWeights | null | undefined,
  b: JobMatchWeights | null | undefined
): boolean => {
  if (!a || !b) return false;
  return (
    JSON.stringify(sortWeightsForComparison(a)) ===
    JSON.stringify(sortWeightsForComparison(b))
  );
};

const parseWeightsFromJson = (value: unknown): JobMatchWeights | null => {
  if (!value || typeof value !== "object") return null;
  const parsed = sanitizeWeightInput(value as WeightOverrideInput);
  return parsed || DEFAULT_MATCH_WEIGHTS;
};

const formatWeightsForResponse = (
  weights: JobMatchWeights
): JobMatchPreferencesType => {
  const round = (val: number) => Math.round(val * 100) / 100;
  const formatted: JobMatchPreferencesType = {
    skills: round(weights.skills),
    experience: round(weights.experience),
    education: round(weights.education),
    requirements: round(weights.requirements),
  };
  if (weights.customCriteria) {
    formatted.customCriteria = Object.fromEntries(
      Object.entries(weights.customCriteria)
        .map(([key, value]) => [String(key), round(value)])
        .sort(([a], [b]) => String(a).localeCompare(String(b)))
    );
  }
  return formatted;
};

const escapeCsvField = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  const stringValue = String(value);
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
};

const getUserMatchPreferences = async (
  userId: string
): Promise<JobMatchWeights | null> => {
  const prefs = await prisma.job_match_preferences.findUnique({
    where: { user_id: userId },
  });
  if (!prefs) return null;

  const sanitized = sanitizeWeightInput({
    skills: prefs.skills_weight ? Number(prefs.skills_weight) : undefined,
    experience: prefs.experience_weight
      ? Number(prefs.experience_weight)
      : undefined,
    education: prefs.education_weight
      ? Number(prefs.education_weight)
      : undefined,
    requirements: prefs.requirements_weight
      ? Number(prefs.requirements_weight)
      : undefined,
    customCriteria:
      (prefs.custom_criteria as Record<string, number>) || undefined,
  });

  return sanitized || { ...DEFAULT_MATCH_WEIGHTS };
};

export const generateTailoredResume = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { userId, jobDescription } = req.body;

    if (!userId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "User ID is required", [
        { field: "userId", message: "User ID is required" },
      ]);
      return;
    }

    if (!jobDescription) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Job description is required",
        [{ field: "jobDescription", message: "Job description is required" }]
      );
      return;
    }

    // Fetch user's profile data
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        workExperiences: {
          orderBy: { displayOrder: "asc" },
        },
        education: {
          orderBy: { displayOrder: "asc" },
        },
        skills: {
          orderBy: { displayOrder: "asc" },
        },
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    // Build input for AI service
    const resumeInput = {
      userProfile: {
        firstName: userProfile.firstName || "",
        lastName: userProfile.lastName || "",
        email: userProfile.email || "",
        phone: userProfile.phone_number || "",
        location: `${userProfile.locationCity || ""}, ${
          userProfile.locationState || ""
        }`.trim(),
        headline: userProfile.headline || undefined,
        bio: userProfile.bio || undefined,
      },
      workExperiences: userProfile.workExperiences.map((exp) => ({
        companyName: exp.companyName,
        positionTitle: exp.positionTitle,
        startDate: exp.startDate.toISOString(),
        endDate: exp.endDate?.toISOString(),
        description: exp.description || "",
      })),
      education: userProfile.education.map((edu) => ({
        institutionName: edu.institutionName,
        degreeType: edu.degreeType || "",
        major: edu.major || "",
        graduationDate: edu.graduationDate?.toISOString(),
      })),
      skills: userProfile.skills.map((skill) => ({
        skillName: skill.skillName,
        proficiencyLevel: skill.proficiencyLevel || undefined,
      })),
      jobDescription,
    };

    const tailoredResume = await aiService.generateTailoredResume(resumeInput);

    res.status(200).json({
      success: true,
      data: tailoredResume,
    });
  } catch (error) {
    console.error("[Generate Resume Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to generate tailored resume"
    );
  }
};

export const generateCoverLetter = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      userId,
      jobId,
      tone,
      culture,
      length,
      writingStyle,
      customInstructions,
      personalityLevel,
      // Company research overrides (optional)
      companyBackground,
      recentNews,
      companyMission,
      companyInitiatives,
      companySize,
      fundingInfo,
      competitiveLandscape,
    } = req.body;

    if (!userId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "User ID is required", [
        { field: "userId", message: "User ID is required" },
      ]);
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    // Fetch user profile
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        workExperiences: true,
        skills: true,
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    // Fetch job opportunity
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job not found");
      return;
    }

    // Build input for AI service
    const coverLetterInput = {
      userProfile: {
        firstName: userProfile.firstName || "",
        lastName: userProfile.lastName || "",
        email: userProfile.email || "",
        phone: userProfile.phone_number || "",
      },
      targetJob: {
        title: job.title,
        company: job.company,
        description: job.description || "",
        industry: job.industry || undefined,
        // Use provided research if available, otherwise use job data
        companyBackground: companyBackground || undefined,
        recentNews: recentNews || undefined,
        companyMission: companyMission || undefined,
        companyInitiatives: companyInitiatives || undefined,
        companySize: companySize || undefined,
        fundingInfo: fundingInfo || undefined,
        competitiveLandscape: competitiveLandscape || undefined,
      },
      relevantExperience: userProfile.workExperiences
        .slice(0, 3)
        .map(
          (exp) =>
            `${exp.positionTitle} at ${exp.companyName}: ${exp.description}`
        ),
      relevantSkills: userProfile.skills.slice(0, 10).map((s) => s.skillName),
      tone: tone || "formal",
      culture: culture || "corporate",
      length: length || "standard",
      writingStyle: writingStyle || "direct",
      customInstructions: customInstructions || undefined,
      personalityLevel: personalityLevel || "moderate",
    };

    const coverLetter = await aiService.generateCoverLetter(coverLetterInput);

    res.status(200).json({
      success: true,
      data: coverLetter,
    });
  } catch (error) {
    console.error("[Generate Cover Letter Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to generate cover letter"
    );
  }
};

export const tailorResumeToJob = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { resumeId } = req.params;
    const { jobId, userId, selectedSkills, currentResumeContent } = req.body;

    if (!userId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "User ID is required", [
        { field: "userId", message: "User ID is required" },
      ]);
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    // Fetch resume
    const resume = await prisma.resume.findUnique({
      where: { id: resumeId },
    });

    if (!resume) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Resume not found");
      return;
    }

    // Verify resume belongs to user
    if (resume.userId !== userId) {
      sendErrorResponse(res, 403, "FORBIDDEN", "Access denied");
      return;
    }

    // Fetch resume template info
    const resumeWithTemplate = await prisma.resume.findUnique({
      where: { id: resumeId },
      include: {
        template: true,
      },
    });

    // Fetch user's profile data with ALL relevant sections
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        workExperiences: {
          orderBy: { displayOrder: "asc" },
        },
        education: {
          orderBy: { displayOrder: "asc" },
        },
        skills: {
          orderBy: { displayOrder: "asc" },
        },
        certifications: {
          orderBy: { displayOrder: "asc" },
        },
        specialProjects: {
          orderBy: { displayOrder: "asc" },
        },
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    // Fetch job opportunity
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job not found");
      return;
    }

    // Build job description
    const jobDescription = `
Job Title: ${job.title}
Company: ${job.company}
Location: ${job.location || "Not specified"}
${job.description || ""}
Industry: ${job.industry}
Job Type: ${job.jobType}
    `.trim();

    // Build input for AI service
    // PRIORITY: Use current resume content if provided (for imported resumes)
    // FALLBACK: Use profile data if no resume content exists
    const useResumeContent =
      currentResumeContent &&
      (currentResumeContent.workExperience?.length > 0 ||
        currentResumeContent.summary);

    const resumeInput = {
      userProfile: {
        firstName: userProfile.firstName || "",
        lastName: userProfile.lastName || "",
        email: userProfile.email || "",
        phone: userProfile.phone_number || "",
        location: `${userProfile.locationCity || ""}, ${
          userProfile.locationState || ""
        }`.trim(),
        headline: userProfile.headline || undefined,
        bio: userProfile.bio || undefined,
      },
      // If resume has content, use that; otherwise use profile data
      currentResumeSummary: useResumeContent
        ? currentResumeContent.summary
        : undefined,
      workExperiences: useResumeContent
        ? (currentResumeContent.workExperience || []).map((exp: any) => ({
            companyName: exp.company,
            positionTitle: exp.title,
            startDate: exp.startDate,
            endDate: exp.endDate,
            description: (exp.bullets || []).join("\n"),
          }))
        : userProfile.workExperiences.map((exp) => ({
            companyName: exp.companyName,
            positionTitle: exp.positionTitle,
            startDate: exp.startDate.toISOString(),
            endDate: exp.endDate?.toISOString(),
            description: exp.description || "",
          })),
      education:
        useResumeContent && currentResumeContent.education?.length > 0
          ? currentResumeContent.education.map((edu: any) => ({
              institutionName: edu.school || edu.institutionName,
              degreeType: edu.degree || edu.degreeType || "",
              major: edu.major || "",
              graduationDate: edu.graduationDate,
            }))
          : userProfile.education.map((edu) => ({
              institutionName: edu.institutionName,
              degreeType: edu.degreeType || "",
              major: edu.major || "",
              graduationDate: edu.graduationDate?.toISOString(),
            })),
      // Skills: Use resume skills if available, otherwise profile
      skills:
        useResumeContent && currentResumeContent.skillsList?.length > 0
          ? currentResumeContent.skillsList.map((skillName: string) => ({
              skillName,
              proficiencyLevel: undefined,
            }))
          : selectedSkills && selectedSkills.length > 0
          ? userProfile.skills
              .filter((skill) => selectedSkills.includes(skill.skillName))
              .map((skill) => ({
                skillName: skill.skillName,
                proficiencyLevel: skill.proficiencyLevel || undefined,
              }))
          : userProfile.skills.map((skill) => ({
              skillName: skill.skillName,
              proficiencyLevel: skill.proficiencyLevel || undefined,
            })),
      certifications:
        useResumeContent && currentResumeContent.certifications?.length > 0
          ? currentResumeContent.certifications
          : userProfile.certifications.map((cert) => ({
              name: cert.name,
              issuingOrganization: cert.issuingOrganization,
              issueDate: cert.issueDate.toISOString(),
              expirationDate: cert.expirationDate?.toISOString(),
            })),
      projects:
        useResumeContent && currentResumeContent.projects?.length > 0
          ? currentResumeContent.projects
          : userProfile.specialProjects.map((proj) => ({
              projectName: proj.projectName,
              description: proj.description,
              technologies: proj.skillsDemonstrated || [],
              startDate: proj.startDate?.toISOString(),
              endDate: proj.endDate?.toISOString(),
            })),
      templateType: resumeWithTemplate?.template?.type || "chronological",
      templateName: resumeWithTemplate?.template?.name || "",
      userSelectedSkills: selectedSkills || [], // Pass to AI so it knows these are user-selected
      jobDescription,
    };

    const tailoredResume = await aiService.generateTailoredResume(resumeInput);

    res.status(200).json({
      success: true,
      data: {
        ...tailoredResume,
        jobInfo: {
          id: job.id,
          title: job.title,
          company: job.company,
        },
        templateInfo: {
          type: resumeWithTemplate?.template?.type || "chronological",
          name: resumeWithTemplate?.template?.name || "",
        },
      },
    });
  } catch (error) {
    console.error("[Tailor Resume to Job Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to tailor resume to job"
    );
  }
};

export const parseResumeFromFile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.file) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "No file uploaded", [
        { field: "file", message: "File is required" },
      ]);
      return;
    }

    const file = req.file;
    let extractedText = "";

    // Extract text based on file type (DOCX/DOC/TXT only)
    if (
      file.mimetype ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      file.mimetype === "application/msword"
    ) {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      extractedText = result.value;
    } else if (file.mimetype === "text/plain") {
      extractedText = file.buffer.toString("utf8");
    } else {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Unsupported file type. Only DOCX, DOC, and TXT are supported."
      );
      return;
    }

    if (!extractedText || extractedText.trim().length < 50) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Could not extract sufficient text from the resume. Please check your file."
      );
      return;
    }

    // Parse resume using AI
    const parsedData = await aiService.parseResume(extractedText);

    res.status(200).json({
      success: true,
      data: parsedData,
    });
  } catch (error: any) {
    console.error("[Parse Resume Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to parse resume"
    );
  }
};

export const researchCompany = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { companyName, industry } = req.body;

    if (!companyName) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Company name is required",
        [{ field: "companyName", message: "Company name is required" }]
      );
      return;
    }

    console.log(`[Company Research] Researching: ${companyName}`);

    // Use AI to research the company
    const companyResearch = await aiService.researchCompany({
      companyName,
    });

    res.status(200).json({
      success: true,
      data: companyResearch,
    });
  } catch (error: any) {
    console.error("[Research Company Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to research company"
    );
  }
};

export const getEditingSuggestions = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { content, type } = req.body;

    if (!content) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Content is required", [
        { field: "content", message: "Content is required" },
      ]);
      return;
    }

    if (!type) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Type is required", [
        { field: "type", message: "Type is required" },
      ]);
      return;
    }

    console.log(`[Editing Suggestions] Analyzing ${type} content`);

    // Get AI editing suggestions
    const suggestions = await aiService.getEditingSuggestions({
      content,
      type,
    });

    res.status(200).json({
      success: true,
      data: suggestions,
    });
  } catch (error: any) {
    console.error("[Get Editing Suggestions Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to get editing suggestions"
    );
  }
};

export const analyzeExperienceRelevance = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { userId, jobId } = req.body;

    if (!userId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "User ID is required", [
        { field: "userId", message: "User ID is required" },
      ]);
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    console.log(
      `[Experience Analysis] Analyzing experiences for user ${userId} and job ${jobId}`
    );

    // Fetch user profile with experiences
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        workExperiences: {
          orderBy: { displayOrder: "asc" },
        },
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    if (
      !userProfile.workExperiences ||
      userProfile.workExperiences.length === 0
    ) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "No work experiences found for user"
      );
      return;
    }

    // Fetch job opportunity
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job not found");
      return;
    }

    // Format experiences for AI analysis
    const experiences = userProfile.workExperiences.map((exp) => ({
      positionTitle: exp.positionTitle,
      companyName: exp.companyName,
      startDate: exp.startDate.toISOString().split("T")[0],
      endDate: exp.endDate ? exp.endDate.toISOString().split("T")[0] : null,
      description: exp.description || "",
    }));

    // Analyze experience relevance using AI
    const analysis = await aiService.analyzeExperienceRelevance({
      experiences,
      jobDescription: job.description || "",
      jobTitle: job.title,
    });

    res.status(200).json({
      success: true,
      data: analysis,
    });
  } catch (error: any) {
    console.error("[Analyze Experience Relevance Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to analyze experience relevance"
    );
  }
};

/**
 * Analyze job match between user profile and a job opportunity
 * Implements caching: checks DB for existing analysis, uses cache if fresh (< 24 hours),
 * otherwise calls AI service and saves result to DB
 */
export const analyzeJobMatch = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const { jobId, forceRefresh, weights: weightOverrides } = req.body;

    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    const preferenceWeights = await getUserMatchPreferences(userId);
    const overrideWeights = sanitizeWeightInput(weightOverrides);
    const finalWeights = mergeWeightSets(
      { ...DEFAULT_MATCH_WEIGHTS },
      preferenceWeights,
      overrideWeights
    );

    const now = new Date();
    const cacheExpiryDate = new Date(now);
    cacheExpiryDate.setHours(cacheExpiryDate.getHours() - 24);

    const cachedAnalysis = await prisma.job_match_analysis.findFirst({
      where: {
        job_id: jobId,
        user_id: userId,
      },
      orderBy: {
        analysis_date: "desc",
      },
    });

    if (!forceRefresh && cachedAnalysis && cachedAnalysis.analysis_date) {
      const analysisDate = new Date(cachedAnalysis.analysis_date);
      const cachedWeights = parseWeightsFromJson(
        cachedAnalysis.weights_used as unknown
      );
      if (
        analysisDate >= cacheExpiryDate &&
        cachedWeights &&
        weightsEqual(cachedWeights, finalWeights)
      ) {
        const cachedData = {
          overallMatchScore: cachedAnalysis.overall_match_score,
          categoryScores: cachedAnalysis.category_scores as any,
          strengths: cachedAnalysis.strengths as any,
          gaps: cachedAnalysis.gaps as any,
          improvementSuggestions: cachedAnalysis.improvement_suggestions as any,
          matchedSkills: cachedAnalysis.matched_skills as any,
          missingSkills: cachedAnalysis.missing_skills as any,
        };

        res.status(200).json({
          success: true,
          data: cachedData,
          cached: true,
          analysisDate: cachedAnalysis.analysis_date,
          weightsUsed: formatWeightsForResponse(cachedWeights),
        });
        return;
      }
    }

    // Cache miss or stale - fetch fresh data and analyze
    // Fetch user profile with all relevant data
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        workExperiences: {
          orderBy: { displayOrder: "asc" },
        },
        education: {
          orderBy: { displayOrder: "asc" },
        },
        skills: {
          orderBy: { displayOrder: "asc" },
        },
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    // Fetch job opportunity
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    // Verify job belongs to user
    if (job.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to access this job"
      );
      return;
    }

    // Build input for AI service
    const jobMatchingInput: JobMatchingInput = {
      jobDescription: job.description || "",
      userSkills: userProfile.skills.map((skill) => ({
        skillName: skill.skillName,
        proficiencyLevel: skill.proficiencyLevel || undefined,
        yearsOfExperience: skill.yearsOfExperience
          ? Number(skill.yearsOfExperience)
          : undefined,
      })),
      userExperience: userProfile.workExperiences.map((exp) => ({
        companyName: exp.companyName,
        positionTitle: exp.positionTitle,
        startDate: exp.startDate.toISOString(),
        endDate: exp.endDate?.toISOString(),
        description: exp.description || "",
      })),
      userEducation: userProfile.education.map((edu) => ({
        degreeType: edu.degreeType || "",
        major: edu.major || "",
        institutionName: edu.institutionName || undefined,
        graduationDate: edu.graduationDate?.toISOString(),
      })),
      companyName: job.company,
      jobTitle: job.title,
      weights: finalWeights,
    };

    // Call AI service
    const analysisResult = await aiService.analyzeJobMatch(jobMatchingInput);

    const createdAnalysis = await prisma.job_match_analysis.create({
      data: {
        job_id: jobId,
        user_id: userId,
        overall_match_score: analysisResult.overallMatchScore,
        category_scores: analysisResult.categoryScores as any,
        strengths: analysisResult.strengths as any,
        gaps: analysisResult.gaps as any,
        improvement_suggestions: analysisResult.improvementSuggestions as any,
        matched_skills: analysisResult.matchedSkills as any,
        missing_skills: analysisResult.missingSkills as any,
        weights_used: finalWeights as unknown as Prisma.InputJsonValue,
        analysis_date: now,
        created_at: now,
        updated_at: now,
      },
    });

    // Return result
    res.status(200).json({
      success: true,
      data: analysisResult,
      cached: false,
      analysisDate: createdAnalysis.analysis_date,
      weightsUsed: formatWeightsForResponse(finalWeights),
    });
  } catch (error) {
    console.error("[Analyze Job Match Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to analyze job match"
    );
  }
};

/**
 * Get saved job match weighting preferences
 */
export const getJobMatchPreferences = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    const prefsRecord = await prisma.job_match_preferences.findUnique({
      where: { user_id: userId },
    });

    const sanitized =
      prefsRecord &&
      sanitizeWeightInput({
        skills: prefsRecord.skills_weight
          ? Number(prefsRecord.skills_weight)
          : undefined,
        experience: prefsRecord.experience_weight
          ? Number(prefsRecord.experience_weight)
          : undefined,
        education: prefsRecord.education_weight
          ? Number(prefsRecord.education_weight)
          : undefined,
        requirements: prefsRecord.requirements_weight
          ? Number(prefsRecord.requirements_weight)
          : undefined,
        customCriteria:
          (prefsRecord.custom_criteria as Record<string, number>) || undefined,
      });

    const responseWeights = sanitized ?? {
      ...DEFAULT_MATCH_WEIGHTS,
      customCriteria: undefined,
    };

    res.status(200).json({
      success: true,
      data: {
        weights: formatWeightsForResponse(responseWeights),
        isCustom: Boolean(prefsRecord),
        defaultWeights: formatWeightsForResponse(DEFAULT_MATCH_WEIGHTS),
      },
    });
  } catch (error) {
    console.error("[Get Job Match Preferences Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch job match preferences"
    );
  }
};

/**
 * Update job match weighting preferences
 */
export const updateJobMatchPreferences = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    const sanitized = sanitizeWeightInput(req.body);
    if (!sanitized) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Provide at least one valid weight value",
        [
          {
            field: "weights",
            message:
              "Weights must be numbers greater than 0. Adjust at least one slider.",
          },
        ]
      );
      return;
    }

    await prisma.job_match_preferences.upsert({
      where: { user_id: userId },
      create: {
        user_id: userId,
        skills_weight: new Prisma.Decimal(sanitized.skills),
        experience_weight: new Prisma.Decimal(sanitized.experience),
        education_weight: new Prisma.Decimal(sanitized.education),
        requirements_weight: new Prisma.Decimal(sanitized.requirements),
        custom_criteria: sanitized.customCriteria
          ? (sanitized.customCriteria as Prisma.InputJsonValue)
          : Prisma.DbNull,
        created_at: new Date(),
        updated_at: new Date(),
      },
      update: {
        skills_weight: new Prisma.Decimal(sanitized.skills),
        experience_weight: new Prisma.Decimal(sanitized.experience),
        education_weight: new Prisma.Decimal(sanitized.education),
        requirements_weight: new Prisma.Decimal(sanitized.requirements),
        custom_criteria: sanitized.customCriteria
          ? (sanitized.customCriteria as Prisma.InputJsonValue)
          : Prisma.DbNull,
        updated_at: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      data: {
        weights: formatWeightsForResponse(sanitized),
      },
    });
  } catch (error) {
    console.error("[Update Job Match Preferences Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to update job match preferences"
    );
  }
};

/**
 * Get job match analysis history for a job
 */
export const getJobMatchHistory = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const { jobId } = req.params;
    const limitParam = req.query.limit as string | undefined;
    const limit = Math.min(
      Math.max(parseInt(limitParam || "20", 10) || 20, 1),
      100
    );

    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
      select: { id: true, userId: true, title: true, company: true },
    });

    if (!job || job.userId !== userId) {
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "Job opportunity not found or access denied"
      );
      return;
    }

    const history = await prisma.job_match_analysis.findMany({
      where: { job_id: jobId, user_id: userId },
      orderBy: { analysis_date: "desc" },
      take: limit,
    });

    const entries = history.map((entry) => {
      const weights = parseWeightsFromJson(entry.weights_used as unknown);
      return {
        id: entry.id,
        analysisDate: entry.analysis_date,
        overallMatchScore: entry.overall_match_score,
        categoryScores: entry.category_scores as Record<string, number>,
        strengths: entry.strengths as any,
        gaps: entry.gaps as any,
        weightsUsed: weights ? formatWeightsForResponse(weights) : undefined,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        job: {
          id: job.id,
          title: job.title,
          company: job.company,
        },
        entries,
      },
    });
  } catch (error) {
    console.error("[Get Job Match History Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch job match history"
    );
  }
};

/**
 * Compare latest job match scores across jobs
 */
export const getJobMatchComparison = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    const statusFilter = (req.query.status as string) || "all";
    const limitParam = req.query.limit as string | undefined;
    const limit = Math.min(
      Math.max(parseInt(limitParam || "10", 10) || 10, 1),
      100
    );
    const minScoreParam = req.query.minScore as string | undefined;
    const minScore = Math.max(parseInt(minScoreParam || "0", 10) || 0, 0);

    const jobWhere: Prisma.JobOpportunityWhereInput = {
      userId,
    };

    if (
      statusFilter !== "all" &&
      [
        "interested",
        "applied",
        "phone_screen",
        "interview",
        "offer",
        "rejected",
      ].includes(statusFilter)
    ) {
      jobWhere.currentStatus = statusFilter as any;
    }

    const jobs = await prisma.jobOpportunity.findMany({
      where: jobWhere,
      orderBy: { updatedAt: "desc" },
      take: limit * 3,
      select: {
        id: true,
        title: true,
        company: true,
        currentStatus: true,
      },
    });

    const comparisons = (
      await Promise.all(
        jobs.map(async (job) => {
          const latestAnalysis = await prisma.job_match_analysis.findFirst({
            where: { job_id: job.id, user_id: userId },
            orderBy: { analysis_date: "desc" },
          });

          if (!latestAnalysis) return null;
          if (latestAnalysis.overall_match_score < minScore) return null;

          const weights = parseWeightsFromJson(
            latestAnalysis.weights_used as unknown
          );

          return {
            jobId: job.id,
            title: job.title,
            company: job.company,
            status: job.currentStatus,
            latestScore: latestAnalysis.overall_match_score,
            analysisDate: latestAnalysis.analysis_date,
            weightsUsed: weights
              ? formatWeightsForResponse(weights)
              : undefined,
          };
        })
      )
    )
      .filter(Boolean)
      .sort((a, b) => (b as any).latestScore - (a as any).latestScore)
      .slice(0, limit) as Array<{
      jobId: string;
      title: string;
      company: string;
      status: string | null;
      latestScore: number;
      analysisDate: Date | null;
      weightsUsed?: JobMatchPreferencesType;
    }>;

    res.status(200).json({
      success: true,
      data: comparisons,
    });
  } catch (error) {
    console.error("[Get Job Match Comparison Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to fetch job match comparison data"
    );
  }
};

/**
 * Export job match analysis data to CSV
 */
export const exportJobMatchAnalysis = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    const jobIdsParam = (req.query.jobIds as string) || "";
    const jobIds = jobIdsParam
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);

    if (!jobIds.length) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Provide at least one jobId to export",
        [{ field: "jobIds", message: "Comma separated job IDs are required" }]
      );
      return;
    }

    const jobs = await prisma.jobOpportunity.findMany({
      where: {
        id: { in: jobIds },
        userId,
      },
      select: {
        id: true,
        title: true,
        company: true,
      },
    });

    if (!jobs.length) {
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "No matching jobs found for export"
      );
      return;
    }

    const jobMap = new Map<string, { title: string; company: string }>();
    jobs.forEach((job) =>
      jobMap.set(job.id, { title: job.title, company: job.company })
    );

    const analyses = await prisma.job_match_analysis.findMany({
      where: {
        job_id: { in: jobs.map((job) => job.id) },
        user_id: userId,
      },
      orderBy: [{ job_id: "asc" }, { analysis_date: "desc" }],
    });

    const headers = [
      "Job ID",
      "Job Title",
      "Company",
      "Analysis Date",
      "Overall Score",
      "Skills Score",
      "Experience Score",
      "Education Score",
      "Requirements Score",
      "Top Strength",
      "Top Gap",
      "Weights Used",
    ];

    const rows = analyses.map((analysis) => {
      const jobInfo = jobMap.get(analysis.job_id);
      const strengths = (analysis.strengths as any[]) || [];
      const gaps = (analysis.gaps as any[]) || [];
      const weights = parseWeightsFromJson(analysis.weights_used as unknown);

      return [
        escapeCsvField(analysis.job_id),
        escapeCsvField(jobInfo?.title ?? ""),
        escapeCsvField(jobInfo?.company ?? ""),
        escapeCsvField(
          analysis.analysis_date
            ? new Date(analysis.analysis_date).toISOString()
            : ""
        ),
        escapeCsvField(analysis.overall_match_score),
        escapeCsvField(
          (analysis.category_scores as Record<string, number>)?.skills ?? ""
        ),
        escapeCsvField(
          (analysis.category_scores as Record<string, number>)?.experience ?? ""
        ),
        escapeCsvField(
          (analysis.category_scores as Record<string, number>)?.education ?? ""
        ),
        escapeCsvField(
          (analysis.category_scores as Record<string, number>)?.requirements ??
            ""
        ),
        escapeCsvField(strengths[0]?.description ?? ""),
        escapeCsvField(gaps[0]?.description ?? ""),
        escapeCsvField(
          weights ? JSON.stringify(formatWeightsForResponse(weights)) : ""
        ),
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="job-match-analysis-${Date.now()}.csv"`
    );
    res.status(200).send(csvContent);
  } catch (error) {
    console.error("[Export Job Match Analysis Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to export job match analysis"
    );
  }
};

/**
 * Analyze skills gap between user skills and job requirements
 * Implements caching: checks DB for existing analysis, uses cache if fresh (< 24 hours),
 * otherwise calls AI service and saves result to DB
 */
export const analyzeSkillsGap = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const { jobId, forceRefresh } = req.body;

    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    // Check for cached analysis (within last 24 hours)
    const cacheExpiryHours = 24;
    const cacheExpiryDate = new Date();
    cacheExpiryDate.setHours(cacheExpiryDate.getHours() - cacheExpiryHours);

    const cachedAnalysis = await prisma.skills_gap_analysis.findUnique({
      where: {
        job_id_user_id: {
          job_id: jobId,
          user_id: userId,
        },
      },
    } as any);

    // Return cached result if it exists and is fresh (skip if forceRefresh is true)
    if (!forceRefresh && cachedAnalysis && cachedAnalysis.analysis_date) {
      const analysisDate = new Date(cachedAnalysis.analysis_date);
      if (analysisDate >= cacheExpiryDate) {
        // Cache is fresh, return cached result
        const cachedData = {
          matchedSkills: cachedAnalysis.matched_skills as any,
          missingSkills: cachedAnalysis.missing_skills as any,
          weakSkills: cachedAnalysis.weak_skills as any,
          learningResources: cachedAnalysis.learning_resources as any,
          prioritizedLearningPath:
            cachedAnalysis.prioritized_learning_path as any,
          overallGapScore: cachedAnalysis.overall_gap_score,
        };

        res.status(200).json({
          success: true,
          data: cachedData,
          cached: true,
        });
        return;
      }
    }

    // Cache miss or stale - fetch fresh data and analyze
    // Fetch user profile with skills
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        skills: {
          orderBy: { displayOrder: "asc" },
        },
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    // Fetch job opportunity
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    // Verify job belongs to user
    if (job.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to access this job"
      );
      return;
    }

    // Build input for AI service
    const skillsGapInput: SkillsGapInput = {
      jobDescription: job.description || "",
      userSkills: userProfile.skills.map((skill) => ({
        skillName: skill.skillName,
        proficiencyLevel: skill.proficiencyLevel || undefined,
        yearsOfExperience: skill.yearsOfExperience
          ? Number(skill.yearsOfExperience)
          : undefined,
      })),
      jobTitle: job.title,
      companyName: job.company,
    };

    // Call AI service
    const analysisResult = await aiService.analyzeSkillsGap(skillsGapInput);

    // Save to database (upsert - update if exists, create if not)
    // The trigger will automatically create history snapshot
    const analysisDate = new Date();
    await prisma.skills_gap_analysis.upsert({
      where: {
        job_id_user_id: {
          job_id: jobId,
          user_id: userId,
        },
      } as any,
      create: {
        job_id: jobId,
        user_id: userId,
        matched_skills: analysisResult.matchedSkills as any,
        missing_skills: analysisResult.missingSkills as any,
        weak_skills: analysisResult.weakSkills as any,
        learning_resources: analysisResult.learningResources as any,
        prioritized_learning_path:
          analysisResult.prioritizedLearningPath as any,
        overall_gap_score: analysisResult.overallGapScore,
        analysis_date: analysisDate,
      },
      update: {
        matched_skills: analysisResult.matchedSkills as any,
        missing_skills: analysisResult.missingSkills as any,
        weak_skills: analysisResult.weakSkills as any,
        learning_resources: analysisResult.learningResources as any,
        prioritized_learning_path:
          analysisResult.prioritizedLearningPath as any,
        overall_gap_score: analysisResult.overallGapScore,
        analysis_date: analysisDate,
        updated_at: new Date(),
      },
    });

    // Return result
    res.status(200).json({
      success: true,
      data: analysisResult,
      cached: false,
    });
  } catch (error) {
    console.error("[Analyze Skills Gap Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to analyze skills gap"
    );
  }
};

/**
 * Get interview insights and preparation recommendations for a job
 * Implements caching: checks DB for existing insights, uses cache if fresh (< 7 days),
 * otherwise calls AI service and saves result to DB
 * POST /api/ai/interview-insights/analyze
 */
export const getInterviewInsights = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const { jobId, forceRefresh } = req.body;

    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    // Check for cached insights (within last 60 days - interview insights change less frequently)
    const cacheExpiryDays = 60;
    const cacheExpiryDate = new Date();
    cacheExpiryDate.setDate(cacheExpiryDate.getDate() - cacheExpiryDays);

    const cachedInsights = await prisma.interview_insights.findUnique({
      where: {
        job_id: jobId,
      },
    });

    // Return cached result if it exists and is fresh (skip if forceRefresh is true)
    if (!forceRefresh && cachedInsights && cachedInsights.research_date) {
      const researchDate = new Date(
        (cachedInsights.updated_at ?? cachedInsights.created_at) as Date
      );
      if (researchDate >= cacheExpiryDate) {
        // Cache is fresh, return cached result
        const cachedData = {
          companyName: cachedInsights.company_name,
          jobTitle: cachedInsights.job_title,
          interviewProcess: cachedInsights.interview_process as any,
          commonQuestions: cachedInsights.common_questions as any,
          interviewerInformation: cachedInsights.interviewer_information as any,
          companySpecificInsights:
            cachedInsights.company_specific_insights as any,
          preparationRecommendations:
            cachedInsights.preparation_recommendations as any,
          researchDate: cachedInsights.research_date
            .toISOString()
            .split("T")[0],
          confidence: cachedInsights.confidence as "high" | "medium" | "low",
        };

        res.status(200).json({
          success: true,
          data: cachedData,
          cached: true,
        });
        return;
      }
    }

    // Cache miss or stale - fetch fresh data
    // Fetch job opportunity
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    // Verify job belongs to user
    if (job.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to access this job"
      );
      return;
    }

    // Get company information if available
    let companyWebsite: string | undefined;
    let industry: string | undefined;

    if (job.companyId) {
      const company = await prisma.company.findUnique({
        where: { id: job.companyId },
        select: { website: true, industry: true },
      });
      if (company) {
        companyWebsite = company.website || undefined;
        industry = company.industry || undefined;
      }
    }

    // Build input for AI service
    const insightsInput = {
      companyName: job.company,
      jobTitle: job.title,
      jobDescription: job.description || undefined,
      industry: industry,
      companyWebsite: companyWebsite,
    };

    // Call AI service
    const insightsResult = await aiService.getInterviewInsights(insightsInput);

    // Save to database (upsert - update if exists, create if not)
    await prisma.interview_insights.upsert({
      where: {
        job_id: jobId,
      },
      create: {
        job_id: jobId,
        company_name: insightsResult.companyName,
        job_title: insightsResult.jobTitle,
        interview_process: insightsResult.interviewProcess as any,
        common_questions: insightsResult.commonQuestions as any,
        interviewer_information: insightsResult.interviewerInformation as any,
        company_specific_insights:
          insightsResult.companySpecificInsights as any,
        preparation_recommendations:
          insightsResult.preparationRecommendations as any,
        research_date: new Date(insightsResult.researchDate),
        confidence: insightsResult.confidence,
        analysis_date: new Date(),
      },
      update: {
        company_name: insightsResult.companyName,
        job_title: insightsResult.jobTitle,
        interview_process: insightsResult.interviewProcess as any,
        common_questions: insightsResult.commonQuestions as any,
        interviewer_information: insightsResult.interviewerInformation as any,
        company_specific_insights:
          insightsResult.companySpecificInsights as any,
        preparation_recommendations:
          insightsResult.preparationRecommendations as any,
        research_date: new Date(insightsResult.researchDate),
        confidence: insightsResult.confidence,
        analysis_date: new Date(),
        updated_at: new Date(),
      },
    });

    // Return result
    res.status(200).json({
      success: true,
      data: insightsResult,
      cached: false,
    });
  } catch (error) {
    console.error("[Get Interview Insights Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get interview insights"
    );
  }
};

/**
 * Update interview preparation checklist item completion status
 * PUT /api/ai/interview-insights/checklist
 */
export const updateChecklistItem = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const { jobId, taskIndex, completed } = req.body;
    console.log(" [Job Id]", jobId);

    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    if (taskIndex === undefined || taskIndex === null) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Task index is required",
        [{ field: "taskIndex", message: "Task index is required" }]
      );
      return;
    }

    if (typeof completed !== "boolean") {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Completed must be a boolean",
        [{ field: "completed", message: "Completed must be a boolean" }]
      );
      return;
    }

    // Verify job belongs to user
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
      select: { userId: true },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    if (job.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to access this job"
      );
      return;
    }

    // Get existing insights - using job_id to find the record
    const insights = await prisma.interview_insights.findFirst({
      where: { job_id: jobId },
    });

    if (!insights) {
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "Interview insights not found. Please analyze the job first."
      );
      return;
    }

    // Update the specific checklist item
    const prepRecs = insights.preparation_recommendations as any;

    if (
      !prepRecs?.preparationChecklist ||
      !Array.isArray(prepRecs.preparationChecklist)
    ) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "No checklist items found"
      );
      return;
    }

    if (taskIndex < 0 || taskIndex >= prepRecs.preparationChecklist.length) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Invalid task index");
      return;
    }

    // Update the completion status
    prepRecs.preparationChecklist[taskIndex].completed = completed;

    // Save back to database - using the record's id
    await prisma.interview_insights.update({
      where: { id: insights.id },
      data: {
        preparation_recommendations: prepRecs as any,
        updated_at: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      data: {
        taskIndex,
        completed,
        updatedItem: prepRecs.preparationChecklist[taskIndex],
      },
    });
  } catch (error) {
    console.error("[Update Checklist Item Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to update checklist item"
    );
  }
};

/**
 * Bulk update interview preparation checklist items
 * PUT /api/ai/interview-insights/checklist/bulk
 */
export const updateChecklistBulk = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const { jobId, updates } = req.body;

    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    if (!updates || !Array.isArray(updates)) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Updates must be an array",
        [{ field: "updates", message: "Updates must be an array" }]
      );
      return;
    }

    // Verify job belongs to user
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
      select: { userId: true },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    if (job.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to access this job"
      );
      return;
    }

    // Get existing insights - using job_id to find the record
    const insights = await prisma.interview_insights.findFirst({
      where: { job_id: jobId },
    });

    if (!insights) {
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "Interview insights not found. Please analyze the job first."
      );
      return;
    }

    // Update multiple checklist items
    const prepRecs = insights.preparation_recommendations as any;

    if (
      !prepRecs?.preparationChecklist ||
      !Array.isArray(prepRecs.preparationChecklist)
    ) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "No checklist items found"
      );
      return;
    }

    // Apply all updates
    for (const update of updates) {
      const { taskIndex, completed } = update;

      if (
        taskIndex >= 0 &&
        taskIndex < prepRecs.preparationChecklist.length &&
        typeof completed === "boolean"
      ) {
        prepRecs.preparationChecklist[taskIndex].completed = completed;
      }
    }

    // Save back to database - using the record's id
    await prisma.interview_insights.update({
      where: { id: insights.id },
      data: {
        preparation_recommendations: prepRecs as any,
        updated_at: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      data: {
        updatedCount: updates.length,
        preparationChecklist: prepRecs.preparationChecklist,
      },
    });
  } catch (error) {
    console.error("[Update Checklist Bulk Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to update checklist items"
    );
  }
};

/**
 * Get skills gap progress tracking for a specific job
 * Returns historical snapshots showing how gap scores and skills have changed over time
 * GET /api/ai/skills-gap/progress/:jobId
 */
export const getSkillsGapProgress = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const { jobId } = req.params;

    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    // Verify job belongs to user
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    if (job.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to access this job"
      );
      return;
    }

    // Query history table using Prisma
    const history = await prisma.skills_gap_analysis_history.findMany({
      where: {
        job_id: jobId,
        user_id: userId,
      },
      orderBy: {
        snapshot_date: "desc",
      },
    });

    // Also get current analysis
    const currentAnalysis = await prisma.skills_gap_analysis.findUnique({
      where: {
        job_id_user_id: {
          job_id: jobId,
          user_id: userId,
        },
      } as any,
    });

    // Format response
    const progressData = {
      jobId,
      jobTitle: job.title,
      companyName: job.company,
      currentAnalysis: currentAnalysis
        ? {
            overallGapScore: currentAnalysis.overall_gap_score,
            analysisDate: currentAnalysis.analysis_date,
            matchedSkillsCount: Array.isArray(currentAnalysis.matched_skills)
              ? (currentAnalysis.matched_skills as any[]).length
              : 0,
            missingSkillsCount: Array.isArray(currentAnalysis.missing_skills)
              ? (currentAnalysis.missing_skills as any[]).length
              : 0,
            weakSkillsCount: Array.isArray(currentAnalysis.weak_skills)
              ? (currentAnalysis.weak_skills as any[]).length
              : 0,
          }
        : null,
      history: history.map((h) => ({
        id: h.id,
        overallGapScore: h.overall_gap_score,
        snapshotDate: h.snapshot_date,
        matchedSkillsCount: Array.isArray(h.matched_skills)
          ? (h.matched_skills as any[]).length
          : 0,
        missingSkillsCount: Array.isArray(h.missing_skills)
          ? (h.missing_skills as any[]).length
          : 0,
        weakSkillsCount: Array.isArray(h.weak_skills)
          ? (h.weak_skills as any[]).length
          : 0,
      })),
      progressMetrics:
        history.length > 0
          ? {
              firstScore: history[history.length - 1]?.overall_gap_score || 0,
              latestScore: history[0]?.overall_gap_score || 0,
              scoreImprovement:
                (history[0]?.overall_gap_score || 0) -
                (history[history.length - 1]?.overall_gap_score || 0),
              totalSnapshots: history.length,
              timeSpanDays:
                history.length > 1
                  ? Math.floor(
                      (history[0].snapshot_date.getTime() -
                        history[history.length - 1].snapshot_date.getTime()) /
                        (1000 * 60 * 60 * 24)
                    )
                  : 0,
            }
          : null,
    };

    res.status(200).json({
      success: true,
      data: progressData,
    });
  } catch (error) {
    console.error("[Get Skills Gap Progress Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get skills gap progress"
    );
  }
};

/**
 * Get skills gap trends across all jobs for a user
 * Returns comparison of gap analyses across multiple job opportunities
 * GET /api/ai/skills-gap/trends
 */
export const getSkillsGapTrends = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;

    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    // Get all skills gap analyses for the user
    const analyses = await prisma.skills_gap_analysis.findMany({
      where: { user_id: userId },
      include: {
        job_opportunity: {
          select: {
            id: true,
            title: true,
            company: true,
            industry: true,
          },
        },
      },
    });

    if (analyses.length === 0) {
      res.status(200).json({
        success: true,
        data: {
          totalJobs: 0,
          averageGapScore: 0,
          jobs: [],
          commonMissingSkills: [],
          commonWeakSkills: [],
          skillFrequency: {},
        },
      });
      return;
    }

    // Calculate average gap score
    const averageGapScore = Math.round(
      analyses.reduce((sum, a) => sum + a.overall_gap_score, 0) /
        analyses.length
    );

    // Extract all missing skills and count frequency
    const missingSkillsMap = new Map<
      string,
      { count: number; importance: string[] }
    >();
    const weakSkillsMap = new Map<
      string,
      { count: number; priority: string[] }
    >();

    analyses.forEach((analysis) => {
      const missingSkills = analysis.missing_skills as any[];
      const weakSkills = analysis.weak_skills as any[];

      if (Array.isArray(missingSkills)) {
        missingSkills.forEach((skill: any) => {
          const skillName = skill.skillName || skill.skill_name || "";
          if (skillName) {
            const existing = missingSkillsMap.get(skillName) || {
              count: 0,
              importance: [],
            };
            existing.count++;
            if (
              skill.importance &&
              !existing.importance.includes(skill.importance)
            ) {
              existing.importance.push(skill.importance);
            }
            missingSkillsMap.set(skillName, existing);
          }
        });
      }

      if (Array.isArray(weakSkills)) {
        weakSkills.forEach((skill: any) => {
          const skillName = skill.skillName || skill.skill_name || "";
          if (skillName) {
            const existing = weakSkillsMap.get(skillName) || {
              count: 0,
              priority: [],
            };
            existing.count++;
            if (
              skill.improvementPriority &&
              !existing.priority.includes(skill.improvementPriority)
            ) {
              existing.priority.push(skill.improvementPriority);
            }
            weakSkillsMap.set(skillName, existing);
          }
        });
      }
    });

    // Sort by frequency and get top common skills
    const commonMissingSkills = Array.from(missingSkillsMap.entries())
      .map(([skillName, data]) => ({
        skillName,
        frequency: data.count,
        percentage: Math.round((data.count / analyses.length) * 100),
        importance: data.importance,
      }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 10);

    const commonWeakSkills = Array.from(weakSkillsMap.entries())
      .map(([skillName, data]) => ({
        skillName,
        frequency: data.count,
        percentage: Math.round((data.count / analyses.length) * 100),
        priority: data.priority,
      }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 10);

    // Format job analyses
    const jobs = analyses.map((analysis) => ({
      jobId: analysis.job_id,
      jobTitle: analysis.job_opportunity.title,
      companyName: analysis.job_opportunity.company,
      industry: analysis.job_opportunity.industry,
      overallGapScore: analysis.overall_gap_score,
      analysisDate: analysis.analysis_date,
      matchedSkillsCount: Array.isArray(analysis.matched_skills)
        ? (analysis.matched_skills as any[]).length
        : 0,
      missingSkillsCount: Array.isArray(analysis.missing_skills)
        ? (analysis.missing_skills as any[]).length
        : 0,
      weakSkillsCount: Array.isArray(analysis.weak_skills)
        ? (analysis.weak_skills as any[]).length
        : 0,
    }));

    // Calculate skill frequency across all jobs
    const skillFrequency: Record<string, number> = {};
    analyses.forEach((analysis) => {
      const matchedSkills = analysis.matched_skills as any[];
      if (Array.isArray(matchedSkills)) {
        matchedSkills.forEach((skill: any) => {
          const skillName = skill.skillName || skill.skill_name || "";
          if (skillName) {
            skillFrequency[skillName] = (skillFrequency[skillName] || 0) + 1;
          }
        });
      }
    });

    res.status(200).json({
      success: true,
      data: {
        totalJobs: analyses.length,
        averageGapScore,
        jobs,
        commonMissingSkills,
        commonWeakSkills,
        skillFrequency,
      },
    });
  } catch (error) {
    console.error("[Get Skills Gap Trends Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get skills gap trends"
    );
  }
};

/**
 * Extract job information from a job posting URL
 * POST /api/ai/job/extract-from-url
 */
export const extractJobFromUrl = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { url } = req.body;

    if (!url || typeof url !== "string") {
      sendErrorResponse(res, 400, "BAD_REQUEST", "URL is required");
      return;
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      sendErrorResponse(res, 400, "BAD_REQUEST", "Invalid URL format");
      return;
    }

    const extractedData = await aiService.extractJobFromUrl(url);

    res.status(200).json({
      success: true,
      data: extractedData,
    });
  } catch (error: any) {
    console.error("[Extract Job From URL Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to extract job from URL"
    );
  }
};

export const analyzeInterviewResponse = async (req: Request, res: Response) => {
  try {
    const { question, questionCategory, response, jobTitle, companyName } =
      req.body;

    if (!question || !questionCategory || !response) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const result = await aiService.analyzeInterviewResponse({
      question,
      questionCategory,
      response,
      jobTitle,
      companyName,
    });

    return res.json({ success: true, data: result });
  } catch (error) {
    console.error("[Interview Analysis Controller Error]", error);
    return res
      .status(500)
      .json({ error: "Failed to analyze interview response" });
  }
};

export const generateReferralTemplate = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const input: ReferralTemplateInput = req.body;

    if (!input.contactName || !input.jobTitle || !input.companyName) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required fields: contactName, jobTitle, companyName"
      );
      return;
    }

    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    const fullName =
      [userProfile.firstName, userProfile.lastName].filter(Boolean).join(" ") ||
      undefined;
    const templateInput: ReferralTemplateInput = {
      ...input,
      userProfile: {
        fullName,
        firstName: userProfile.firstName || undefined,
        lastName: userProfile.lastName || undefined,
        name: fullName,
        bio: userProfile.bio || undefined,
        headline: userProfile.headline || undefined,
        locationCity: userProfile.locationCity || undefined,
        locationState: userProfile.locationState || undefined,
        location:
          userProfile.locationCity && userProfile.locationState
            ? `${userProfile.locationCity}, ${userProfile.locationState}`
            : undefined,
      },
    };

    const result = await aiService.generateReferralTemplate(templateInput);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate Referral Template Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate referral template"
    );
  }
};

/**
 * Generate mock interview questions
 * POST /api/ai/mock-interview/generate-questions
 */
export const generateMockInterviewQuestions = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const {
      jobTitle,
      companyName,
      jobDescription,
      insightsData,
      numberOfQuestions,
    } = req.body;

    if (!jobTitle || !companyName) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Job title and company name are required",
        [
          { field: "jobTitle", message: "Job title is required" },
          { field: "companyName", message: "Company name is required" },
        ]
      );
      return;
    }

    console.log(
      `[Mock Interview] Generating questions for ${jobTitle} at ${companyName}`
    );

    const questions = await aiService.generateMockInterviewQuestions({
      jobTitle,
      companyName,
      jobDescription,
      insightsData,
      numberOfQuestions: numberOfQuestions || 5,
    });

    res.status(200).json({
      success: true,
      data: { questions },
    });
  } catch (error: any) {
    console.error("[Generate Mock Interview Questions Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate interview questions"
    );
  }
};

/**
 * Evaluate a mock interview response
 * POST /api/ai/mock-interview/evaluate-response
 */
export const evaluateMockInterviewResponse = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const {
      question,
      category,
      difficulty,
      expectedPoints,
      userResponse,
      jobTitle,
      companyName,
    } = req.body;

    if (!question || !category || !userResponse || !jobTitle || !companyName) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Missing required fields",
        [
          { field: "question", message: "Question is required" },
          { field: "category", message: "Category is required" },
          { field: "userResponse", message: "User response is required" },
          { field: "jobTitle", message: "Job title is required" },
          { field: "companyName", message: "Company name is required" },
        ]
      );
      return;
    }

    console.log(
      `[Mock Interview] Evaluating response for question: ${question.substring(
        0,
        50
      )}...`
    );

    const feedback = await aiService.evaluateMockInterviewResponse({
      question,
      category,
      difficulty: difficulty || "medium",
      expectedPoints,
      userResponse,
      jobTitle,
      companyName,
    });

    res.status(200).json({
      success: true,
      data: { feedback },
    });
  } catch (error: any) {
    console.error("[Evaluate Mock Interview Response Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to evaluate response"
    );
  }
};

/**
 * Generate mock interview performance summary
 * POST /api/ai/mock-interview/generate-summary
 */
export const generateMockInterviewSummary = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const { jobTitle, companyName, responses } = req.body;

    if (!jobTitle || !companyName || !responses || !Array.isArray(responses)) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Missing required fields",
        [
          { field: "jobTitle", message: "Job title is required" },
          { field: "companyName", message: "Company name is required" },
          { field: "responses", message: "Responses array is required" },
        ]
      );
      return;
    }

    if (responses.length === 0) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "At least one response is required"
      );
      return;
    }

    console.log(
      `[Mock Interview] Generating summary for ${responses.length} responses`
    );

    const summary = await aiService.generateMockInterviewSummary({
      jobTitle,
      companyName,
      responses,
    });

    res.status(200).json({
      success: true,
      data: { summary },
    });
  } catch (error: any) {
    console.error("[Generate Mock Interview Summary Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate performance summary"
    );
  }
};

/**
 * Generate LinkedIn message template
 * POST /api/ai/linkedin/message
 */
export const generateLinkedInMessage = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const input: LinkedInMessageInput = req.body;

    if (!input.contactName || !input.messagePurpose) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required fields: contactName, messagePurpose"
      );
      return;
    }

    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        workExperiences: true,
        skills: true,
        education: true,
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    const messageInput: LinkedInMessageInput = {
      ...input,
      userProfile: {
        firstName: userProfile.firstName || undefined,
        lastName: userProfile.lastName || undefined,
        headline: userProfile.headline || undefined,
        bio: userProfile.bio || undefined,
        industry: userProfile.industry || undefined,
        linkedinUrl: userProfile.linkedinUrl || undefined,
      },
    };

    const result = await aiService.generateLinkedInMessage(messageInput);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate LinkedIn Message Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate LinkedIn message"
    );
  }
};

/**
 * Generate LinkedIn profile optimization suggestions
 * POST /api/ai/linkedin/optimization
 */
export const generateLinkedInOptimization = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const input: LinkedInProfileOptimizationInput = req.body;

    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        workExperiences: {
          orderBy: { startDate: "desc" },
        },
        skills: true,
        education: true,
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    const optimizationInput: LinkedInProfileOptimizationInput = {
      ...input,
      userProfile: {
        firstName: userProfile.firstName || undefined,
        lastName: userProfile.lastName || undefined,
        headline: userProfile.headline || undefined,
        bio: userProfile.bio || undefined,
        industry: userProfile.industry || undefined,
        workExperiences: userProfile.workExperiences.map((exp) => ({
          companyName: exp.companyName,
          positionTitle: exp.positionTitle,
          description: exp.description || undefined,
        })),
        skills: userProfile.skills.map((s) => ({
          skillName: s.skillName,
        })),
        education: userProfile.education
          .filter((edu) => edu.degreeType !== null)
          .map((edu) => ({
            institutionName: edu.institutionName,
            degreeType: edu.degreeType!,
            major: edu.major || undefined,
          })),
      },
    };

    const result = await aiService.generateLinkedInOptimization(
      optimizationInput
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate LinkedIn Optimization Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate LinkedIn optimization suggestions"
    );
  }
};

/**
 * Generate networking strategy
 * POST /api/ai/linkedin/networking-strategy
 */
export const generateNetworkingStrategy = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const input: NetworkingStrategyInput = req.body;

    if (!input.networkingGoals || input.networkingGoals.length === 0) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required field: networkingGoals"
      );
      return;
    }

    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        skills: true,
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    const strategyInput: NetworkingStrategyInput = {
      ...input,
      userProfile: {
        industry: userProfile.industry || undefined,
        headline: userProfile.headline || undefined,
        skills: userProfile.skills.map((s) => ({
          skillName: s.skillName,
        })),
      },
    };

    const result = await aiService.generateNetworkingStrategy(strategyInput);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate Networking Strategy Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate networking strategy"
    );
  }
};

/**
 * Generate content sharing strategy
 * POST /api/ai/linkedin/content-strategy
 */
export const generateContentSharingStrategy = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const input: ContentSharingStrategyInput = req.body;

    if (!input.goals || input.goals.length === 0 || !input.targetAudience) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required fields: goals, targetAudience"
      );
      return;
    }

    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        skills: true,
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    const strategyInput: ContentSharingStrategyInput = {
      ...input,
      userProfile: {
        industry: userProfile.industry || undefined,
        headline: userProfile.headline || undefined,
        skills: userProfile.skills.map((s) => ({
          skillName: s.skillName,
        })),
      },
    };

    const result = await aiService.generateContentSharingStrategy(
      strategyInput
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate Content Sharing Strategy Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate content sharing strategy"
    );
  }
};

/**
 * Generate networking campaign
 * POST /api/ai/linkedin/networking-campaign
 */
export const generateNetworkingCampaign = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const input: NetworkingCampaignInput = req.body;

    if (
      !input.campaignName ||
      !input.targetCompanies ||
      !input.targetRoles ||
      !input.goals ||
      !input.timeline
    ) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required fields: campaignName, targetCompanies, targetRoles, goals, timeline"
      );
      return;
    }

    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        skills: true,
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    const campaignInput: NetworkingCampaignInput = {
      ...input,
      userProfile: {
        industry: userProfile.industry || undefined,
        headline: userProfile.headline || undefined,
        skills: userProfile.skills.map((s) => ({
          skillName: s.skillName,
        })),
      },
    };

    const result = await aiService.generateNetworkingCampaign(campaignInput);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate Networking Campaign Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate networking campaign"
    );
  }
};

/**
 * Generate informational interview outreach template
 * POST /api/ai/informational-interview/outreach-template
 */
export const generateInformationalInterviewOutreach = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const {
      contactId,
      contactName,
      contactCompany,
      contactJobTitle,
      relationshipStrength,
      userGoals,
    } = req.body;

    if (!contactName) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required field: contactName"
      );
      return;
    }

    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    const userFullName =
      [userProfile.firstName, userProfile.lastName].filter(Boolean).join(" ") ||
      userProfile.preferredName ||
      "User";

    const result = await aiService.generateInformationalInterviewOutreach({
      contactName,
      contactCompany,
      contactJobTitle,
      contactIndustry: req.body.contactIndustry,
      userFullName,
      userHeadline: userProfile.headline || undefined,
      userGoals,
      relationshipStrength,
    });

    const template = result.message;

    res.status(200).json({
      success: true,
      data: { template },
    });
  } catch (error: any) {
    console.error("[Generate Informational Interview Outreach Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate outreach template"
    );
  }
};

/**
 * Generate informational interview preparation framework
 * POST /api/ai/informational-interview/preparation-framework
 */
export const generateInformationalInterviewPreparation = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const {
      contactId,
      contactName,
      contactCompany,
      contactJobTitle,
      contactIndustry,
      userGoals,
      topicsToDiscuss,
    } = req.body;

    if (!contactName) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required field: contactName"
      );
      return;
    }

    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        skills: true,
        workExperiences: true,
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    const result = await aiService.generateInformationalInterviewPreparation({
      contactName,
      contactCompany,
      contactJobTitle,
      contactIndustry,
      userGoals,
      userBackground: userProfile.headline || undefined,
      topicsToDiscuss,
    });

    const framework = result.framework;

    res.status(200).json({
      success: true,
      data: { framework },
    });
  } catch (error: any) {
    console.error(
      "[Generate Informational Interview Preparation Error]",
      error
    );
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate preparation framework"
    );
  }
};

/**
 * Generate informational interview follow-up template
 * POST /api/ai/informational-interview/follow-up-template
 */
export const generateInformationalInterviewFollowUp = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { contactId, contactName, interviewDate, keyInsights, nextSteps } =
      req.body;

    if (!contactName) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required field: contactName"
      );
      return;
    }

    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    const userFullName =
      [userProfile.firstName, userProfile.lastName].filter(Boolean).join(" ") ||
      userProfile.preferredName ||
      "User";

    const result = await aiService.generateInformationalInterviewFollowUp({
      contactName,
      interviewDate,
      keyInsights,
      nextSteps,
      userFullName,
      specificMention: keyInsights,
    });

    const template = result.message;

    res.status(200).json({
      success: true,
      data: { template },
    });
  } catch (error: any) {
    console.error("[Generate Informational Interview Follow-Up Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate follow-up template"
    );
  }
};

export const getInterviewAnalyticsInsights = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    // Fetch user's interview data
    const jobs = await prisma.jobOpportunity.findMany({
      where: { userId },
      include: {
        applicationHistory: {
          orderBy: { timestamp: "asc" },
        },
      },
    });

    // Calculate key metrics
    const totalInterviews = jobs.filter((job) =>
      job.applicationHistory.some((h) => h.status === "interview")
    ).length;
    console.log(`[Interview Analytics] Total Interviews: ${totalInterviews}`);

    const totalOffers = jobs.filter(
      (job) => job.currentStatus === "offer"
    ).length;
    const successRate =
      totalInterviews > 0
        ? Math.round((totalOffers / totalInterviews) * 100 * 10) / 10
        : 0;

    // Build context for AI analysis
    const analyticsContext = {
      totalJobs: jobs.length,
      totalInterviews,
      totalOffers,
      successRate,
      industries: [...new Set(jobs.map((j) => j.industry).filter(Boolean))],
      jobTypes: [...new Set(jobs.map((j) => j.jobType).filter(Boolean))],
      recentTrend: jobs.length > 0 ? "improving" : "stable",
    };

    // Try AI service, fall back to rule-based insights on error
    let aiInsights: AnalyticsInsights;
    try {
      aiInsights = await aiService.generateInterviewAnalyticsInsights(
        analyticsContext
      );
    } catch (error) {
      console.error(
        "[Interview Analytics] AI generation failed, using fallback:",
        error
      );
      aiInsights = generateFallbackInsights(analyticsContext);
    }

    // Calculate industry average (simulated - in production, this would be from aggregated data)
    const industryAverage = 25; // Placeholder
    const topPerformers = 60; // Placeholder

    res.status(200).json({
      success: true,
      data: {
        strengths: aiInsights.strengths || [],
        improvements: aiInsights.improvements || [],
        optimalStrategies: aiInsights.optimalStrategies || [],
        benchmarks: {
          yourSuccessRate: successRate,
          industryAverage,
          topPerformers,
        },
      },
    });
  } catch (error) {
    console.error("[Interview Analytics Insights Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get interview analytics insights"
    );
  }
};

// Helper function at the bottom of ai.controller.ts
const generateFallbackInsights = (
  context: AnalyticsContext
): AnalyticsInsights => {
  const strengths: Array<{ area: string; evidence: string }> = [];
  const improvements: Array<{
    area: string;
    suggestion: string;
    priority: "high" | "medium" | "low";
  }> = [];
  const optimalStrategies: Array<{ strategy: string; reasoning: string }> = [];

  // Analyze success rate
  if (context.successRate >= 40) {
    strengths.push({
      area: "Strong Interview Performance",
      evidence: `Your ${context.successRate}% interview-to-offer conversion rate is above the industry average of 25%.`,
    });
  } else if (context.successRate < 25 && context.totalInterviews >= 3) {
    improvements.push({
      area: "Interview Conversion Rate",
      suggestion:
        "Focus on improving interview performance through mock interviews and behavioral question practice.",
      priority: "high",
    });
  }

  // Application volume
  if (context.totalJobs >= 20) {
    strengths.push({
      area: "Application Volume",
      evidence: `You've tracked ${context.totalJobs} opportunities, showing strong dedication to your job search.`,
    });
  } else if (context.totalJobs < 10) {
    improvements.push({
      area: "Application Volume",
      suggestion:
        "Consider increasing your application volume to create more interview opportunities.",
      priority: "medium",
    });
  }

  // Industry focus
  if (context.industries.length === 1) {
    optimalStrategies.push({
      strategy: "Maintain focused industry targeting",
      reasoning: `Focusing on ${context.industries[0]} allows you to develop deep industry knowledge and tailor your approach.`,
    });
  } else if (context.industries.length > 5) {
    improvements.push({
      area: "Industry Focus",
      suggestion:
        "Consider narrowing your focus to 2-3 target industries for more tailored applications.",
      priority: "medium",
    });
  }

  // Interview practice
  if (context.totalInterviews < 5) {
    improvements.push({
      area: "Interview Experience",
      suggestion:
        "Gain more interview experience by applying to practice roles and conducting mock interviews.",
      priority: "low",
    });
  }

  // Strategy based on trend
  if (context.recentTrend === "improving") {
    optimalStrategies.push({
      strategy: "Continue current approach",
      reasoning:
        "Your recent trend shows improvement. Maintain your current preparation strategies and application methods.",
    });
  }

  // Default strategies if none added
  if (optimalStrategies.length === 0) {
    optimalStrategies.push({
      strategy: "Focus on quality over quantity",
      reasoning:
        "Tailor each application carefully to increase interview conversion rates rather than mass applying.",
    });
  }

  // Default improvements if none added
  if (improvements.length === 0) {
    improvements.push({
      area: "Interview Preparation",
      suggestion:
        "Practice common interview questions and research companies thoroughly before interviews.",
      priority: "medium",
    });
  }

  // Default strengths if none added
  if (strengths.length === 0) {
    strengths.push({
      area: "Active Job Search",
      evidence: `You're actively tracking ${context.totalJobs} opportunities and ${context.totalInterviews} interviews.`,
    });
  }

  return {
    strengths,
    improvements,
    optimalStrategies,
  };
};

/**
 * Get interview analytics overview
 * GET /api/ai/interview-analytics/overview
 */
export const getInterviewAnalyticsOverview = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    // Fetch all jobs for the user with application history
    const jobs = await prisma.jobOpportunity.findMany({
      where: { userId },
      include: {
        applicationHistory: {
          orderBy: { timestamp: "asc" },
        },
      },
    });

    // Initialize counters
    const funnel = {
      interested: 0,
      applied: 0,
      phoneScreen: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
    };

    let totalTimeToOffer = 0;
    let offerCount = 0;
    let activeInterviews = 0;
    const totalInterviews = jobs.filter((job) =>
      job.applicationHistory.some((h) => h.status === "interview")
    ).length;

    // Process each job
    jobs.forEach((job) => {
      const currentStatus = job.currentStatus;

      // Count stages reached
      if (currentStatus === "interested") {
        funnel.interested++;
      }
      if (currentStatus === "applied") {
        funnel.applied++;
      }
      if (currentStatus === "phone_screen") {
        funnel.phoneScreen++;
      }
      if (currentStatus === "interview") {
        funnel.interview++;
      }
      if (currentStatus === "offer") {
        funnel.offer++;

        // Calculate time to offer
        const interestedEntry = job.applicationHistory.find(
          (h) => h.status === "interested"
        );
        const offerEntry = job.applicationHistory.find(
          (h) => h.status === "offer"
        );
        if (interestedEntry?.timestamp && offerEntry?.timestamp) {
          const daysDiff = Math.floor(
            (new Date(offerEntry.timestamp).getTime() -
              new Date(interestedEntry.timestamp).getTime()) /
              (1000 * 60 * 60 * 24)
          );
          totalTimeToOffer += daysDiff;
          offerCount++;
        }
      }
      if (currentStatus === "rejected") {
        funnel.rejected++;
      }

      // Count active interviews
      if (currentStatus === "interview" || currentStatus === "phone_screen") {
        activeInterviews++;
      }
    });

    const averageTimeToOffer =
      offerCount > 0 ? Math.round(totalTimeToOffer / offerCount) : 0;

    res.status(200).json({
      success: true,
      data: {
        totalJobs: jobs.length,
        conversionFunnel: funnel,
        averageTimeToOffer,
        activeInterviews,
        totalInterviews,
      },
    });
  } catch (error) {
    console.error("[Interview Analytics Overview Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get interview analytics overview"
    );
  }
};

/**
 * Get interview analytics trends
 * GET /api/ai/interview-analytics/trends?timeframe=6m
 */
export const getInterviewAnalyticsTrends = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    const timeframe = (req.query.timeframe as string) || "6m";

    // Calculate date range
    const now = new Date();
    let startDate = new Date();
    switch (timeframe) {
      case "3m":
        startDate.setMonth(now.getMonth() - 3);
        break;
      case "6m":
        startDate.setMonth(now.getMonth() - 6);
        break;
      case "1y":
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      case "all":
        startDate = new Date("2000-01-01");
        break;
    }

    // Fetch jobs within timeframe
    const jobs = await prisma.jobOpportunity.findMany({
      where: {
        userId,
        createdAt: {
          gte: startDate,
        },
      },
      include: {
        applicationHistory: {
          orderBy: { timestamp: "asc" },
        },
      },
    });

    // Group by month
    const monthlyData = new Map<
      string,
      {
        applied: number;
        interviews: number;
        offers: number;
      }
    >();

    jobs.forEach((job) => {
      const month = new Date(job.createdAt as Date).toISOString().slice(0, 7); // YYYY-MM

      if (!monthlyData.has(month)) {
        monthlyData.set(month, { applied: 0, interviews: 0, offers: 0 });
      }

      const data = monthlyData.get(month)!;

      // Count applied
      if (
        job.applicationHistory.some((h) =>
          ["applied", "phone_screen", "interview", "offer"].includes(h.status)
        )
      ) {
        data.applied++;
      }

      // Count interviews
      if (
        job.applicationHistory.some((h) =>
          ["interview", "offer"].includes(h.status)
        )
      ) {
        data.interviews++;
      }

      // Count offers
      if (job.currentStatus === "offer") {
        data.offers++;
      }
    });

    // Convert to array and calculate success rates
    const timeSeriesData = Array.from(monthlyData.entries())
      .map(([period, data]) => ({
        period,
        applied: data.applied,
        interviews: data.interviews,
        offers: data.offers,
        successRate:
          data.interviews > 0
            ? Math.round((data.offers / data.interviews) * 100)
            : 0,
      }))
      .sort((a, b) => a.period.localeCompare(b.period));

    // Industry performance
    const industryMap = new Map<
      string,
      {
        interviews: number;
        offers: number;
      }
    >();

    jobs.forEach((job) => {
      const industry = job.industry || "Other";

      if (!industryMap.has(industry)) {
        industryMap.set(industry, { interviews: 0, offers: 0 });
      }

      const data = industryMap.get(industry)!;

      // Count interviews: check both applicationHistory and currentStatus
      const hasInterviewInHistory = job.applicationHistory.some((h) =>
        ["interview", "offer"].includes(h.status)
      );
      const hasInterviewStatus = ["interview", "offer"].includes(
        job.currentStatus || ""
      );

      if (hasInterviewInHistory || hasInterviewStatus) {
        data.interviews++;
      }

      // Count offers: check both applicationHistory and currentStatus
      const hasOfferInHistory = job.applicationHistory.some(
        (h) => h.status === "offer"
      );
      const hasOfferStatus = job.currentStatus === "offer";

      if (hasOfferInHistory || hasOfferStatus) {
        data.offers++;
      }
    });

    const industryPerformance = Array.from(industryMap.entries())
      .map(([industry, data]) => ({
        industry,
        interviews: data.interviews,
        offers: data.offers,
        successRate:
          data.interviews > 0
            ? Math.round((data.offers / data.interviews) * 100)
            : 0,
      }))
      .filter((item) => item.interviews > 0)
      .sort((a, b) => b.successRate - a.successRate);

    // Calculate improvement trend
    let improvementTrend: "improving" | "stable" | "declining" = "stable";
    if (timeSeriesData.length >= 2) {
      const recentRates = timeSeriesData.slice(-3).map((d) => d.successRate);
      const earlierRates = timeSeriesData.slice(0, 3).map((d) => d.successRate);

      const recentAvg =
        recentRates.reduce((a, b) => a + b, 0) / recentRates.length;
      const earlierAvg =
        earlierRates.reduce((a, b) => a + b, 0) / earlierRates.length;

      if (recentAvg > earlierAvg + 10) {
        improvementTrend = "improving";
      } else if (recentAvg < earlierAvg - 10) {
        improvementTrend = "declining";
      }
    }

    res.status(200).json({
      success: true,
      data: {
        timeSeriesData,
        industryPerformance,
        improvementTrend,
      },
    });
  } catch (error) {
    console.error("[Interview Analytics Trends Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get interview analytics trends"
    );
  }
};

/**
 * Get interview format analysis
 * GET /api/ai/interview-analytics/format-analysis
 */
export const getInterviewFormatAnalysis = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    // Fetch jobs with interview insights
    const jobs = await prisma.jobOpportunity.findMany({
      where: { userId },
      include: {
        applicationHistory: {
          orderBy: { timestamp: "asc" },
        },
      },
    });

    // Get interview insights for jobs that have them
    const jobIds = jobs.map((j) => j.id);
    const insights = await prisma.interviews.findMany({
      where: {
        job_id: { in: jobIds },
      },
      orderBy: {
        scheduled_date: "desc", // Get most recent interview first
      },
    });

    console.log("insights:", insights);

    // Map insights to jobs - group by job_id to handle multiple interviews per job
    const insightsByJob = new Map<string, typeof insights>();
    insights.forEach((insight) => {
      if (!insightsByJob.has(insight.job_id)) {
        insightsByJob.set(insight.job_id, []);
      }
      insightsByJob.get(insight.job_id)!.push(insight);
    });

    // Analyze by format
    const formatMap = new Map<
      string,
      {
        total: number;
        successful: number;
        totalDaysToDecision: number;
        decisionCount: number;
      }
    >();

    jobs.forEach((job) => {
      const jobInterviews = insightsByJob.get(job.id) || [];

      // Determine format from interviews - use most recent interview's type
      // Normalize format names: 'in-person' -> 'onsite', 'video' -> 'video', 'phone' -> 'phone'
      let format = "unknown";
      if (jobInterviews.length > 0) {
        const mostRecentInterview = jobInterviews[0]; // Already sorted by scheduled_date desc
        const rawFormat = mostRecentInterview.interview_type;
        // Normalize format names
        if (rawFormat === "in-person" || rawFormat === "onsite") {
          format = "onsite";
        } else if (rawFormat === "video" || rawFormat === "virtual") {
          format = "video";
        } else if (rawFormat === "phone" || rawFormat === "telephone") {
          format = "phone";
        } else if (rawFormat) {
          format = rawFormat.toLowerCase();
        }
      }
      console.log(
        `Job ${job.id} format:`,
        format,
        `(from ${jobInterviews.length} interview(s))`
      );

      // Only count jobs that reached interview stage
      const hasInterview = job.applicationHistory.some((h) =>
        ["interview", "offer", "rejected"].includes(h.status)
      );

      if (!hasInterview) return;

      if (!formatMap.has(format)) {
        formatMap.set(format, {
          total: 0,
          successful: 0,
          totalDaysToDecision: 0,
          decisionCount: 0,
        });
      }

      const data = formatMap.get(format)!;
      data.total++;

      if (job.currentStatus === "offer") {
        data.successful++;
      }

      // Calculate time to decision (from interview to final status)
      const interviewEntry = job.applicationHistory.find(
        (h) => h.status === "interview"
      );
      const finalEntry =
        job.applicationHistory[job.applicationHistory.length - 1];

      if (
        interviewEntry?.timestamp &&
        finalEntry?.timestamp &&
        ["offer", "rejected"].includes(finalEntry.status)
      ) {
        const daysDiff = Math.floor(
          (new Date(finalEntry.timestamp).getTime() -
            new Date(interviewEntry.timestamp).getTime()) /
            (1000 * 60 * 60 * 24)
        );
        data.totalDaysToDecision += daysDiff;
        data.decisionCount++;
      }
    });

    const formatBreakdown = Array.from(formatMap.entries())
      .map(([format, data]) => ({
        format: format as
          | "phone"
          | "in-person"
          | "onsite"
          | "hybrid"
          | "unknown",
        total: data.total,
        successful: data.successful,
        successRate:
          data.total > 0
            ? Math.round((data.successful / data.total) * 100 * 10) / 10
            : 0,
        avgTimeToDecision:
          data.decisionCount > 0
            ? Math.round(data.totalDaysToDecision / data.decisionCount)
            : 0,
      }))
      .filter((item) => item.format !== "unknown" && item.total > 0);

    // Analyze by company type (derived from industry or estimated from company name)
    const companyTypeMap = new Map<
      string,
      {
        interviews: number;
        offers: number;
      }
    >();

    jobs.forEach((job) => {
      const hasInterview = job.applicationHistory.some((h) =>
        ["interview", "offer"].includes(h.status)
      );

      if (!hasInterview) return;

      const companyType = job.industry?.toLowerCase() || "";

      if (!companyTypeMap.has(companyType)) {
        companyTypeMap.set(companyType, { interviews: 0, offers: 0 });
      }

      const data = companyTypeMap.get(companyType)!;
      data.interviews++;

      if (job.currentStatus === "offer") {
        data.offers++;
      }
    });

    const companyTypeAnalysis = Array.from(companyTypeMap.entries())
      .map(([companyType, data]) => ({
        companyType,
        interviews: data.interviews,
        offers: data.offers,
        successRate:
          data.interviews > 0
            ? Math.round((data.offers / data.interviews) * 100 * 10) / 10
            : 0,
      }))
      .sort((a, b) => b.successRate - a.successRate);

    res.status(200).json({
      success: true,
      data: {
        formatBreakdown,
        companyTypeAnalysis,
      },
    });
  } catch (error) {
    console.error("[Interview Format Analysis Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get interview format analysis"
    );
  }
};

export const generateFollowUpEmail = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const {
      jobId,
      type,
      interviewDate,
      interviewerName,
      interviewerTitle,
      conversationReferences,
      specificTopics,
      nextSteps,
    } = req.body;

    // Validation
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    if (
      !type ||
      !["thank_you", "status_inquiry", "feedback_request"].includes(type)
    ) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Valid email type is required",
        [
          {
            field: "type",
            message:
              "Type must be thank_you, status_inquiry, or feedback_request",
          },
        ]
      );
      return;
    }

    if (!conversationReferences || conversationReferences.trim().length < 10) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Conversation references are required and must be at least 10 characters",
        [
          {
            field: "conversationReferences",
            message: "Please provide meaningful conversation references",
          },
        ]
      );
      return;
    }

    // Verify job belongs to user
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
      select: { userId: true },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    if (job.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        "FORBIDDEN",
        "Not authorized to access this job"
      );
      return;
    }

    // Build input for AI service
    const followUpInput: FollowUpEmailInput = {
      jobId,
      type,
      interviewDate,
      interviewerName,
      interviewerTitle,
      conversationReferences: conversationReferences.trim(),
      specificTopics: specificTopics?.trim(),
      nextSteps: nextSteps?.trim(),
    };

    // Call AI service
    const result = await aiService.generateFollowUpEmail(followUpInput);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate Follow-Up Email Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate follow-up email"
    );
  }
};

/**
 * Generate relationship check-in message
 * POST /api/ai/relationship/check-in
 */
export const generateRelationshipCheckIn = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const {
      contactName,
      contactCompany,
      contactJobTitle,
      relationshipStrength,
      lastContactDate,
    } = req.body;

    if (!contactName) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required field: contactName"
      );
      return;
    }

    const daysSinceLastContact = lastContactDate
      ? Math.floor(
          (Date.now() - new Date(lastContactDate).getTime()) /
            (1000 * 60 * 60 * 24)
        )
      : undefined;

    const result = await aiService.generateRelationshipCheckInMessage({
      contactName,
      contactCompany,
      contactJobTitle,
      relationshipStrength,
      lastContactDate,
      daysSinceLastContact,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate Relationship Check-In Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate check-in message"
    );
  }
};

/**
 * Get job search performance dashboard analytics
 * GET /api/ai/job-search-performance
 */
export const getJobSearchPerformance = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    const timeframe = (req.query.timeframe as string) || "all";

    // Calculate date range
    const now = new Date();
    let startDate = new Date();
    switch (timeframe) {
      case "30":
        startDate.setDate(now.getDate() - 30);
        break;
      case "60":
        startDate.setDate(now.getDate() - 60);
        break;
      case "90":
        startDate.setDate(now.getDate() - 90);
        break;
      case "all":
        startDate = new Date("2000-01-01");
        break;
    }

    // Fetch jobs within timeframe
    const jobs = await prisma.jobOpportunity.findMany({
      where: {
        userId,
        createdAt: {
          gte: startDate,
        },
      },
      include: {
        applicationHistory: {
          orderBy: { timestamp: "asc" },
        },
      },
    });

    // Calculate comprehensive metrics
    const metrics = {
      totalJobs: jobs.length,
      totalApplied: 0,
      totalInterviews: 0,
      totalOffers: 0,
      totalRejected: 0,
      responseRate: 0,
      interviewRate: 0,
      offerRate: 0,
      rejectionRate: 0,
      avgTimeToResponse: 0,
      avgTimeToInterview: 0,
      avgTimeToOffer: 0,
      avgTimeToRejection: 0,
    };

    const timeToResponse: number[] = [];
    const timeToInterview: number[] = [];
    const timeToOffer: number[] = [];
    const timeToRejection: number[] = [];

    // Process each job
    jobs.forEach((job) => {
      const appliedEntry = job.applicationHistory.find(
        (h) => h.status === "applied"
      );
      const interviewEntry = job.applicationHistory.find(
        (h) => h.status === "interview"
      );
      const offerEntry = job.applicationHistory.find(
        (h) => h.status === "offer"
      );
      const rejectedEntry = job.applicationHistory.find(
        (h) => h.status === "rejected"
      );
      const phoneScreenEntry = job.applicationHistory.find(
        (h) => h.status === "phone_screen"
      );

      if (appliedEntry) {
        metrics.totalApplied++;

        // Calculate time to response (any stage after applied)
        const responseEntry =
          phoneScreenEntry || interviewEntry || offerEntry || rejectedEntry;
        if (
          appliedEntry.timestamp &&
          responseEntry &&
          responseEntry.timestamp
        ) {
          const days = Math.floor(
            (new Date(responseEntry.timestamp).getTime() -
              new Date(appliedEntry.timestamp).getTime()) /
              (1000 * 60 * 60 * 24)
          );
          timeToResponse.push(days);
        }
      }

      if (interviewEntry || phoneScreenEntry) {
        metrics.totalInterviews++;

        if (appliedEntry) {
          const interviewDate =
            interviewEntry?.timestamp || phoneScreenEntry?.timestamp;
          if (interviewDate && appliedEntry && appliedEntry.timestamp) {
            const days = Math.floor(
              (new Date(interviewDate).getTime() -
                new Date(appliedEntry.timestamp).getTime()) /
                (1000 * 60 * 60 * 24)
            );
            timeToInterview.push(days);
          }
        }
      }

      if (offerEntry) {
        metrics.totalOffers++;

        if (
          appliedEntry &&
          appliedEntry.timestamp &&
          offerEntry &&
          offerEntry.timestamp
        ) {
          const days = Math.floor(
            (new Date(offerEntry.timestamp).getTime() -
              new Date(appliedEntry.timestamp).getTime()) /
              (1000 * 60 * 60 * 24)
          );
          timeToOffer.push(days);
        }
      }

      if (rejectedEntry) {
        metrics.totalRejected++;

        if (
          appliedEntry &&
          appliedEntry.timestamp &&
          rejectedEntry &&
          rejectedEntry.timestamp
        ) {
          const days = Math.floor(
            (new Date(rejectedEntry.timestamp).getTime() -
              new Date(appliedEntry.timestamp).getTime()) /
              (1000 * 60 * 60 * 24)
          );
          timeToRejection.push(days);
        }
      }
    });

    // Calculate rates
    if (metrics.totalApplied > 0) {
      metrics.responseRate = Math.round(
        ((metrics.totalInterviews +
          metrics.totalOffers +
          metrics.totalRejected) /
          metrics.totalApplied) *
          100
      );
      metrics.interviewRate = Math.round(
        (metrics.totalInterviews / metrics.totalApplied) * 100
      );
      metrics.offerRate = Math.round(
        (metrics.totalOffers / metrics.totalApplied) * 100
      );
      metrics.rejectionRate = Math.round(
        (metrics.totalRejected / metrics.totalApplied) * 100
      );
    }

    // Calculate average times
    if (timeToResponse.length > 0) {
      metrics.avgTimeToResponse = Math.round(
        timeToResponse.reduce((a, b) => a + b, 0) / timeToResponse.length
      );
    }
    if (timeToInterview.length > 0) {
      metrics.avgTimeToInterview = Math.round(
        timeToInterview.reduce((a, b) => a + b, 0) / timeToInterview.length
      );
    }
    if (timeToOffer.length > 0) {
      metrics.avgTimeToOffer = Math.round(
        timeToOffer.reduce((a, b) => a + b, 0) / timeToOffer.length
      );
    }
    if (timeToRejection.length > 0) {
      metrics.avgTimeToRejection = Math.round(
        timeToRejection.reduce((a, b) => a + b, 0) / timeToRejection.length
      );
    }

    // Calculate trend data (monthly breakdown)
    const monthlyTrends: Record<
      string,
      {
        applied: number;
        interviews: number;
        offers: number;
        rejected: number;
      }
    > = {};

    jobs.forEach((job) => {
      const appliedEntry = job.applicationHistory.find(
        (h) => h.status === "applied"
      );
      if (appliedEntry && appliedEntry.timestamp) {
        const month = new Date(appliedEntry.timestamp)
          .toISOString()
          .slice(0, 7); // YYYY-MM
        if (!monthlyTrends[month]) {
          monthlyTrends[month] = {
            applied: 0,
            interviews: 0,
            offers: 0,
            rejected: 0,
          };
        }
        monthlyTrends[month].applied++;

        const interviewEntry = job.applicationHistory.find(
          (h) => h.status === "interview" || h.status === "phone_screen"
        );
        if (interviewEntry) monthlyTrends[month].interviews++;

        const offerEntry = job.applicationHistory.find(
          (h) => h.status === "offer"
        );
        if (offerEntry) monthlyTrends[month].offers++;

        const rejectedEntry = job.applicationHistory.find(
          (h) => h.status === "rejected"
        );
        if (rejectedEntry) monthlyTrends[month].rejected++;
      }
    });

    const trendData = Object.entries(monthlyTrends)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, data]) => ({
        period,
        ...data,
        successRate:
          data.applied > 0 ? Math.round((data.offers / data.applied) * 100) : 0,
      }));

    res.status(200).json({
      success: true,
      data: {
        metrics,
        trendData,
      },
    });
  } catch (error) {
    console.error("[Job Search Performance Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get job search performance analytics"
    );
  }
};

/**
 * Generate congratulations message
 * POST /api/ai/relationship/congratulations
 */
export const generateCongratulationsMessage = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const {
      contactName,
      contactCompany,
      contactJobTitle,
      achievement,
      personalConnection,
    } = req.body;

    if (!contactName || !achievement) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required fields: contactName, achievement"
      );
      return;
    }

    const result = await aiService.generateCongratulationsMessage({
      contactName,
      contactCompany,
      contactJobTitle,
      achievement,
      personalConnection,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate Congratulations Message Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate congratulations message"
    );
  }
};

/**
 * Get application success rate analysis with funnel visualization
 * GET /api/ai/application-success-rate
 */
export const getApplicationSuccessRate = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    // Fetch all jobs with application history and materials
    const jobs = await prisma.jobOpportunity.findMany({
      where: { userId },
      include: {
        applicationHistory: {
          orderBy: { timestamp: "asc" },
        },
        applicationMaterials: true,
        companyRef: {
          select: {
            size: true,
            name: true,
          },
        },
      },
    });

    // Also fetch all companies to look up by name if companyId isn't set
    const allCompanies = await prisma.company.findMany({
      select: {
        id: true,
        name: true,
        size: true,
      },
    });
    const companyMap = new Map(
      allCompanies.map((c) => [c.name.toLowerCase(), c])
    );

    // Build conversion funnel - count by CURRENT STATUS (shows current state)
    // This reflects how many jobs are currently in each stage, not historical maximums
    const funnel = {
      interested: 0,
      applied: 0,
      phoneScreen: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
      accepted: 0,
    };

    // Track which jobs actually reached each stage (using history) - for drop-off analysis only
    // This helps distinguish between "skipped" and "dropped" stages
    const jobsReachedStage = {
      interested: new Set<string>(),
      applied: new Set<string>(),
      phoneScreen: new Set<string>(),
      interview: new Set<string>(),
      offer: new Set<string>(),
      rejected: new Set<string>(),
    };

    // Breakdowns by category
    const byIndustry: Record<
      string,
      { applied: number; offers: number; interviews: number }
    > = {};
    const byCompanySize: Record<
      string,
      { applied: number; offers: number; interviews: number }
    > = {};
    const byRoleType: Record<
      string,
      { applied: number; offers: number; interviews: number }
    > = {};
    const bySource: Record<
      string,
      { applied: number; offers: number; interviews: number }
    > = {};
    const byMethod: Record<
      string,
      { applied: number; offers: number; interviews: number }
    > = {};

    // Timing patterns
    const timingPatterns = {
      byDayOfWeek: Array(7)
        .fill(0)
        .map(() => ({ applied: 0, offers: 0 })),
      byHour: Array(24)
        .fill(0)
        .map(() => ({ applied: 0, offers: 0 })),
      daysAfterPosting: [] as Array<{
        days: number;
        applied: number;
        offers: number;
      }>,
    };

    // Materials correlation
    const materialsCorrelation = {
      withCustomization: { applied: 0, offers: 0, responses: 0 },
      withoutCustomization: { applied: 0, offers: 0, responses: 0 },
    };

    // Process each job
    jobs.forEach((job) => {
      const currentStatus = job.currentStatus;
      const industry = job.industry || "Unknown";
      // Access snake_case fields directly (Prisma exposes them as defined in schema)
      // Try companyRef first (from Company relation), then look up by company name, then direct field, then 'Unknown'
      let companySize =
        (job as any).companyRef?.size ||
        (job as any).company_size ||
        (job as any).companySize;

      // If companySize is still not found, try looking up by company name
      if (!companySize && job.company) {
        const companyByName = companyMap.get(job.company.toLowerCase());
        companySize = companyByName?.size || null;
      }

      companySize = companySize || "Unknown";

      const roleType =
        (job as any).role_category || (job as any).roleCategory || "Unknown";
      // application_source and application_method should be sent from frontend as snake_case
      // If they're empty strings or null, show 'Unknown'
      const source =
        ((job as any).application_source &&
          (job as any).application_source.trim()) ||
        ((job as any).applicationSource &&
          (job as any).applicationSource.trim()) ||
        "Unknown";
      const method =
        ((job as any).application_method &&
          (job as any).application_method.trim()) ||
        ((job as any).applicationMethod &&
          (job as any).applicationMethod.trim()) ||
        "Unknown";

      // Funnel counts: Use currentStatus to show current state (how many jobs are currently in each stage)
      // This gives accurate current counts, not historical maximums
      if (currentStatus === "interested") {
        funnel.interested++;
      }
      if (
        [
          "applied",
          "phone_screen",
          "interview",
          "offer",
          "rejected",
          "accepted",
        ].includes(currentStatus || "")
      ) {
        funnel.applied++;
      }
      if (currentStatus === "phone_screen") {
        funnel.phoneScreen++;
      }
      if (currentStatus === "interview") {
        funnel.interview++;
      }
      if (currentStatus === "offer") {
        funnel.offer++;
      }
      if (currentStatus === "rejected") {
        funnel.rejected++;
      }

      // Track which stages were actually reached (using history) - for drop-off analysis only
      // This helps distinguish between "skipped" and "dropped" stages
      job.applicationHistory.forEach((entry) => {
        if (entry.status === "interested")
          jobsReachedStage.interested.add(job.id);
        if (entry.status === "applied") jobsReachedStage.applied.add(job.id);
        if (entry.status === "phone_screen")
          jobsReachedStage.phoneScreen.add(job.id);
        if (entry.status === "interview")
          jobsReachedStage.interview.add(job.id);
        if (entry.status === "offer") jobsReachedStage.offer.add(job.id);
        if (entry.status === "rejected") jobsReachedStage.rejected.add(job.id);
      });

      // Mark stages as reached based on currentStatus ONLY if currentStatus explicitly matches that stage
      // DO NOT infer backwards (e.g., don't assume 'interview' means they reached 'phone_screen')
      // This is critical for distinguishing "skipped" vs "dropped" stages
      if (currentStatus === "applied") {
        jobsReachedStage.applied.add(job.id);
      }
      if (currentStatus === "phone_screen") {
        jobsReachedStage.phoneScreen.add(job.id);
      }
      if (currentStatus === "interview") {
        jobsReachedStage.interview.add(job.id);
      }
      if (currentStatus === "offer") {
        jobsReachedStage.offer.add(job.id);
      }
      if (currentStatus === "rejected") {
        jobsReachedStage.rejected.add(job.id);
      }

      // Also mark 'applied' as reached if currentStatus indicates they applied (even if not explicitly 'applied')
      // This handles cases where jobs skip directly to later stages
      if (
        [
          "applied",
          "phone_screen",
          "interview",
          "offer",
          "rejected",
          "accepted",
        ].includes(currentStatus || "")
      ) {
        jobsReachedStage.applied.add(job.id);
      }

      // Track breakdowns for applied jobs
      if (
        currentStatus === "applied" ||
        ["phone_screen", "interview", "offer"].includes(currentStatus || "")
      ) {
        // By industry
        if (!byIndustry[industry]) {
          byIndustry[industry] = { applied: 0, offers: 0, interviews: 0 };
        }
        byIndustry[industry].applied++;
        if (currentStatus === "interview") byIndustry[industry].interviews++;
        if (currentStatus === "offer") byIndustry[industry].offers++;

        // By company size
        if (!byCompanySize[companySize]) {
          byCompanySize[companySize] = { applied: 0, offers: 0, interviews: 0 };
        }
        byCompanySize[companySize].applied++;
        if (currentStatus === "interview")
          byCompanySize[companySize].interviews++;
        if (currentStatus === "offer") byCompanySize[companySize].offers++;

        // By role type
        if (!byRoleType[roleType]) {
          byRoleType[roleType] = { applied: 0, offers: 0, interviews: 0 };
        }
        byRoleType[roleType].applied++;
        if (currentStatus === "interview") byRoleType[roleType].interviews++;
        if (currentStatus === "offer") byRoleType[roleType].offers++;

        // By source
        if (!bySource[source]) {
          bySource[source] = { applied: 0, offers: 0, interviews: 0 };
        }
        bySource[source].applied++;
        if (currentStatus === "interview") bySource[source].interviews++;
        if (currentStatus === "offer") bySource[source].offers++;

        // By method
        if (!byMethod[method]) {
          byMethod[method] = { applied: 0, offers: 0, interviews: 0 };
        }
        byMethod[method].applied++;
        if (currentStatus === "interview") byMethod[method].interviews++;
        if (currentStatus === "offer") byMethod[method].offers++;
      }

      // Timing patterns
      const appliedHistory = job.applicationHistory.find(
        (h) => h.status === "applied"
      );
      if (appliedHistory && appliedHistory.timestamp) {
        const appliedDate = new Date(appliedHistory.timestamp);
        const dayOfWeek = appliedDate.getDay();
        const hour = appliedDate.getHours();

        timingPatterns.byDayOfWeek[dayOfWeek].applied++;
        if (currentStatus === "offer")
          timingPatterns.byDayOfWeek[dayOfWeek].offers++;

        timingPatterns.byHour[hour].applied++;
        if (currentStatus === "offer") timingPatterns.byHour[hour].offers++;

        // Days after posting
        if (
          job.posting_date &&
          appliedHistory.submission_day_of_week !== null
        ) {
          const postingDate = new Date(job.posting_date);
          const daysDiff = Math.floor(
            (appliedDate.getTime() - postingDate.getTime()) /
              (1000 * 60 * 60 * 24)
          );
          const existing = timingPatterns.daysAfterPosting.find(
            (d) => d.days === daysDiff
          );
          if (existing) {
            existing.applied++;
            if (currentStatus === "offer") existing.offers++;
          } else {
            timingPatterns.daysAfterPosting.push({
              days: daysDiff,
              applied: 1,
              offers: currentStatus === "offer" ? 1 : 0,
            });
          }
        }
      }

      // Materials correlation
      const hasMaterials = job.applicationMaterials.length > 0;
      const hasCustomization = job.applicationMaterials.some(
        (m) =>
          m.resumeCustomizationLevel === "full" ||
          m.coverLetterCustomizationLevel === "full"
      );

      if (
        currentStatus === "applied" ||
        ["phone_screen", "interview", "offer"].includes(currentStatus || "")
      ) {
        if (hasCustomization) {
          materialsCorrelation.withCustomization.applied++;
          if (job.applicationMaterials.some((m) => m.gotResponse)) {
            materialsCorrelation.withCustomization.responses++;
          }
          if (currentStatus === "offer")
            materialsCorrelation.withCustomization.offers++;
        } else {
          materialsCorrelation.withoutCustomization.applied++;
          if (job.applicationMaterials.some((m) => m.gotResponse)) {
            materialsCorrelation.withoutCustomization.responses++;
          }
          if (currentStatus === "offer")
            materialsCorrelation.withoutCustomization.offers++;
        }
      }
    });

    // Calculate conversion rates using history-based counts (jobsReachedStage)
    // This ensures we calculate rates based on actual progression, not current state
    const conversionRates = {
      interestedToApplied:
        jobsReachedStage.interested.size > 0
          ? Math.round(
              (jobsReachedStage.applied.size /
                jobsReachedStage.interested.size) *
                100
            )
          : jobsReachedStage.applied.size > 0
          ? 100 // If jobs reached applied but never explicitly "interested", assume 100% (they were interested)
          : 0,
      appliedToPhoneScreen:
        jobsReachedStage.applied.size > 0 &&
        jobsReachedStage.phoneScreen.size > 0
          ? Math.round(
              (jobsReachedStage.phoneScreen.size /
                jobsReachedStage.applied.size) *
                100
            )
          : 0, // 0% if no jobs reached phone screen (stage was skipped)
      phoneScreenToInterview:
        jobsReachedStage.phoneScreen.size > 0
          ? (() => {
              // Only count interviews that actually came from phone screens (intersection)
              const interviewsFromPhoneScreens = Array.from(
                jobsReachedStage.phoneScreen
              ).filter((jobId) => jobsReachedStage.interview.has(jobId)).length;
              return Math.round(
                (interviewsFromPhoneScreens /
                  jobsReachedStage.phoneScreen.size) *
                  100
              );
            })()
          : jobsReachedStage.applied.size > 0 &&
            jobsReachedStage.phoneScreen.size === 0 &&
            jobsReachedStage.interview.size > 0
          ? 100 // If Phone Screen was skipped, all interviews that reached interview stage converted (100%)
          : 0,
      interviewToOffer:
        jobsReachedStage.interview.size > 0
          ? Math.round(
              (jobsReachedStage.offer.size / jobsReachedStage.interview.size) *
                100
            )
          : 0,
      overallSuccess:
        jobsReachedStage.applied.size > 0
          ? Math.round(
              (jobsReachedStage.offer.size / jobsReachedStage.applied.size) *
                100
            )
          : 0,
    };

    // Calculate success rates for breakdowns
    const calculateSuccessRate = (data: {
      applied: number;
      offers: number;
    }) => {
      return data.applied > 0
        ? Math.round((data.offers / data.applied) * 100)
        : 0;
    };

    const industryBreakdown = Object.entries(byIndustry).map(
      ([industry, data]) => ({
        industry,
        applied: data.applied,
        interviews: data.interviews,
        offers: data.offers,
        successRate: calculateSuccessRate(data),
        interviewRate:
          data.applied > 0
            ? Math.round((data.interviews / data.applied) * 100)
            : 0,
      })
    );

    const companySizeBreakdown = Object.entries(byCompanySize).map(
      ([size, data]) => ({
        size,
        applied: data.applied,
        interviews: data.interviews,
        offers: data.offers,
        successRate: calculateSuccessRate(data),
        interviewRate:
          data.applied > 0
            ? Math.round((data.interviews / data.applied) * 100)
            : 0,
      })
    );

    const roleTypeBreakdown = Object.entries(byRoleType).map(
      ([role, data]) => ({
        role,
        applied: data.applied,
        interviews: data.interviews,
        offers: data.offers,
        successRate: calculateSuccessRate(data),
        interviewRate:
          data.applied > 0
            ? Math.round((data.interviews / data.applied) * 100)
            : 0,
      })
    );

    const sourceBreakdown = Object.entries(bySource).map(([source, data]) => ({
      source,
      applied: data.applied,
      interviews: data.interviews,
      offers: data.offers,
      successRate: calculateSuccessRate(data),
      interviewRate:
        data.applied > 0
          ? Math.round((data.interviews / data.applied) * 100)
          : 0,
    }));

    const methodBreakdown = Object.entries(byMethod).map(([method, data]) => ({
      method,
      applied: data.applied,
      interviews: data.interviews,
      offers: data.offers,
      successRate: calculateSuccessRate(data),
      interviewRate:
        data.applied > 0
          ? Math.round((data.interviews / data.applied) * 100)
          : 0,
    }));

    // Calculate actual drop-off: only count jobs that reached a stage and then moved backward or were rejected
    // A job is "dropped" from previous stage → current stage if:
    // 1. It reached the previous stage (in history)
    // 2. It hasn't reached the current stage (not in history)
    // 3. It's no longer in the previous stage (moved backward or rejected)
    // This excludes jobs that are still in progress in the previous stage

    const stageNames = [
      "interested",
      "applied",
      "phone_screen",
      "interview",
      "offer",
    ];
    const stageDisplayNames = [
      "Interested",
      "Applied",
      "Phone Screen",
      "Interview",
      "Offer",
    ];

    const actualDropOffs = stageNames.map((stageName, index) => {
      if (index === 0) {
        return {
          stage: stageDisplayNames[index],
          count: funnel.interested,
          dropOff: 0,
          dropOffPercent: 0,
        };
      }

      const prevStageName = stageNames[index - 1];
      const prevStageReached =
        index === 1
          ? jobsReachedStage.applied
          : index === 2
          ? jobsReachedStage.phoneScreen
          : index === 3
          ? jobsReachedStage.interview
          : jobsReachedStage.offer;
      const currentStageReached =
        index === 1
          ? jobsReachedStage.applied
          : index === 2
          ? jobsReachedStage.phoneScreen
          : index === 3
          ? jobsReachedStage.interview
          : jobsReachedStage.offer;

      // Count jobs that reached previous stage but are no longer in it AND haven't reached current stage
      let droppedCount = 0;
      jobs.forEach((job) => {
        const reachedPrevStage = prevStageReached.has(job.id);
        const reachedCurrentStage = currentStageReached.has(job.id);
        const currentStatus = job.currentStatus;

        // Map current status to stage index
        const statusToIndex: Record<string, number> = {
          interested: 0,
          applied: 1,
          phone_screen: 2,
          interview: 3,
          offer: 4,
          rejected: -1, // Rejected is a final state
          accepted: 4,
        };

        const currentStatusIndex = currentStatus
          ? statusToIndex[currentStatus] ?? -1
          : -1;

        // Job is "dropped" if:
        // 1. It reached previous stage
        // 2. It hasn't reached current stage
        // 3. It's no longer in previous stage (currentStatus is earlier, rejected, or same as previous but not progressing)
        if (reachedPrevStage && !reachedCurrentStage) {
          // If currentStatus is rejected, it's definitely dropped
          if (currentStatus === "rejected") {
            droppedCount++;
          }
          // If currentStatus is earlier than previous stage, it moved backward (dropped)
          else if (currentStatusIndex < index - 1) {
            droppedCount++;
          }
          // If currentStatus is the previous stage but job reached it and hasn't progressed, check if it's still there
          // Actually, if it's still in previous stage, it's in progress, not dropped
          // Only count as dropped if it moved backward or was rejected
        }
      });

      const prevStageReachedCount = prevStageReached.size;
      const dropOffPercent =
        prevStageReachedCount > 0
          ? Math.round((droppedCount / prevStageReachedCount) * 100)
          : 0;

      // Get current count for display
      const currentCount =
        index === 1
          ? funnel.applied
          : index === 2
          ? funnel.phoneScreen
          : index === 3
          ? funnel.interview
          : funnel.offer;

      return {
        stage: stageDisplayNames[index],
        count: currentCount,
        dropOff: droppedCount,
        dropOffPercent: dropOffPercent,
      };
    });

    // Keep dropOffAnalysis for backward compatibility but use actualDropOffs
    const dropOffAnalysis = actualDropOffs;

    // Calculate customization impact
    const customizationImpact = {
      withCustomization: {
        applied: materialsCorrelation.withCustomization.applied,
        responses: materialsCorrelation.withCustomization.responses,
        offers: materialsCorrelation.withCustomization.offers,
        responseRate:
          materialsCorrelation.withCustomization.applied > 0
            ? Math.round(
                (materialsCorrelation.withCustomization.responses /
                  materialsCorrelation.withCustomization.applied) *
                  100
              )
            : 0,
        successRate:
          materialsCorrelation.withCustomization.applied > 0
            ? Math.round(
                (materialsCorrelation.withCustomization.offers /
                  materialsCorrelation.withCustomization.applied) *
                  100
              )
            : 0,
      },
      withoutCustomization: {
        applied: materialsCorrelation.withoutCustomization.applied,
        responses: materialsCorrelation.withoutCustomization.responses,
        offers: materialsCorrelation.withoutCustomization.offers,
        responseRate:
          materialsCorrelation.withoutCustomization.applied > 0
            ? Math.round(
                (materialsCorrelation.withoutCustomization.responses /
                  materialsCorrelation.withoutCustomization.applied) *
                  100
              )
            : 0,
        successRate:
          materialsCorrelation.withoutCustomization.applied > 0
            ? Math.round(
                (materialsCorrelation.withoutCustomization.offers /
                  materialsCorrelation.withoutCustomization.applied) *
                  100
              )
            : 0,
      },
    };

    // Find optimal timing

    const optimalDay = timingPatterns.byDayOfWeek.reduce<{
      applied: number;
      offers: number;
      day: number;
    }>(
      (best, current, index) => {
        const currentRate =
          current.applied > 0 ? current.offers / current.applied : 0;
        const bestRate = best.applied > 0 ? best.offers / best.applied : 0;
        return currentRate > bestRate ? { ...current, day: index } : best;
      },
      { ...timingPatterns.byDayOfWeek[0], day: 0 }
    );

    const optimalHour = timingPatterns.byHour.reduce<{
      applied: number;
      offers: number;
      hour: number;
    }>(
      (best, current, index) => {
        const currentRate =
          current.applied > 0 ? current.offers / current.applied : 0;
        const bestRate = best.applied > 0 ? best.offers / best.applied : 0;
        return currentRate > bestRate ? { ...current, hour: index } : best;
      },
      { ...timingPatterns.byHour[0], hour: 0 }
    );

    const dayNames = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];

    // Calculate stagesReached for frontend display
    const stagesReached = {
      interested: jobsReachedStage.interested.size,
      applied: jobsReachedStage.applied.size,
      phoneScreen: jobsReachedStage.phoneScreen.size,
      interview: jobsReachedStage.interview.size,
      offer: jobsReachedStage.offer.size,
    };

    res.status(200).json({
      success: true,
      data: {
        funnel,
        stagesReached, // Add history-based counts for conversion rate display
        conversionRates,
        dropOffAnalysis,
        totalApplications: funnel.applied,
        totalOffers: funnel.offer,
        overallSuccessRate: conversionRates.overallSuccess,
        // New breakdowns
        breakdowns: {
          byIndustry: industryBreakdown,
          byCompanySize: companySizeBreakdown,
          byRoleType: roleTypeBreakdown,
          bySource: sourceBreakdown,
          byMethod: methodBreakdown,
        },
        timingPatterns: {
          byDayOfWeek: timingPatterns.byDayOfWeek.map((data, index) => ({
            day: dayNames[index],
            dayIndex: index,
            applied: data.applied,
            offers: data.offers,
            successRate:
              data.applied > 0
                ? Math.round((data.offers / data.applied) * 100)
                : 0,
          })),
          byHour: timingPatterns.byHour.map((data, index) => ({
            hour: index,
            applied: data.applied,
            offers: data.offers,
            successRate:
              data.applied > 0
                ? Math.round((data.offers / data.applied) * 100)
                : 0,
          })),
          daysAfterPosting: timingPatterns.daysAfterPosting.sort(
            (a, b) => a.days - b.days
          ),
          optimalDay: {
            day: dayNames[optimalDay.day],
            successRate:
              optimalDay.applied > 0
                ? Math.round((optimalDay.offers / optimalDay.applied) * 100)
                : 0,
          },
          optimalHour: {
            hour: optimalHour.hour,
            successRate:
              optimalHour.applied > 0
                ? Math.round((optimalHour.offers / optimalHour.applied) * 100)
                : 0,
          },
        },
        customizationImpact,
        materialsCorrelation: {
          withCustomization: materialsCorrelation.withCustomization,
          withoutCustomization: materialsCorrelation.withoutCustomization,
        },
      },
    });
  } catch (error) {
    console.error("[Application Success Rate Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get application success rate analysis"
    );
  }
};

/**
 * Generate industry news sharing message
 * POST /api/ai/relationship/industry-news
 */
export const generateIndustryNewsMessage = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const {
      contactName,
      contactCompany,
      contactJobTitle,
      contactIndustry,
      newsItem,
      perspective,
    } = req.body;

    if (!contactName || !newsItem) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required fields: contactName, newsItem"
      );
      return;
    }

    const result = await aiService.generateIndustryNewsMessage({
      contactName,
      contactCompany,
      contactJobTitle,
      contactIndustry,
      newsItem,
      perspective,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate Industry News Message Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate industry news message"
    );
  }
};

/**
 * Generate thank you message
 * POST /api/ai/relationship/thank-you
 */
export const generateThankYouMessage = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const {
      contactName,
      contactCompany,
      contactJobTitle,
      reason,
      impact,
      offerReciprocity,
    } = req.body;

    if (!contactName || !reason) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required fields: contactName, reason"
      );
      return;
    }

    const result = await aiService.generateThankYouMessage({
      contactName,
      contactCompany,
      contactJobTitle,
      reason,
      impact,
      offerReciprocity,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate Thank You Message Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate thank you message"
    );
  }
};

export const generateRelationshipActivities = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const {
      contactName,
      contactCompany,
      contactJobTitle,
      contactIndustry,
      relationshipType,
      relationshipStrength,
      sharedInterests,
      recentInteractions,
      daysSinceLastContact,
    } = req.body;

    if (!contactName) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required field: contactName"
      );
      return;
    }

    const result = await aiService.generateRelationshipActivities({
      contactName,
      contactCompany,
      contactJobTitle,
      contactIndustry,
      relationshipType,
      relationshipStrength,
      sharedInterests,
      recentInteractions,
      daysSinceLastContact,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("[Generate Relationship Activities Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      error.message || "Failed to generate relationship activities"
    );
  }
};

// ============================================
// INTERVIEW RESPONSE PRACTICE ENDPOINTS (UC-084)
// ============================================

/**
 * Save interview response practice session
 * POST /api/ai/interview-practice/save
 */
export const saveInterviewPractice = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const {
      question,
      questionCategory,
      response,
      jobTitle,
      companyName,
      score,
      strengths,
      improvements,
      starFrameworkUsed,
      detailedFeedback,
      alternativeApproaches,
      timeLimitMinutes,
      timeTakenSeconds,
      completedWithinTime,
    } = req.body;

    if (!question || !questionCategory || !response || score === undefined) {
      sendErrorResponse(
        res,
        400,
        "BAD_REQUEST",
        "Missing required fields: question, questionCategory, response, score"
      );
      return;
    }

    const practice = await prisma.interviewResponsePractice.create({
      data: {
        userId,
        question,
        questionCategory,
        response,
        jobTitle,
        companyName,
        score,
        strengths: strengths || [],
        improvements: improvements || [],
        starFrameworkUsed: starFrameworkUsed || false,
        detailedFeedback,
        alternativeApproaches: alternativeApproaches || [],
        timeLimitMinutes,
        timeTakenSeconds,
        completedWithinTime,
      },
    });

    res.status(201).json({ success: true, data: practice });
  } catch (error) {
    console.error("[Save Interview Practice Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to save interview practice"
    );
  }
};

/**
 * Update an interview response practice (with version history)
 * PUT /api/ai/interview-practice/:id
 */
export const updateInterviewPractice = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id } = req.params;
    const { response, skillsTags, experiencesTags, outcome, isFavorite } = req.body;

    // First verify the practice belongs to the user
    const existingPractice = await prisma.interviewResponsePractice.findFirst({
      where: { id, userId },
    });

    if (!existingPractice) {
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "Interview practice not found"
      );
      return;
    }

    const updateData: any = {
      updatedAt: new Date(),
    };

    // If response is being updated, save to version history and re-analyze with AI
    if (response && response !== existingPractice.response) {
      const currentHistory = (existingPractice.versionHistory as any[]) || [];
      const newHistoryEntry = {
        response: existingPractice.response,
        score: existingPractice.score,
        updatedAt: existingPractice.updatedAt,
      };
      updateData.response = response;
      updateData.versionHistory = [...currentHistory, newHistoryEntry];

      // Re-analyze the updated response with AI to get new score and feedback
      try {
        const analysisResult = await aiService.analyzeInterviewResponse({
          question: existingPractice.question,
          questionCategory: existingPractice.questionCategory,
          response: response,
          jobTitle: existingPractice.jobTitle || undefined,
          companyName: existingPractice.companyName || undefined,
        });

        // Update with new AI analysis
        updateData.score = analysisResult.score;
        updateData.strengths = analysisResult.strengths;
        updateData.improvements = analysisResult.improvements;
        updateData.detailedFeedback = analysisResult.detailedFeedback;
        updateData.starFrameworkUsed = analysisResult.starFrameworkUsed;
      } catch (aiError) {
        console.error("[AI Re-analysis Error]", aiError);
        // Continue with update even if AI analysis fails
      }
    }

    // Update optional fields if provided
    if (skillsTags !== undefined) updateData.skillsTags = skillsTags;
    if (experiencesTags !== undefined) updateData.experiencesTags = experiencesTags;
    if (outcome !== undefined) updateData.outcome = outcome;
    if (isFavorite !== undefined) updateData.isFavorite = isFavorite;

    const updatedPractice = await prisma.interviewResponsePractice.update({
      where: { id },
      data: updateData,
    });

    res.status(200).json({ success: true, data: updatedPractice });
  } catch (error) {
    console.error("[Update Interview Practice Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to update interview practice"
    );
  }
};

/**
 * Delete an interview response practice
 * DELETE /api/ai/interview-practice/:id
 */
export const deleteInterviewPractice = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const existingPractice = await prisma.interviewResponsePractice.findFirst({
      where: { id, userId },
    });

    if (!existingPractice) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Interview practice not found");
      return;
    }

    await prisma.interviewResponsePractice.delete({
      where: { id },
    });

    res.status(200).json({ success: true, message: "Interview practice deleted" });
  } catch (error) {
    console.error("[Delete Interview Practice Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to delete interview practice");
  }
};

/**
 * Get gaps analysis - identify question types user hasn't prepared
 * GET /api/ai/interview-practice/gaps
 */
export const getInterviewPracticeGaps = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;

    // Get counts per category
    const practices = await prisma.interviewResponsePractice.findMany({
      where: { userId, isArchived: false },
      select: { questionCategory: true, score: true },
    });

    const allCategories = ['behavioral', 'technical', 'situational', 'cultural'];
    const categoryCounts: Record<string, { count: number; avgScore: number; scores: number[] }> = {};

    allCategories.forEach(cat => {
      categoryCounts[cat] = { count: 0, avgScore: 0, scores: [] };
    });

    practices.forEach(p => {
      const cat = p.questionCategory;
      if (categoryCounts[cat]) {
        categoryCounts[cat].count++;
        categoryCounts[cat].scores.push(p.score);
      }
    });

    // Calculate averages and identify gaps
    const gaps: { category: string; count: number; avgScore: number; recommendation: string }[] = [];

    allCategories.forEach(cat => {
      const data = categoryCounts[cat];
      data.avgScore = data.scores.length > 0
        ? Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length)
        : 0;

      let recommendation = '';
      if (data.count === 0) {
        recommendation = `You haven't practiced any ${cat} questions yet. Start building your library!`;
      } else if (data.count < 3) {
        recommendation = `You only have ${data.count} ${cat} response(s). Add more variety.`;
      } else if (data.avgScore < 60) {
        recommendation = `Your ${cat} responses average ${data.avgScore}%. Focus on improving these.`;
      }

      gaps.push({
        category: cat,
        count: data.count,
        avgScore: data.avgScore,
        recommendation,
      });
    });

    // Sort by priority (lowest count first, then lowest score)
    gaps.sort((a, b) => {
      if (a.count === 0 && b.count > 0) return -1;
      if (b.count === 0 && a.count > 0) return 1;
      if (a.count < 3 && b.count >= 3) return -1;
      if (b.count < 3 && a.count >= 3) return 1;
      return a.avgScore - b.avgScore;
    });

    res.status(200).json({
      success: true,
      data: {
        gaps,
        totalResponses: practices.length,
        categoryCounts,
      },
    });
  } catch (error) {
    console.error("[Get Interview Practice Gaps Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to get gaps analysis");
  }
};

/**
 * Suggest best responses for a job based on requirements
 * POST /api/ai/interview-practice/suggest
 */
export const suggestBestResponses = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { jobTitle, companyName, requiredSkills } = req.body;

    // Get all user's responses with good scores
    const practices = await prisma.interviewResponsePractice.findMany({
      where: {
        userId,
        isArchived: false,
        score: { gte: 60 },
      },
      orderBy: { score: 'desc' },
    });

    // Group by category and filter by relevance
    const suggestions: Record<string, any[]> = {
      behavioral: [],
      technical: [],
      situational: [],
      cultural: [],
    };

    practices.forEach(p => {
      const cat = p.questionCategory;
      if (suggestions[cat] && suggestions[cat].length < 3) {
        // Prioritize responses from same company or matching skills
        const relevanceScore = calculateRelevance(p, jobTitle, companyName, requiredSkills || []);
        suggestions[cat].push({
          ...p,
          relevanceScore,
        });
      }
    });

    // Sort each category by relevance
    Object.keys(suggestions).forEach(cat => {
      suggestions[cat].sort((a, b) => b.relevanceScore - a.relevanceScore);
    });

    res.status(200).json({
      success: true,
      data: {
        suggestions,
        jobTitle,
        companyName,
      },
    });
  } catch (error) {
    console.error("[Suggest Best Responses Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to suggest responses");
  }
};

// Helper function to calculate relevance score
function calculateRelevance(
  practice: any,
  jobTitle?: string,
  companyName?: string,
  requiredSkills?: string[]
): number {
  let score = practice.score; // Base score

  // Bonus for same company
  if (companyName && practice.companyName?.toLowerCase() === companyName.toLowerCase()) {
    score += 20;
  }

  // Bonus for similar job title
  if (jobTitle && practice.jobTitle?.toLowerCase().includes(jobTitle.toLowerCase().split(' ')[0])) {
    score += 10;
  }

  // Bonus for matching skills
  const practiceSkills = (practice.skillsTags as string[]) || [];
  if (requiredSkills && requiredSkills.length > 0) {
    const matchingSkills = practiceSkills.filter(s =>
      requiredSkills.some(rs => rs.toLowerCase() === s.toLowerCase())
    );
    score += matchingSkills.length * 5;
  }

  // Bonus for successful outcomes
  if (practice.outcome === 'offer') score += 15;
  if (practice.outcome === 'next_round') score += 10;

  // Bonus for favorites
  if (practice.isFavorite) score += 5;

  return score;
}

/**
 * Export interview responses as prep guide
 * POST /api/ai/interview-practice/export
 */
export const exportInterviewResponses = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { ids, responseIds, format = 'json', includeAnalysis = true } = req.body;

    // Support both 'ids' (frontend) and 'responseIds' (legacy) parameter names
    const selectedIds = ids || responseIds;
    const hasSelectedIds = Array.isArray(selectedIds) && selectedIds.length > 0;

    // Build query - if no IDs provided, export all user's responses
    const whereClause: any = { userId };
    if (hasSelectedIds) {
      whereClause.id = { in: selectedIds };
    }

    const practices = await prisma.interviewResponsePractice.findMany({
      where: whereClause,
      orderBy: [
        { questionCategory: 'asc' },
        { score: 'desc' },
      ],
    });

    if (practices.length === 0) {
      sendErrorResponse(res, 404, "NOT_FOUND", "No responses found to export");
      return;
    }

    // Group by category for better organization
    const grouped: Record<string, any[]> = {};
    practices.forEach(p => {
      const cat = p.questionCategory;
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push({
        question: p.question,
        response: p.response,
        score: p.score,
        strengths: p.strengths,
        improvements: p.improvements,
        jobTitle: p.jobTitle,
        companyName: p.companyName,
        outcome: p.outcome,
        skillsTags: p.skillsTags,
      });
    });

    if (format === 'markdown') {
      // Generate markdown format
      let markdown = '# Interview Preparation Guide\n\n';
      markdown += `*Exported on ${new Date().toLocaleDateString()}*\n\n`;
      markdown += `---\n\n`;

      Object.entries(grouped).forEach(([category, responses]) => {
        markdown += `## ${category.charAt(0).toUpperCase() + category.slice(1)} Questions\n\n`;
        responses.forEach((r, i) => {
          markdown += `### ${i + 1}. ${r.question}\n\n`;
          markdown += `**Score:** ${r.score}/100\n\n`;
          if (r.jobTitle || r.companyName) {
            markdown += `*Used for: ${r.jobTitle || ''} ${r.companyName ? 'at ' + r.companyName : ''}*\n\n`;
          }
          markdown += `**Response:**\n${r.response}\n\n`;
          if (r.strengths && (r.strengths as string[]).length > 0) {
            markdown += `**Strengths:**\n`;
            (r.strengths as string[]).forEach(s => markdown += `- ${s}\n`);
            markdown += '\n';
          }
          if (r.improvements && (r.improvements as string[]).length > 0) {
            markdown += `**Areas to Improve:**\n`;
            (r.improvements as string[]).forEach(imp => markdown += `- ${imp}\n`);
            markdown += '\n';
          }
          markdown += `---\n\n`;
        });
      });

      res.status(200).json({
        success: true,
        data: {
          format: 'markdown',
          content: markdown,
          filename: `interview-prep-guide-${new Date().toISOString().split('T')[0]}.md`,
          responseCount: practices.length,
        },
      });
    } else {
      // JSON format (default)
      const jsonContent = JSON.stringify({
        exportedAt: new Date().toISOString(),
        responseCount: practices.length,
        responses: practices.map(p => ({
          id: p.id,
          question: p.question,
          response: p.response,
          questionCategory: p.questionCategory,
          score: p.score,
          strengths: p.strengths,
          improvements: p.improvements,
          jobTitle: p.jobTitle,
          companyName: p.companyName,
          outcome: p.outcome,
          skillsTags: p.skillsTags,
          experiencesTags: p.experiencesTags,
          createdAt: p.createdAt,
        })),
      }, null, 2);

      res.status(200).json({
        success: true,
        data: {
          format: 'json',
          content: jsonContent,
          filename: `interview-responses-${new Date().toISOString().split('T')[0]}.json`,
          responseCount: practices.length,
        },
      });
    }
  } catch (error) {
    console.error("[Export Interview Responses Error]", error);
    sendErrorResponse(res, 500, "INTERNAL_ERROR", "Failed to export responses");
  }
};

/**
 * Get interview response practice history
 * GET /api/ai/interview-practice/history
 */
export const getInterviewPracticeHistory = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { category, limit = 50 } = req.query;

    const where: any = { userId };
    if (category) {
      where.questionCategory = category;
    }

    const practices = await prisma.interviewResponsePractice.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: Number(limit),
    });

    // Calculate improvement trends
    const scores = practices.map((p) => p.score);
    const averageScore =
      scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

    const recentScores = practices.slice(0, 10).map((p) => p.score);
    const recentAverage =
      recentScores.length > 0
        ? recentScores.reduce((a, b) => a + b, 0) / recentScores.length
        : 0;

    const olderScores = practices.slice(10, 20).map((p) => p.score);
    const olderAverage =
      olderScores.length > 0
        ? olderScores.reduce((a, b) => a + b, 0) / olderScores.length
        : 0;

    const improvement = recentAverage - olderAverage;

    res.status(200).json({
      success: true,
      data: {
        practices,
        stats: {
          total: practices.length,
          averageScore: Math.round(averageScore),
          recentAverage: Math.round(recentAverage),
          improvement: Math.round(improvement),
          improvementPercent:
            olderAverage > 0
              ? Math.round((improvement / olderAverage) * 100)
              : 0,
        },
      },
    });
  } catch (error) {
    console.error("[Get Interview Practice History Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get interview practice history"
    );
  }
};

/**
 * Get interview practice improvement trends
 * GET /api/ai/interview-practice/trends
 */
export const getInterviewPracticeTrends = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { category, days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const where: any = {
      userId,
      createdAt: { gte: startDate },
    };
    if (category) {
      where.questionCategory = category;
    }

    const practices = await prisma.interviewResponsePractice.findMany({
      where,
      orderBy: { createdAt: "asc" },
      select: {
        score: true,
        createdAt: true,
        questionCategory: true,
        timeTakenSeconds: true,
        completedWithinTime: true,
      },
    });

    // Group by date for trend analysis
    const trends = practices.reduce((acc: any, practice) => {
      const date = new Date(practice.createdAt!).toISOString().split("T")[0];
      if (!acc[date]) {
        acc[date] = { scores: [], count: 0 };
      }
      acc[date].scores.push(practice.score);
      acc[date].count++;
      return acc;
    }, {});

    const trendData = Object.entries(trends).map(
      ([date, data]: [string, any]) => ({
        date,
        averageScore: Math.round(
          data.scores.reduce((a: number, b: number) => a + b, 0) /
            data.scores.length
        ),
        count: data.count,
      })
    );

    res.status(200).json({
      success: true,
      data: {
        trends: trendData,
        totalPractices: practices.length,
      },
    });
  } catch (error) {
    console.error("[Get Interview Practice Trends Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get interview practice trends"
    );
  }
};

// ============================================
// JOB SEARCH GOALS ENDPOINTS (UC-096)
// ============================================

/**
 * Create or update job search goal
 * POST /api/ai/job-goals
 */
export const createJobSearchGoal = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const {
      goalType,
      goalTitle,
      targetValue,
      unit,
      startDate,
      targetDate,
      status = "active",
    } = req.body;

    if (!goalType || !goalTitle || !targetValue || !startDate || !targetDate) {
      sendErrorResponse(res, 400, "BAD_REQUEST", "Missing required fields");
      return;
    }

    // Parse dates and ensure endDate is set (database requires it to be NOT NULL)
    const startDateObj = new Date(startDate);
    const targetDateObj = new Date(targetDate);

    // Validate dates
    if (isNaN(startDateObj.getTime()) || isNaN(targetDateObj.getTime())) {
      sendErrorResponse(res, 400, "BAD_REQUEST", "Invalid date format");
      return;
    }

    // Database requires end_date to be NOT NULL, so use targetDate (they're typically the same)
    // If for some reason targetDate is invalid, use startDate + 1 year as fallback
    const endDateObj = isNaN(targetDateObj.getTime())
      ? new Date(startDateObj.getTime() + 365 * 24 * 60 * 60 * 1000)
      : targetDateObj;

    const goal = await prisma.jobSearchGoal.create({
      data: {
        userId,
        goalType,
        goalTitle,
        targetValue,
        currentValue: 0,
        unit: unit || null,
        startDate: startDateObj,
        targetDate: targetDateObj,
        endDate: endDateObj, // Always provide a valid date
        status: status || "active",
      },
    });

    res.status(201).json({ success: true, data: goal });
  } catch (error) {
    console.error("[Create Job Goal Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to create job search goal"
    );
  }
};

/**
 * Get job search goals
 * GET /api/ai/job-goals
 */
export const getJobSearchGoals = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { status } = req.query;

    const where: any = { userId };
    if (status) {
      where.status = status;
    }

    const goals = await prisma.jobSearchGoal.findMany({
      where,
      orderBy: { targetDate: "asc" },
    });

    res.status(200).json({ success: true, data: goals });
  } catch (error) {
    console.error("[Get Job Goals Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get job search goals"
    );
  }
};

/**
 * Update job search goal progress
 * PATCH /api/ai/job-goals/:id
 */
export const updateJobSearchGoal = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { id } = req.params;
    const updates = req.body;

    const goal = await prisma.jobSearchGoal.findUnique({
      where: { id },
    });

    if (!goal || goal.userId !== userId) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Goal not found");
      return;
    }

    const updated = await prisma.jobSearchGoal.update({
      where: { id },
      data: updates,
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error("[Update Job Goal Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to update job search goal"
    );
  }
};

/**
 * Get industry benchmarks
 * GET /api/ai/industry-benchmarks
 */
export const getIndustryBenchmarks = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { industry, roleLevel } = req.query;

    const where: any = {};
    if (industry) where.industry = industry;
    if (roleLevel) where.roleLevel = roleLevel;

    const benchmarks = await prisma.industryBenchmark.findMany({
      where,
      orderBy: [{ industry: "asc" }, { roleLevel: "asc" }],
    });

    res.status(200).json({ success: true, data: benchmarks });
  } catch (error) {
    console.error("[Get Industry Benchmarks Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get industry benchmarks"
    );
  }
};

// ============================================
// NETWORKING ANALYTICS ENDPOINTS (UC-099)
// ============================================

/**
 * Get network ROI analytics
 * GET /api/ai/networking-roi
 */
export const getNetworkingROI = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { days = 90 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    // Get networking activities
    const activities = await prisma.networkingActivityLog.findMany({
      where: {
        userId,
        activityDate: { gte: startDate },
      },
      include: {
        contact: true,
        networkingEvent: true,
        jobOpportunity: true,
      },
    });

    // Get networking events directly (to include costs/time even if no activity logs)
    const networkingEvents = await prisma.networkingEvent.findMany({
      where: {
        userId,
        eventDate: { gte: startDate },
      },
    });

    // Get contacts with ROI data and interactions
    const contacts = await prisma.professionalContact.findMany({
      where: { userId },
      include: {
        referralRequests: {
          where: { success: true },
        },
        informationalInterviews: {
          where: { success: true },
        },
        interactions: {
          orderBy: { interactionDate: "desc" },
          take: 100, // Get recent interactions for frequency calculation
        },
      },
    });

    // Calculate metrics
    const totalActivities = activities.length;

    // Calculate time invested from both activities and events
    // Activities track time in minutes, events track in hours
    const timeFromActivities = activities.reduce(
      (sum, a) => sum + (a.timeInvestedMinutes || 0),
      0
    );
    const timeFromEvents = networkingEvents.reduce(
      (sum, e) =>
        sum + (e.timeInvestedHours ? Number(e.timeInvestedHours) * 60 : 0),
      0
    );
    const totalTimeInvested = timeFromActivities + timeFromEvents;

    // Calculate cost directly from networking events (source of truth)
    // This includes all events, whether or not they have activity logs
    const totalCost = networkingEvents.reduce(
      (sum, e) => sum + (e.costInvested ? Number(e.costInvested) : 0),
      0
    );

    const referralsGenerated = contacts.reduce(
      (sum, c) => sum + c.referralRequests.length,
      0
    );
    const successfulReferrals = contacts.reduce(
      (sum, c) => sum + c.referralRequests.filter((r) => r.success).length,
      0
    );
    const informationalInterviewsCompleted = contacts.reduce(
      (sum, c) =>
        sum +
        c.informationalInterviews.filter((i) => i.status === "completed")
          .length,
      0
    );

    // Get jobs from network - include all jobs with referral/networking source
    // Don't filter by date for jobs, as referral value can come from older jobs
    const jobsFromNetwork = (await prisma.jobOpportunity.findMany({
      where: {
        userId,
        OR: [
          { application_source: "referral" },
          { application_source: "networking_event" },
        ],
      },
    })) as any[];

    const offersFromNetwork = jobsFromNetwork.filter(
      (j: any) => j.offer_received === true
    );
    const offersCount = offersFromNetwork.length;

    // Calculate ROI using actual offer amounts
    let valueGenerated = 0;
    for (const job of offersFromNetwork) {
      if (job.offer_amount) {
        valueGenerated += Number(job.offer_amount);
      } else {
        // Fallback: use $1000 if no amount specified (for backward compatibility)
        valueGenerated += 1000;
      }
    }

    // Calculate ROI: if no cost, show value generated as "infinite" ROI or positive ROI
    // If there's cost, calculate percentage. If no cost but value, show as positive ROI.
    let roi = 0;
    if (totalCost > 0) {
      roi = ((valueGenerated - Number(totalCost)) / Number(totalCost)) * 100;
    } else if (valueGenerated > 0) {
      // No cost but value generated = positive ROI (infinite or very high)
      // For display purposes, show as a high positive number
      roi = 9999; // Represents "infinite" or "very high" ROI
    }

    // Calculate relationship health scores and engagement frequency
    const relationshipHealth = contacts.map((contact: any) => {
      // Calculate engagement frequency (interactions per month over last 90 days)
      const recentInteractions = contact.interactions.filter((i: any) => {
        const interactionDate = new Date(i.interactionDate);
        return interactionDate >= startDate;
      });

      const daysDiff =
        (Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24);
      const monthsDiff = daysDiff / 30;
      const engagementFrequency =
        monthsDiff > 0 ? recentInteractions.length / monthsDiff : 0;

      // Calculate health score (0-100) based on multiple factors
      let healthScore = contact.relationshipStrength || 50; // Base score

      // Adjust based on engagement frequency
      if (engagementFrequency >= 2) healthScore += 20; // Very engaged
      else if (engagementFrequency >= 1) healthScore += 10; // Engaged
      else if (engagementFrequency >= 0.5) healthScore += 5; // Somewhat engaged
      else if (engagementFrequency < 0.2 && daysDiff > 60) healthScore -= 10; // Low engagement

      // Adjust based on last contact recency
      if (contact.lastContactDate) {
        const daysSinceContact =
          (Date.now() - new Date(contact.lastContactDate).getTime()) /
          (1000 * 60 * 60 * 24);
        if (daysSinceContact <= 7) healthScore += 10; // Recent contact
        else if (daysSinceContact <= 30) healthScore += 5; // Recent-ish
        else if (daysSinceContact > 90) healthScore -= 15; // Stale
      }

      // Adjust based on ROI score
      if (contact.relationshipRoiScore) {
        if (contact.relationshipRoiScore > 80) healthScore += 15;
        else if (contact.relationshipRoiScore > 50) healthScore += 10;
        else if (contact.relationshipRoiScore < 20) healthScore -= 5;
      }

      // Adjust based on value generated
      if (contact.totalValueGenerated && contact.totalValueGenerated > 0) {
        healthScore += 10;
      }

      // Clamp to 0-100
      healthScore = Math.max(0, Math.min(100, healthScore));

      return {
        contactId: contact.id,
        name: contact.fullName,
        company: contact.company,
        relationshipStrength: contact.relationshipStrength || 50,
        healthScore: Math.round(healthScore),
        engagementFrequency: Math.round(engagementFrequency * 100) / 100,
        lastContactDate: contact.lastContactDate,
        interactionCount: recentInteractions.length,
        roiScore: contact.relationshipRoiScore || 0,
        valueGenerated: contact.totalValueGenerated || 0,
      };
    });

    // Calculate average health score and engagement frequency
    const avgHealthScore =
      relationshipHealth.length > 0
        ? Math.round(
            relationshipHealth.reduce(
              (sum: number, c: any) => sum + c.healthScore,
              0
            ) / relationshipHealth.length
          )
        : 0;
    const avgEngagementFrequency =
      relationshipHealth.length > 0
        ? Math.round(
            (relationshipHealth.reduce(
              (sum: number, c: any) => sum + c.engagementFrequency,
              0
            ) /
              relationshipHealth.length) *
              100
          ) / 100
        : 0;

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalActivities,
          totalTimeInvestedHours:
            Math.round((totalTimeInvested / 60) * 100) / 100,
          totalCost: Number(totalCost),
          valueGenerated,
          roi: Math.round(roi * 100) / 100,
        },
        metrics: {
          referralsGenerated,
          successfulReferrals,
          informationalInterviewsCompleted,
          jobsFromNetwork: jobsFromNetwork.length,
          offersFromNetwork: offersCount,
        },
        relationshipHealth: {
          averageHealthScore: avgHealthScore,
          averageEngagementFrequency: avgEngagementFrequency,
          totalContacts: relationshipHealth.length,
          healthyContacts: relationshipHealth.filter(
            (c: any) => c.healthScore >= 70
          ).length,
          needsAttention: relationshipHealth.filter(
            (c: any) => c.healthScore < 50
          ).length,
        },
        activities: activities.slice(0, 20),
        topContacts: relationshipHealth
          .sort((a: any, b: any) => b.healthScore - a.healthScore)
          .slice(0, 10),
        contactsByHealth: relationshipHealth
          .sort((a: any, b: any) => b.healthScore - a.healthScore)
          .slice(0, 20),
      },
    });
  } catch (error) {
    console.error("[Get Networking ROI Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get networking ROI analytics"
    );
  }
};

// ============================================
// SALARY ANALYTICS ENDPOINTS (UC-100)
// ============================================

/**
 * Save interview confidence tracking
 * POST /api/ai/interview-confidence
 */
export const saveInterviewConfidence = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const {
      interviewId,
      confidenceLevelBefore,
      confidenceLevelAfter,
      anxietyLevelBefore,
      anxietyLevelAfter,
      preparationHours,
      notes,
    } = req.body;

    // Validate confidence and anxiety levels (should be 0-10 based on database constraint)
    const validateLevel = (
      value: any,
      fieldName: string
    ): number | null | undefined => {
      if (value === undefined || value === null) return null;
      const num = Number(value);
      if (isNaN(num)) {
        sendErrorResponse(
          res,
          400,
          "VALIDATION_ERROR",
          `${fieldName} must be a number`
        );
        return undefined; // Signal validation failure
      }
      if (num < 0 || num > 10) {
        sendErrorResponse(
          res,
          400,
          "VALIDATION_ERROR",
          `${fieldName} must be between 0 and 10`
        );
        return undefined; // Signal validation failure
      }
      return Math.round(num);
    };

    const validatedConfidenceBefore = validateLevel(
      confidenceLevelBefore,
      "confidenceLevelBefore"
    );
    if (validatedConfidenceBefore === undefined) return; // Validation failed, response already sent

    const validatedConfidenceAfter = validateLevel(
      confidenceLevelAfter,
      "confidenceLevelAfter"
    );
    if (validatedConfidenceAfter === undefined) return; // Validation failed, response already sent

    const validatedAnxietyBefore = validateLevel(
      anxietyLevelBefore,
      "anxietyLevelBefore"
    );
    if (validatedAnxietyBefore === undefined) return; // Validation failed, response already sent

    const validatedAnxietyAfter = validateLevel(
      anxietyLevelAfter,
      "anxietyLevelAfter"
    );
    if (validatedAnxietyAfter === undefined) return; // Validation failed, response already sent

    const tracking = await prisma.interviewConfidenceTracking.create({
      data: {
        userId,
        interviewId,
        confidenceLevelBefore: validatedConfidenceBefore,
        confidenceLevelAfter: validatedConfidenceAfter,
        anxietyLevelBefore: validatedAnxietyBefore,
        anxietyLevelAfter: validatedAnxietyAfter,
        preparationHours: preparationHours
          ? Number(preparationHours)
          : undefined,
        notes,
      },
    });

    res.status(201).json({ success: true, data: tracking });
  } catch (error) {
    console.error("[Save Interview Confidence Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to save interview confidence tracking"
    );
  }
};

/**
 * Get interview confidence trends
 * GET /api/ai/interview-confidence/trends
 */
export const getInterviewConfidenceTrends = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { days = 90 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const trackings = await prisma.interviewConfidenceTracking.findMany({
      where: {
        userId,
        createdAt: { gte: startDate },
      },
      include: {
        interview: {
          include: {
            job_opportunity: {
              select: {
                title: true,
                company: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const trends = trackings.map((t) => ({
      date: t.createdAt,
      confidenceBefore: t.confidenceLevelBefore,
      confidenceAfter: t.confidenceLevelAfter,
      anxietyBefore: t.anxietyLevelBefore,
      anxietyAfter: t.anxietyLevelAfter,
      preparationHours: t.preparationHours ? Number(t.preparationHours) : null,
      interview: t.interview
        ? {
            title: t.interview.job_opportunity?.title,
            company: t.interview.job_opportunity?.company,
          }
        : null,
    }));

    const avgConfidenceBefore =
      trackings.length > 0
        ? trackings.reduce(
            (sum, t) => sum + (t.confidenceLevelBefore || 0),
            0
          ) / trackings.length
        : 0;
    const avgConfidenceAfter =
      trackings.length > 0
        ? trackings.reduce((sum, t) => sum + (t.confidenceLevelAfter || 0), 0) /
          trackings.length
        : 0;
    const avgAnxietyBefore =
      trackings.length > 0
        ? trackings.reduce((sum, t) => sum + (t.anxietyLevelBefore || 0), 0) /
          trackings.length
        : 0;
    const avgAnxietyAfter =
      trackings.length > 0
        ? trackings.reduce((sum, t) => sum + (t.anxietyLevelAfter || 0), 0) /
          trackings.length
        : 0;

    res.status(200).json({
      success: true,
      data: {
        trends,
        stats: {
          totalTrackings: trackings.length,
          avgConfidenceBefore: Math.round(avgConfidenceBefore * 10) / 10,
          avgConfidenceAfter: Math.round(avgConfidenceAfter * 10) / 10,
          avgAnxietyBefore: Math.round(avgAnxietyBefore * 10) / 10,
          avgAnxietyAfter: Math.round(avgAnxietyAfter * 10) / 10,
          confidenceImprovement:
            Math.round((avgConfidenceAfter - avgConfidenceBefore) * 10) / 10,
          anxietyReduction:
            Math.round((avgAnxietyBefore - avgAnxietyAfter) * 10) / 10,
        },
      },
    });
  } catch (error) {
    console.error("[Get Interview Confidence Trends Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get interview confidence trends"
    );
  }
};

/**
 * Link mock practice to real interview
 * POST /api/ai/interview-practice/link
 */
export const linkPracticeToInterview = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { mockSessionId, realInterviewId, jobId, practiceScore } = req.body;

    if (!jobId) {
      sendErrorResponse(res, 400, "BAD_REQUEST", "jobId is required");
      return;
    }

    // Get real interview outcome if available
    const interview = realInterviewId
      ? await prisma.interviews.findUnique({
          where: { id: realInterviewId },
          include: {
            job_opportunity: {
              select: {
                currentStatus: true,
              },
            },
          },
        })
      : null;

    const realInterviewOutcome =
      interview?.job_opportunity?.currentStatus === "offer"
        ? "offer"
        : interview?.job_opportunity?.currentStatus === "rejected"
        ? "rejected"
        : interview?.status === "completed"
        ? "completed"
        : null;

    const link = await prisma.interviewPracticeLink.create({
      data: {
        userId,
        mockSessionId,
        realInterviewId,
        jobId,
        practiceScore,
        realInterviewOutcome,
        improvementDelta:
          practiceScore && realInterviewOutcome === "offer" ? 20 : null,
      },
    });

    res.status(201).json({ success: true, data: link });
  } catch (error) {
    console.error("[Link Practice to Interview Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to link practice to interview"
    );
  }
};

/**
 * Get practice to interview correlation
 * GET /api/ai/interview-practice/correlation
 */
export const getPracticeInterviewCorrelation = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;

    const links = await prisma.interviewPracticeLink.findMany({
      where: { userId },
      include: {
        realInterview: {
          include: {
            job_opportunity: {
              select: {
                title: true,
                company: true,
                currentStatus: true,
              },
            },
          },
        },
        jobOpportunity: {
          select: {
            title: true,
            company: true,
          },
        },
      },
    });

    const withOutcomes = links.filter((l) => l.realInterviewOutcome);
    const offers = withOutcomes.filter(
      (l) => l.realInterviewOutcome === "offer"
    ).length;
    const practiceScoreAvg =
      links.length > 0
        ? links.reduce((sum, l) => sum + (l.practiceScore || 0), 0) /
          links.length
        : 0;
    const offerRate =
      withOutcomes.length > 0 ? (offers / withOutcomes.length) * 100 : 0;

    res.status(200).json({
      success: true,
      data: {
        totalLinks: links.length,
        withOutcomes: withOutcomes.length,
        offers,
        offerRate: Math.round(offerRate * 100) / 100,
        averagePracticeScore: Math.round(practiceScoreAvg * 10) / 10,
        links: links.map((l) => ({
          id: l.id,
          practiceScore: l.practiceScore,
          outcome: l.realInterviewOutcome,
          job: l.jobOpportunity,
        })),
      },
    });
  } catch (error) {
    console.error("[Get Practice Interview Correlation Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get practice interview correlation"
    );
  }
};

/**
 * Get strongest and weakest interview areas
 * GET /api/ai/interview-analytics/strengths-weaknesses
 */
export const getInterviewStrengthsWeaknesses = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    // Get interview response practices grouped by category
    const practices = await prisma.interviewResponsePractice.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    // Calculate average scores by category
    const categoryScores: Record<
      string,
      { total: number; count: number; avgScore: number }
    > = {
      technical: { total: 0, count: 0, avgScore: 0 },
      behavioral: { total: 0, count: 0, avgScore: 0 },
      cultural: { total: 0, count: 0, avgScore: 0 },
      situational: { total: 0, count: 0, avgScore: 0 },
    };

    practices.forEach((practice) => {
      const category = practice.questionCategory.toLowerCase();
      if (categoryScores[category]) {
        categoryScores[category].total += practice.score;
        categoryScores[category].count += 1;
      }
    });

    // Calculate averages
    Object.keys(categoryScores).forEach((category) => {
      const data = categoryScores[category];
      data.avgScore = data.count > 0 ? Math.round(data.total / data.count) : 0;
    });

    // Get interview format performance
    const jobs = await prisma.jobOpportunity.findMany({
      where: { userId },
      include: {
        applicationHistory: {
          orderBy: { timestamp: "asc" },
        },
      },
    });

    const formatPerformance: Record<
      string,
      { total: number; offers: number; successRate: number }
    > = {
      phone: { total: 0, offers: 0, successRate: 0 },
      video: { total: 0, offers: 0, successRate: 0 },
      onsite: { total: 0, offers: 0, successRate: 0 },
      hybrid: { total: 0, offers: 0, successRate: 0 },
    };

    // Get interview insights to determine format
    const jobIds = jobs.map((j) => j.id);
    const insights = await prisma.interviews.findMany({
      where: { job_id: { in: jobIds } },
    });
    const insightsMap = new Map(insights.map((i) => [i.job_id, i]));

    jobs.forEach((job) => {
      const insight = insightsMap.get(job.id);
      const format = insight?.interview_type?.toLowerCase() || "phone";

      if (formatPerformance[format]) {
        formatPerformance[format].total += 1;
        if (job.currentStatus === "offer") {
          formatPerformance[format].offers += 1;
        }
      }
    });

    // Calculate success rates
    Object.keys(formatPerformance).forEach((format) => {
      const data = formatPerformance[format];
      data.successRate =
        data.total > 0 ? Math.round((data.offers / data.total) * 100) : 0;
    });

    // Get feedback themes to identify common issues
    const feedbackThemes = await prisma.interviewFeedbackTheme.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    // Count theme frequencies
    const themeCounts: Record<string, number> = {};
    feedbackThemes.forEach((theme) => {
      const themeName = (theme as any).theme || "other";
      themeCounts[themeName] = (themeCounts[themeName] || 0) + 1;
    });

    // Identify strongest and weakest areas
    const categoryArray = Object.entries(categoryScores)
      .map(([category, data]) => ({
        category: category.charAt(0).toUpperCase() + category.slice(1),
        avgScore: data.avgScore,
        count: data.count,
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.avgScore - a.avgScore);

    const formatArray = Object.entries(formatPerformance)
      .map(([format, data]) => ({
        format: format.charAt(0).toUpperCase() + format.slice(1),
        successRate: data.successRate,
        total: data.total,
      }))
      .filter((item) => item.total > 0)
      .sort((a, b) => b.successRate - a.successRate);

    const strongestCategories = categoryArray.slice(0, 2);
    const weakestCategories = categoryArray.slice(-2).reverse();
    const strongestFormats = formatArray.slice(0, 2);
    const weakestFormats = formatArray.slice(-2).reverse();

    res.status(200).json({
      success: true,
      data: {
        byCategory: {
          strongest: strongestCategories,
          weakest: weakestCategories,
          all: categoryArray,
        },
        byFormat: {
          strongest: strongestFormats,
          weakest: weakestFormats,
          all: formatArray,
        },
        feedbackThemes: Object.entries(themeCounts)
          .map(([theme, count]) => ({ theme, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5),
      },
    });
  } catch (error) {
    console.error("[Get Interview Strengths Weaknesses Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get interview strengths and weaknesses"
    );
  }
};

/**
 * Get skills demand analysis
 * GET /api/ai/skills-demand-analysis
 */
export const getSkillsDemandAnalysis = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    // Get all job opportunities with descriptions
    const jobs = await prisma.jobOpportunity.findMany({
      where: {
        userId,
        description: { not: null },
      },
      select: {
        id: true,
        title: true,
        description: true,
        industry: true,
        company: true,
      },
    });

    // Extract skills from job descriptions
    const skillCounts: Record<
      string,
      { count: number; jobs: string[]; industries: Set<string> }
    > = {};

    // Common skills to look for (case-insensitive)
    // Expanded list covering more technologies and frameworks
    const commonSkills = [
      // Programming Languages
      "JavaScript",
      "TypeScript",
      "Python",
      "Java",
      "C++",
      "C#",
      "C",
      "Go",
      "Golang",
      "Rust",
      "Ruby",
      "PHP",
      "Swift",
      "Kotlin",
      "Scala",
      "R",
      "MATLAB",
      "Perl",
      "Shell",
      "Bash",
      "PowerShell",
      "Lua",
      "Haskell",
      "Erlang",
      "Elixir",
      // Web Technologies
      "HTML",
      "HTML5",
      "CSS",
      "CSS3",
      "SASS",
      "SCSS",
      "Less",
      "Webpack",
      "Vite",
      "React",
      "Vue.js",
      "Vue",
      "Angular",
      "Next.js",
      "Nuxt.js",
      "Svelte",
      "jQuery",
      "Bootstrap",
      "Tailwind CSS",
      "Material-UI",
      "Ant Design",
      // Backend & Frameworks
      "Node.js",
      "Node",
      "Express",
      "NestJS",
      "Fastify",
      "Koa",
      "Hapi",
      "Django",
      "Flask",
      "FastAPI",
      "Tornado",
      "Pyramid",
      "Bottle",
      "Spring",
      "Spring Boot",
      "Spring MVC",
      "Hibernate",
      "Struts",
      "ASP.NET",
      ".NET",
      "ASP.NET Core",
      "Entity Framework",
      "Laravel",
      "Symfony",
      "CodeIgniter",
      "Zend",
      "Yii",
      "Ruby on Rails",
      "Rails",
      "Sinatra",
      "Grape",
      // Databases
      "SQL",
      "MySQL",
      "PostgreSQL",
      "Postgres",
      "SQLite",
      "SQL Server",
      "MongoDB",
      "Mongo",
      "Cassandra",
      "CouchDB",
      "DynamoDB",
      "Redis",
      "Memcached",
      "Elasticsearch",
      "Solr",
      "Oracle",
      "DB2",
      "MariaDB",
      "Neo4j",
      "InfluxDB",
      // Cloud & DevOps
      "AWS",
      "Amazon Web Services",
      "EC2",
      "S3",
      "Lambda",
      "CloudFormation",
      "Azure",
      "Microsoft Azure",
      "GCP",
      "Google Cloud",
      "Google Cloud Platform",
      "Docker",
      "Kubernetes",
      "K8s",
      "Terraform",
      "Ansible",
      "Chef",
      "Puppet",
      "Jenkins",
      "GitLab CI",
      "GitHub Actions",
      "CircleCI",
      "Travis CI",
      "CI/CD",
      "Continuous Integration",
      "Continuous Deployment",
      // Tools & Version Control
      "Git",
      "GitHub",
      "GitLab",
      "Bitbucket",
      "SVN",
      "Mercurial",
      "JIRA",
      "Confluence",
      "Trello",
      "Asana",
      "Monday.com",
      // APIs & Protocols
      "REST",
      "RESTful",
      "GraphQL",
      "gRPC",
      "SOAP",
      "WebSocket",
      "API",
      "REST API",
      "GraphQL API",
      "Microservices",
      // Testing
      "Testing",
      "Unit Testing",
      "Integration Testing",
      "E2E Testing",
      "Jest",
      "Mocha",
      "Chai",
      "Jasmine",
      "Cypress",
      "Selenium",
      "Pytest",
      "Unittest",
      "JUnit",
      "TestNG",
      "RSpec",
      // Data Science & ML
      "Machine Learning",
      "ML",
      "Deep Learning",
      "AI",
      "Artificial Intelligence",
      "Data Science",
      "Data Analysis",
      "Data Engineering",
      "ETL",
      "TensorFlow",
      "PyTorch",
      "Keras",
      "Scikit-learn",
      "Pandas",
      "NumPy",
      "Matplotlib",
      "Seaborn",
      "Jupyter",
      "Tableau",
      "Power BI",
      // Mobile
      "React Native",
      "Flutter",
      "Ionic",
      "Xamarin",
      "Cordova",
      "iOS",
      "Android",
      "SwiftUI",
      "UIKit",
      // System & Architecture
      "System Design",
      "Distributed Systems",
      "Microservices Architecture",
      "Data Structures",
      "Algorithms",
      "Object-Oriented Programming",
      "OOP",
      "Design Patterns",
      "SOLID Principles",
      "Clean Architecture",
      // Methodologies
      "Agile",
      "Scrum",
      "Kanban",
      "Waterfall",
      "DevOps",
      "SRE",
      "TDD",
      "Test-Driven Development",
      "BDD",
      "Behavior-Driven Development",
      // Other Technologies
      "Linux",
      "Unix",
      "Windows",
      "macOS",
      "Kubernetes",
      "Helm",
      "Nginx",
      "Apache",
      "Tomcat",
      "IIS",
      "WebSocket",
      "Socket.io",
      "Server-Sent Events",
      "OAuth",
      "JWT",
      "Authentication",
      "Authorization",
      "Blockchain",
      "Ethereum",
      "Solidity",
      "Smart Contracts",
      "GraphQL",
      "Apollo",
      "Relay",
      // Additional Programming Languages
      "Dart",
      "Clojure",
      "F#",
      "OCaml",
      "Prolog",
      "Fortran",
      "COBOL",
      "Assembly",
      "VHDL",
      "Verilog",
      "SystemVerilog",
      "TCL",
      "Groovy",
      "Crystal",
      "Nim",
      "Zig",
      "V",
      "Julia",
      "Wolfram",
      "Maxima",
      "Sage",
      "Octave",
      // Additional Frontend Technologies
      "Ember.js",
      "Backbone.js",
      "Meteor",
      "Meteor.js",
      "Polymer",
      "Lit",
      "Stencil",
      "Alpine.js",
      "Stimulus",
      "Mithril",
      "Preact",
      "Inferno",
      "Remix",
      "Astro",
      "Solid.js",
      "Qwik",
      "SvelteKit",
      "Gatsby",
      "Redux",
      "MobX",
      "Zustand",
      "Recoil",
      "Jotai",
      "Valtio",
      "React Query",
      "TanStack Query",
      "SWR",
      "Apollo Client",
      "Relay",
      "Storybook",
      "Framer Motion",
      "GSAP",
      "Three.js",
      "D3.js",
      "Chart.js",
      "Recharts",
      "Victory",
      "ApexCharts",
      "Highcharts",
      "Styled Components",
      "Emotion",
      "CSS Modules",
      "PostCSS",
      "Parcel",
      "Rollup",
      "esbuild",
      "SWC",
      "Turbo",
      "Turborepo",
      // Additional Backend Technologies
      "Phoenix",
      "Elixir",
      "Play Framework",
      "Akka",
      "Vert.x",
      "Quarkus",
      "Micronaut",
      "Grails",
      "Dropwizard",
      "Jersey",
      "Gin",
      "Echo",
      "Fiber",
      "Iris",
      "Beego",
      "Buffalo",
      "Sanic",
      "Quart",
      "Bottle",
      "CherryPy",
      "Web2py",
      "AdonisJS",
      "Feathers",
      "LoopBack",
      "Sails.js",
      "Meteor",
      "Strapi",
      "Ghost",
      "Keystone",
      "Directus",
      "Payload",
      "tRPC",
      "Prisma",
      "TypeORM",
      "Sequelize",
      "Mongoose",
      "Drizzle",
      "Kysely",
      "MikroORM",
      "Objection.js",
      // Additional Databases & Data Stores
      "Firebase",
      "Firestore",
      "Supabase",
      "Appwrite",
      "Hasura",
      "Fauna",
      "PlanetScale",
      "CockroachDB",
      "TimescaleDB",
      "ClickHouse",
      "Snowflake",
      "BigQuery",
      "Redshift",
      "Databricks",
      "Hive",
      "Impala",
      "Presto",
      "Trino",
      "Spark",
      "Apache Spark",
      "Kafka",
      "Apache Kafka",
      "RabbitMQ",
      "ActiveMQ",
      "NATS",
      "Pulsar",
      "Apache Pulsar",
      "ZeroMQ",
      "MQTT",
      "ArangoDB",
      "RavenDB",
      "Couchbase",
      "Riak",
      "Voldemort",
      "HBase",
      "Accumulo",
      "Cassandra",
      "ScyllaDB",
      // Additional Cloud Services
      "Vercel",
      "Netlify",
      "Heroku",
      "Railway",
      "Render",
      "Fly.io",
      "DigitalOcean",
      "Linode",
      "Vultr",
      "Hetzner",
      "Cloudflare",
      "Fastly",
      "Akamai",
      "BunnyCDN",
      "VPC",
      "Route 53",
      "CloudFront",
      "API Gateway",
      "AppSync",
      "ECS",
      "EKS",
      "Fargate",
      "Elastic Beanstalk",
      "Lightsail",
      "RDS",
      "Aurora",
      "DocumentDB",
      "ElastiCache",
      "Redshift",
      "SageMaker",
      "Rekognition",
      "Comprehend",
      "Transcribe",
      "Cloud Functions",
      "Cloud Run",
      "App Engine",
      "Cloud Build",
      "Cloud Storage",
      "Cloud SQL",
      "Cloud Spanner",
      "Bigtable",
      "Cloud Pub/Sub",
      "Cloud Tasks",
      "Cloud Scheduler",
      "Azure Functions",
      "Azure App Service",
      "Azure Container Instances",
      "Azure Kubernetes Service",
      "AKS",
      "Azure DevOps",
      "Azure Cosmos DB",
      "Azure Blob Storage",
      "Azure SQL Database",
      // Additional DevOps & Infrastructure
      "Nomad",
      "Consul",
      "Vault",
      "Boundary",
      "Waypoint",
      "Pulumi",
      "CloudFormation",
      "CDK",
      "AWS CDK",
      "Serverless Framework",
      "SAM",
      "Zappa",
      "Chalice",
      "Vercel",
      "Netlify Functions",
      "Prometheus",
      "Grafana",
      "Loki",
      "Tempo",
      "Jaeger",
      "ELK Stack",
      "Elasticsearch",
      "Logstash",
      "Kibana",
      "Splunk",
      "Datadog",
      "New Relic",
      "AppDynamics",
      "Dynatrace",
      "Sentry",
      "Rollbar",
      "Bugsnag",
      "Honeybadger",
      "PagerDuty",
      "Opsgenie",
      "VictorOps",
      "OnPage",
      "Istio",
      "Linkerd",
      "Envoy",
      "Traefik",
      "HAProxy",
      "Kong",
      "Tyk",
      "Apigee",
      "MuleSoft",
      "WSO2",
      "ArgoCD",
      "Flux",
      "Helmfile",
      "Kustomize",
      "Bazel",
      "Buck",
      "Pants",
      "Gradle",
      "Maven",
      "Ant",
      "Nix",
      "Guix",
      "Homebrew",
      "Chocolatey",
      // Additional Testing Tools
      "Playwright",
      "Puppeteer",
      "TestCafe",
      "WebdriverIO",
      "Appium",
      "Espresso",
      "XCUITest",
      "Detox",
      "Vitest",
      "Vitest",
      "AVA",
      "Tape",
      "QUnit",
      "Karma",
      "Protractor",
      "Nightwatch.js",
      "Robot Framework",
      "Cucumber",
      "Gherkin",
      "SpecFlow",
      "Gatling",
      "JMeter",
      "Locust",
      "Artillery",
      "k6",
      "Postman",
      "Insomnia",
      "REST Client",
      "HTTPie",
      "curl",
      "Newman",
      "Bruno",
      "Thunder Client",
      // Additional Data Science & ML Tools
      "XGBoost",
      "LightGBM",
      "CatBoost",
      "H2O",
      "MLflow",
      "Kubeflow",
      "Weights & Biases",
      "Comet",
      "Neptune",
      "OpenCV",
      "Pillow",
      "scikit-image",
      "Mahotas",
      "NLTK",
      "spaCy",
      "Gensim",
      "Transformers",
      "Hugging Face",
      "LangChain",
      "LlamaIndex",
      "Pinecone",
      "Weaviate",
      "Milvus",
      "MLOps",
      "Feature Store",
      "Model Serving",
      "Model Monitoring",
      "Airflow",
      "Prefect",
      "Dagster",
      "Luigi",
      "Kedro",
      "dbt",
      "Great Expectations",
      "Monte Carlo",
      "Datafold",
      "Fivetran",
      "Stitch",
      "Segment",
      "RudderStack",
      "Looker",
      "Mode",
      "Metabase",
      "Redash",
      "Superset",
      "Qlik",
      "Sisense",
      "ThoughtSpot",
      "Domo",
      // Additional Mobile Technologies
      "NativeScript",
      "Kotlin Multiplatform",
      "KMM",
      "Expo",
      "Ionic Capacitor",
      "Capacitor",
      "Progressive Web App",
      "PWA",
      "WebAssembly",
      "WASM",
      "Unity",
      "Unreal Engine",
      "Godot",
      "Cocos2d",
      // Security Technologies
      "OWASP",
      "Penetration Testing",
      "Pen Testing",
      "Burp Suite",
      "OWASP ZAP",
      "Nmap",
      "Wireshark",
      "SonarQube",
      "Snyk",
      "Dependabot",
      "WhiteSource",
      "Vault",
      "HashiCorp Vault",
      "CyberArk",
      "Keycloak",
      "Okta",
      "Auth0",
      "Ping Identity",
      "ForgeRock",
      "SSL",
      "TLS",
      "mTLS",
      "Certificate Management",
      "SIEM",
      "SOC",
      "Threat Detection",
      "Vulnerability Scanning",
      "SAST",
      "DAST",
      "IAST",
      "SCA",
      // Monitoring & Observability
      "OpenTelemetry",
      "OpenTracing",
      "OpenCensus",
      "Honeycomb",
      "Lightstep",
      "Coralogix",
      "CloudWatch",
      "CloudTrail",
      "X-Ray",
      "Azure Monitor",
      "Application Insights",
      "Stackdriver",
      "Cloud Monitoring",
      "Cloud Logging",
      // Build & Package Management
      "npm",
      "yarn",
      "pnpm",
      "npm",
      "Bun",
      "pip",
      "conda",
      "poetry",
      "pipenv",
      "Composer",
      "Packagist",
      "NuGet",
      "Paket",
      "Cargo",
      "Crates.io",
      "RubyGems",
      "Bundler",
      "Maven Central",
      "Gradle",
      "SBT",
      "Go Modules",
      "dep",
      // Design & UI/UX Tools
      "Figma",
      "Sketch",
      "Adobe XD",
      "InVision",
      "Framer",
      "Principle",
      "Origami",
      "ProtoPie",
      "Zeplin",
      "Abstract",
      "Component Library",
      "Design Systems",
      "Storybook",
      "Chromatic",
      // Business & Domain Terms
      "FinTech",
      "HealthTech",
      "EdTech",
      "PropTech",
      "E-commerce",
      "Ecommerce",
      "Payment Processing",
      "Stripe",
      "PayPal",
      "Square",
      "Braintree",
      "Shopify",
      "WooCommerce",
      "Magento",
      "BigCommerce",
      "Salesforce",
      "HubSpot",
      "Marketo",
      "Pardot",
      "Zendesk",
      "Intercom",
      "Drift",
      "Crisp",
      "Slack",
      "Microsoft Teams",
      "Discord",
      "Zoom",
      "Workday",
      "BambooHR",
      "Greenhouse",
      "Lever",
      // Additional Methodologies & Practices
      "Lean",
      "Six Sigma",
      "Kaizen",
      "PDCA",
      "Pair Programming",
      "Code Review",
      "Pull Requests",
      "Feature Flags",
      "A/B Testing",
      "Canary Deployments",
      "Blue-Green Deployment",
      "Rolling Deployment",
      "Infrastructure as Code",
      "IaC",
      "GitOps",
      "Site Reliability Engineering",
      "SRE",
      "Chaos Engineering",
      "Disaster Recovery",
      "Business Continuity",
      "High Availability",
      "HA",
      "Load Balancing",
      "Auto Scaling",
      "Circuit Breaker",
      // Additional Soft Skills
      "Communication",
      "Leadership",
      "Problem Solving",
      "Teamwork",
      "Project Management",
      "Product Management",
      "Stakeholder Management",
      "Time Management",
      "Critical Thinking",
      "Analytical Thinking",
      "Creativity",
      "Innovation",
      "Adaptability",
      "Flexibility",
      "Mentoring",
      "Coaching",
      "Public Speaking",
      "Presentation Skills",
      "Negotiation",
      "Conflict Resolution",
      "Emotional Intelligence",
      "Cross-functional Collaboration",
      "Remote Work",
      "Distributed Teams",
      "Customer Focus",
      "User Experience",
      "UX",
      "User Interface",
      "UI",
      "Business Acumen",
      "Strategic Thinking",
      "Data-Driven Decision Making",
    ];

    jobs.forEach((job) => {
      if (!job.description) return;

      const description = job.description.toLowerCase();
      const jobSkills: string[] = [];

      commonSkills.forEach((skill) => {
        const skillLower = skill.toLowerCase();
        // More flexible matching: try word boundaries first, then substring if needed
        // Escape special regex characters
        const escapedSkill = skillLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        // Try word boundary match first (more precise)
        let regex = new RegExp(`\\b${escapedSkill}\\b`, "i");
        let found = regex.test(description);

        // If not found and skill is a single word or common abbreviation, try substring
        if (!found && (skill.split(" ").length === 1 || skill.length <= 5)) {
          // For short skills or single words, allow substring matching
          regex = new RegExp(escapedSkill, "i");
          found = regex.test(description);
        }

        if (found) {
          if (!skillCounts[skill]) {
            skillCounts[skill] = { count: 0, jobs: [], industries: new Set() };
          }
          if (!jobSkills.includes(skill)) {
            skillCounts[skill].count += 1;
            skillCounts[skill].jobs.push(job.title);
            if (job.industry) {
              skillCounts[skill].industries.add(job.industry);
            }
            jobSkills.push(skill);
          }
        }
      });
    });

    // Convert to array and sort by frequency
    const skillsArray = Object.entries(skillCounts)
      .map(([skill, data]) => ({
        skill,
        demandCount: data.count,
        demandPercentage: Math.round((data.count / jobs.length) * 100),
        jobTitles: [...new Set(data.jobs)].slice(0, 5), // Unique job titles, max 5
        industries: Array.from(data.industries),
        frequency: data.count / jobs.length,
      }))
      .sort((a, b) => b.demandCount - a.demandCount);

    // Get user's current skills for comparison
    const userSkills = await prisma.skill.findMany({
      where: { userId },
      select: { skillName: true },
    });
    const userSkillNames = new Set(
      userSkills.map((s) => s.skillName.toLowerCase())
    );

    // Categorize skills
    const categorizedSkills = {
      inDemand: skillsArray.filter((s) =>
        userSkillNames.has(s.skill.toLowerCase())
      ),
      missing: skillsArray.filter(
        (s) => !userSkillNames.has(s.skill.toLowerCase())
      ),
      topDemanded: skillsArray.slice(0, 20),
    };

    res.status(200).json({
      success: true,
      data: {
        totalJobsAnalyzed: jobs.length,
        skills: categorizedSkills,
        summary: {
          totalUniqueSkills: skillsArray.length,
          averageSkillsPerJob:
            jobs.length > 0
              ? (
                  skillsArray.reduce((sum, s) => sum + s.demandCount, 0) /
                  jobs.length
                ).toFixed(1)
              : "0",
          topSkills: skillsArray.slice(0, 10).map((s) => s.skill),
        },
      },
    });
  } catch (error) {
    console.error("[Get Skills Demand Analysis Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get skills demand analysis"
    );
  }
};

/**
 * Save job search activity log
 * POST /api/ai/time-management/activity
 */
export const saveJobSearchActivity = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    const {
      activityType,
      activityDate,
      timeSpentMinutes,
      jobId,
      description,
      outcome,
    } = req.body;

    // Validate required fields
    if (!activityType || !activityDate || timeSpentMinutes === undefined) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "activityType, activityDate, and timeSpentMinutes are required"
      );
      return;
    }

    // Validate activity type
    const validActivityTypes = [
      "application",
      "interview_prep",
      "research",
      "resume_writing",
      "cover_letter",
      "networking",
      "skills_learning",
      "company_research",
      "interview_practice",
      "follow_up",
      "other",
    ];
    if (!validActivityTypes.includes(activityType)) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        `activityType must be one of: ${validActivityTypes.join(", ")}`
      );
      return;
    }

    // Validate time spent
    if (timeSpentMinutes < 0) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "timeSpentMinutes must be >= 0"
      );
      return;
    }

    // Validate outcome if provided
    if (
      outcome &&
      !["positive", "neutral", "negative", "pending"].includes(outcome)
    ) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "outcome must be one of: positive, neutral, negative, pending"
      );
      return;
    }

    const activity = await prisma.jobSearchActivityLog.create({
      data: {
        userId,
        activityType,
        activityDate: new Date(activityDate),
        timeSpentMinutes: parseInt(timeSpentMinutes),
        jobId: jobId || null,
        description: description || null,
        outcome: outcome || null,
      },
    });

    res.status(200).json({
      success: true,
      data: activity,
    });
  } catch (error) {
    console.error("[Save Job Search Activity Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to save job search activity"
    );
  }
};

/**
 * Get time management analytics
 * GET /api/ai/time-management/analytics?days=30
 */
export const getTimeManagementAnalytics = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    const days = parseInt(req.query.days as string) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get all activities in the timeframe
    const activities = await prisma.jobSearchActivityLog.findMany({
      where: {
        userId,
        activityDate: { gte: startDate },
      },
      include: {
        jobOpportunity: {
          select: {
            id: true,
            title: true,
            company: true,
            currentStatus: true,
          },
        },
      },
      orderBy: { activityDate: "desc" },
    });

    // Calculate totals
    const totalTimeMinutes = activities.reduce(
      (sum: number, a: any) => sum + a.timeSpentMinutes,
      0
    );
    const totalTimeHours = totalTimeMinutes / 60;
    const totalActivities = activities.length;

    // Get job outcomes for correlation analysis
    const activityOutcomeCorrelation: Record<
      string,
      {
        positiveOutcomes: number;
        totalOutcomes: number;
        successRate: number;
        avgTimeToOutcome: number;
      }
    > = {};

    // Initialize correlation for all activity types
    activities.forEach((activity: any) => {
      if (!activityOutcomeCorrelation[activity.activityType]) {
        activityOutcomeCorrelation[activity.activityType] = {
          positiveOutcomes: 0,
          totalOutcomes: 0,
          successRate: 0,
          avgTimeToOutcome: 0,
        };
      }
    });

    // Group by activity type
    const byActivityType: Record<
      string,
      {
        totalMinutes: number;
        totalHours: number;
        count: number;
        avgMinutes: number;
        outcomes: Record<string, number>;
      }
    > = {};

    activities.forEach((activity: any) => {
      if (!byActivityType[activity.activityType]) {
        byActivityType[activity.activityType] = {
          totalMinutes: 0,
          totalHours: 0,
          count: 0,
          avgMinutes: 0,
          outcomes: {},
        };
      }
      const typeData = byActivityType[activity.activityType];
      typeData.totalMinutes += activity.timeSpentMinutes;
      typeData.count += 1;
      if (activity.outcome) {
        typeData.outcomes[activity.outcome] =
          (typeData.outcomes[activity.outcome] || 0) + 1;
      }

      // Track activity-to-outcome correlation
      if (activity.jobId) {
        activityOutcomeCorrelation[activity.activityType].totalOutcomes++;
      }
    });

    // Calculate averages and hours
    Object.keys(byActivityType).forEach((type) => {
      const data = byActivityType[type];
      data.totalHours = data.totalMinutes / 60;
      data.avgMinutes =
        data.count > 0 ? Math.round(data.totalMinutes / data.count) : 0;
    });

    // Group by date (daily totals)
    const byDate: Record<
      string,
      {
        date: string;
        totalMinutes: number;
        totalHours: number;
        activityCount: number;
        activities: Array<{
          type: string;
          minutes: number;
          description?: string;
        }>;
      }
    > = {};

    activities.forEach((activity) => {
      const dateKey = new Date(activity.activityDate)
        .toISOString()
        .split("T")[0];
      if (!byDate[dateKey]) {
        byDate[dateKey] = {
          date: dateKey,
          totalMinutes: 0,
          totalHours: 0,
          activityCount: 0,
          activities: [],
        };
      }
      const dayData = byDate[dateKey];
      dayData.totalMinutes += activity.timeSpentMinutes;
      dayData.totalHours = dayData.totalMinutes / 60;
      dayData.activityCount += 1;
      dayData.activities.push({
        type: activity.activityType,
        minutes: activity.timeSpentMinutes,
        description: activity.description || undefined,
      });
    });

    // Calculate productivity metrics (time per outcome)
    const positiveOutcomes = activities.filter(
      (a) => a.outcome === "positive"
    ).length;
    const positiveTimeMinutes = activities
      .filter((a) => a.outcome === "positive")
      .reduce((sum, a) => sum + a.timeSpentMinutes, 0);
    const avgTimePerPositiveOutcome =
      positiveOutcomes > 0
        ? Math.round(positiveTimeMinutes / positiveOutcomes)
        : 0;

    // Get jobs with most time invested
    const timeByJob: Record<
      string,
      {
        jobId: string;
        jobTitle: string;
        company: string;
        totalMinutes: number;
        totalHours: number;
        activityCount: number;
      }
    > = {};

    activities.forEach((activity) => {
      if (activity.jobId && activity.jobOpportunity) {
        if (!timeByJob[activity.jobId]) {
          timeByJob[activity.jobId] = {
            jobId: activity.jobId,
            jobTitle: activity.jobOpportunity.title,
            company: activity.jobOpportunity.company,
            totalMinutes: 0,
            totalHours: 0,
            activityCount: 0,
          };
        }
        const jobData = timeByJob[activity.jobId];
        jobData.totalMinutes += activity.timeSpentMinutes;
        jobData.totalHours = jobData.totalMinutes / 60;
        jobData.activityCount += 1;
      }
    });

    // Sort by total time
    const topJobsByTime = Object.values(timeByJob)
      .sort((a, b) => b.totalMinutes - a.totalMinutes)
      .slice(0, 10);

    // Calculate weekly averages
    const weeks = Math.ceil(days / 7);
    const avgWeeklyHours = weeks > 0 ? totalTimeHours / weeks : 0;
    const avgDailyHours = days > 0 ? totalTimeHours / days : 0;

    // Calculate optimal schedule patterns
    const dayOfWeekActivity: Record<
      number,
      { totalMinutes: number; count: number; avgMinutes: number }
    > = {};
    const hourOfDayActivity: Record<
      number,
      { totalMinutes: number; count: number; avgMinutes: number }
    > = {};

    activities.forEach((activity: any) => {
      const date = new Date(activity.activityDate);
      const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday
      const hourOfDay = date.getHours();

      // Day of week
      if (!dayOfWeekActivity[dayOfWeek]) {
        dayOfWeekActivity[dayOfWeek] = {
          totalMinutes: 0,
          count: 0,
          avgMinutes: 0,
        };
      }
      dayOfWeekActivity[dayOfWeek].totalMinutes += activity.timeSpentMinutes;
      dayOfWeekActivity[dayOfWeek].count += 1;

      // Hour of day
      if (!hourOfDayActivity[hourOfDay]) {
        hourOfDayActivity[hourOfDay] = {
          totalMinutes: 0,
          count: 0,
          avgMinutes: 0,
        };
      }
      hourOfDayActivity[hourOfDay].totalMinutes += activity.timeSpentMinutes;
      hourOfDayActivity[hourOfDay].count += 1;
    });

    // Calculate averages
    Object.keys(dayOfWeekActivity).forEach((day) => {
      const data = dayOfWeekActivity[parseInt(day)];
      data.avgMinutes =
        data.count > 0 ? Math.round(data.totalMinutes / data.count) : 0;
    });
    Object.keys(hourOfDayActivity).forEach((hour) => {
      const data = hourOfDayActivity[parseInt(hour)];
      data.avgMinutes =
        data.count > 0 ? Math.round(data.totalMinutes / data.count) : 0;
    });

    // Find best day and hour
    const bestDay = Object.entries(dayOfWeekActivity).sort(
      ([, a], [, b]) => b.totalMinutes - a.totalMinutes
    )[0];
    const bestHour = Object.entries(hourOfDayActivity).sort(
      ([, a], [, b]) => b.totalMinutes - a.totalMinutes
    )[0];

    const dayNames = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];

    // Generate schedule optimization recommendations
    const scheduleRecommendations: string[] = [];

    if (bestDay && bestHour) {
      scheduleRecommendations.push(
        `Your most productive day is ${
          dayNames[parseInt(bestDay[0])]
        }. Consider scheduling important activities on this day.`
      );
      scheduleRecommendations.push(
        `Your peak productivity hour is ${parseInt(
          bestHour[0]
        )}:00. Focus on high-value activities during this time.`
      );
    }

    if (avgDailyHours > 8) {
      scheduleRecommendations.push(
        "You're spending more than 8 hours per day on job search activities. Consider taking breaks to prevent burnout."
      );
    } else if (avgDailyHours < 2) {
      scheduleRecommendations.push(
        "Consider increasing your daily job search time to 2-4 hours for better results."
      );
    }

    // Find most effective activity type (highest success rate)
    const mostEffectiveActivity = Object.entries(activityOutcomeCorrelation)
      .filter(([, data]) => data.totalOutcomes > 0)
      .sort(([, a], [, b]) => b.successRate - a.successRate)[0];

    if (mostEffectiveActivity && mostEffectiveActivity[1].successRate > 50) {
      scheduleRecommendations.push(
        `${mostEffectiveActivity[0].replace(
          "_",
          " "
        )} has the highest success rate (${Math.round(
          mostEffectiveActivity[1].successRate
        )}%). Consider allocating more time to this activity.`
      );
    }

    // Productivity coaching
    const productivityCoaching: string[] = [];

    if (positiveOutcomes > 0 && avgTimePerPositiveOutcome > 0) {
      if (avgTimePerPositiveOutcome > 240) {
        // More than 4 hours per positive outcome
        productivityCoaching.push(
          "You're spending significant time per positive outcome. Consider focusing on higher-quality opportunities."
        );
      } else if (avgTimePerPositiveOutcome < 60) {
        // Less than 1 hour
        productivityCoaching.push(
          "Great efficiency! You're generating positive outcomes quickly. Keep up the momentum."
        );
      }
    }

    if (totalActivities > 0) {
      const positiveRate = (positiveOutcomes / totalActivities) * 100;
      if (positiveRate < 20) {
        productivityCoaching.push(
          "Less than 20% of your activities result in positive outcomes. Consider refining your approach or targeting better opportunities."
        );
      } else if (positiveRate > 50) {
        productivityCoaching.push(
          "Excellent! Over 50% of your activities result in positive outcomes. You're on the right track."
        );
      }
    }

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalTimeMinutes,
          totalTimeHours: Math.round(totalTimeHours * 10) / 10,
          totalActivities,
          avgDailyHours: Math.round(avgDailyHours * 10) / 10,
          avgWeeklyHours: Math.round(avgWeeklyHours * 10) / 10,
          positiveOutcomes,
          avgTimePerPositiveOutcome,
        },
        byActivityType: Object.entries(byActivityType)
          .map(([type, data]) => ({
            type,
            totalMinutes: data.totalMinutes,
            totalHours: Math.round(data.totalHours * 10) / 10,
            count: data.count,
            avgMinutes: data.avgMinutes,
            outcomes: data.outcomes,
            percentage:
              totalTimeMinutes > 0
                ? Math.round((data.totalMinutes / totalTimeMinutes) * 100)
                : 0,
          }))
          .sort((a, b) => b.totalMinutes - a.totalMinutes),
        byDate: Object.values(byDate).sort((a, b) =>
          a.date.localeCompare(b.date)
        ),
        topJobsByTime,
        recentActivities: activities.slice(0, 20).map((a: any) => ({
          id: a.id,
          activityType: a.activityType,
          activityDate: a.activityDate,
          timeSpentMinutes: a.timeSpentMinutes,
          description: a.description,
          outcome: a.outcome,
          job: a.jobOpportunity
            ? {
                id: a.jobOpportunity.id,
                title: a.jobOpportunity.title,
                company: a.jobOpportunity.company,
              }
            : null,
        })),
        scheduleOptimization: {
          bestDay: bestDay
            ? {
                dayOfWeek: parseInt(bestDay[0]),
                dayName: dayNames[parseInt(bestDay[0])],
                totalMinutes: bestDay[1].totalMinutes,
                avgMinutes: bestDay[1].avgMinutes,
                count: bestDay[1].count,
              }
            : null,
          bestHour: bestHour
            ? {
                hour: parseInt(bestHour[0]),
                totalMinutes: bestHour[1].totalMinutes,
                avgMinutes: bestHour[1].avgMinutes,
                count: bestHour[1].count,
              }
            : null,
          dayOfWeekBreakdown: Object.entries(dayOfWeekActivity).map(
            ([day, data]) => ({
              dayOfWeek: parseInt(day),
              dayName: dayNames[parseInt(day)],
              totalMinutes: data.totalMinutes,
              avgMinutes: data.avgMinutes,
              count: data.count,
            })
          ),
          hourOfDayBreakdown: Object.entries(hourOfDayActivity).map(
            ([hour, data]) => ({
              hour: parseInt(hour),
              totalMinutes: data.totalMinutes,
              avgMinutes: data.avgMinutes,
              count: data.count,
            })
          ),
        },
        recommendations: scheduleRecommendations,
        productivityCoaching: productivityCoaching,
        activityOutcomeCorrelation: Object.entries(
          activityOutcomeCorrelation
        ).map(([type, data]) => ({
          activityType: type,
          positiveOutcomes: data.positiveOutcomes,
          totalOutcomes: data.totalOutcomes,
          successRate: data.successRate,
        })),
      },
    });
  } catch (error) {
    console.error("[Get Time Management Analytics Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get time management analytics"
    );
  }
};

/**
 * Get interview feedback themes
 * GET /api/ai/interview-feedback-themes
 */
export const getInterviewFeedbackThemes = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { days = 90 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const themes = await prisma.interviewFeedbackTheme.findMany({
      where: {
        userId,
        createdAt: { gte: startDate },
      },
      include: {
        interview: {
          include: {
            job_opportunity: {
              select: {
                title: true,
                company: true,
              },
            },
          },
        },
      },
    });

    // Group by category
    const byCategory: Record<string, any[]> = {};
    themes.forEach((theme) => {
      if (!byCategory[theme.themeCategory]) {
        byCategory[theme.themeCategory] = [];
      }
      byCategory[theme.themeCategory].push(theme);
    });

    const categoryStats = Object.entries(byCategory).map(
      ([category, items]) => ({
        category,
        count: items.length,
        themes: items.map((t) => ({
          description: t.themeDescription,
          severity: t.severity,
          source: t.source,
        })),
      })
    );

    res.status(200).json({
      success: true,
      data: {
        totalThemes: themes.length,
        byCategory: categoryStats,
        allThemes: themes.map((t) => ({
          id: t.id,
          category: t.themeCategory,
          description: t.themeDescription,
          severity: t.severity,
          source: t.source,
          interview: t.interview
            ? {
                title: t.interview.job_opportunity?.title,
                company: t.interview.job_opportunity?.company,
              }
            : null,
        })),
      },
    });
  } catch (error) {
    console.error("[Get Interview Feedback Themes Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get interview feedback themes"
    );
  }
};

/**
 * Get salary progression analytics
 * GET /api/ai/salary-progression
 */
export const getSalaryProgression = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId!;
    const { days = 365 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    // Get salary offers from SalaryOffer table
    const salaryOffers = (await prisma.salaryOffer.findMany({
      where: {
        userId,
        offerDate: { gte: startDate },
      },
      include: {
        jobOpportunity: {
          select: {
            title: true,
            company: true,
            industry: true,
          },
        },
      },
      orderBy: { offerDate: "asc" },
    })) as any[];

    // Also get offers from JobOpportunity table (offer_amount field)
    const jobOffersRaw = (await prisma.$queryRaw`
      SELECT id, title, company, industry, offer_amount, offer_date, offer_received
      FROM job_opportunity
      WHERE user_id = ${userId}
        AND offer_received = true
        AND offer_date >= ${startDate}
        AND offer_amount IS NOT NULL
      ORDER BY offer_date ASC
    `) as any[];

    const jobOffers = jobOffersRaw.map((row: any) => ({
      id: row.id,
      title: row.title,
      company: row.company,
      industry: row.industry,
      offer_amount: row.offer_amount,
      offer_date: row.offer_date,
      offer_received: row.offer_received,
    }));

    // Combine both sources, converting JobOpportunity offers to SalaryOffer format
    const combinedOffers = [...salaryOffers];

    for (const jobOffer of jobOffers) {
      // Check if this job already has a SalaryOffer record
      const existingOffer = salaryOffers.find(
        (so: any) => so.jobId === jobOffer.id
      );
      if (!existingOffer && jobOffer.offer_date && jobOffer.offer_amount) {
        // Create a virtual offer object from JobOpportunity data
        combinedOffers.push({
          id: `job_${jobOffer.id}`,
          userId: userId,
          jobId: jobOffer.id,
          baseSalary: jobOffer.offer_amount,
          totalCompensation: jobOffer.offer_amount,
          offerDate: jobOffer.offer_date,
          jobOpportunity: {
            title: jobOffer.title,
            company: jobOffer.company,
            industry: jobOffer.industry,
          },
          // Set defaults for missing fields
          bonusAmount: null,
          equityValue: null,
          benefitsValue: null,
          negotiationAttempted: false,
          negotiationSuccessful: false,
          offerAccepted: false,
          offerDeclined: false,
        });
      }
    }

    // Sort by offer date
    combinedOffers.sort((a: any, b: any) => {
      const dateA = new Date(a.offerDate).getTime();
      const dateB = new Date(b.offerDate).getTime();
      return dateA - dateB;
    });

    const offers = combinedOffers;

    if (offers.length === 0) {
      res.status(200).json({
        success: true,
        data: {
          offers: [],
          progression: [],
          stats: {
            averageBaseSalary: 0,
            averageTotalComp: 0,
            highestOffer: 0,
            negotiationSuccessRate: 0,
          },
          marketPosition: null,
          benefitsTrends: {
            averageBenefitsValue: 0,
            benefitsGrowthRate: 0,
            benefitsAsPercentOfTotal: 0,
            trend: "stable" as const,
          },
          careerProgression: {
            roleLevelProgression: [],
            progressionImpact: 0,
            levelIncreaseCount: 0,
            averageIncreasePerLevel: 0,
          },
          recommendations: [],
          timingInsights: {
            bestTimeToMove: "",
            averageTimeBetweenOffers: 0,
            salaryGrowthRate: 0,
            recommendedNextMove: "",
          },
        },
      });
      return;
    }

    // Calculate progression
    const progression = offers.map((offer: any, index: number) => ({
      date: offer.offerDate,
      baseSalary: Number(offer.baseSalary),
      totalCompensation: Number(offer.totalCompensation),
      benefitsValue: offer.benefitsValue ? Number(offer.benefitsValue) : 0,
      equityValue: offer.equityValue ? Number(offer.equityValue) : 0,
      bonusAmount: offer.bonusAmount ? Number(offer.bonusAmount) : 0,
      roleLevel: offer.roleLevel || "unknown",
      increase:
        index > 0
          ? Number(offer.baseSalary) - Number(offers[index - 1].baseSalary)
          : 0,
      increasePercent:
        index > 0 && Number(offers[index - 1].baseSalary) > 0
          ? ((Number(offer.baseSalary) - Number(offers[index - 1].baseSalary)) /
              Number(offers[index - 1].baseSalary)) *
            100
          : 0,
    }));

    // Calculate benefits trends
    const benefitsTrends = {
      averageBenefitsValue: 0,
      benefitsGrowthRate: 0,
      benefitsAsPercentOfTotal: 0,
      trend: "stable" as "increasing" | "decreasing" | "stable",
    };

    const offersWithBenefits = offers.filter(
      (o: any) => o.benefitsValue && Number(o.benefitsValue) > 0
    );
    if (offersWithBenefits.length > 0) {
      const benefitsValues = offersWithBenefits.map((o: any) =>
        Number(o.benefitsValue!)
      );
      benefitsTrends.averageBenefitsValue =
        benefitsValues.reduce((a: number, b: number) => a + b, 0) /
        benefitsValues.length;

      if (offersWithBenefits.length > 1) {
        const firstBenefits = Number(
          (offersWithBenefits[0] as any).benefitsValue!
        );
        const lastBenefits = Number(
          (offersWithBenefits[offersWithBenefits.length - 1] as any)
            .benefitsValue!
        );
        benefitsTrends.benefitsGrowthRate =
          firstBenefits > 0
            ? ((lastBenefits - firstBenefits) / firstBenefits) * 100
            : 0;
        benefitsTrends.trend =
          benefitsTrends.benefitsGrowthRate > 5
            ? "increasing"
            : benefitsTrends.benefitsGrowthRate < -5
            ? "decreasing"
            : "stable";
      }

      const totalComps = offersWithBenefits.map((o: any) =>
        Number(o.totalCompensation)
      );
      const totalBenefits = benefitsValues.reduce(
        (a: number, b: number) => a + b,
        0
      );
      const totalCompSum = totalComps.reduce(
        (a: number, b: number) => a + b,
        0
      );
      benefitsTrends.benefitsAsPercentOfTotal =
        totalCompSum > 0 ? (totalBenefits / totalCompSum) * 100 : 0;
    }

    // Calculate career progression impact
    const careerProgression = {
      roleLevelProgression: [] as Array<{
        roleLevel: string;
        averageSalary: number;
        offerCount: number;
      }>,
      progressionImpact: 0,
      levelIncreaseCount: 0,
      averageIncreasePerLevel: 0,
    };

    const roleLevelGroups = new Map<string, number[]>();
    offers.forEach((offer: any) => {
      if (offer.roleLevel) {
        if (!roleLevelGroups.has(offer.roleLevel)) {
          roleLevelGroups.set(offer.roleLevel, []);
        }
        roleLevelGroups.get(offer.roleLevel)!.push(Number(offer.baseSalary));
      }
    });

    const levelOrder = [
      "entry",
      "mid",
      "senior",
      "lead",
      "principal",
      "director",
      "vp",
      "c-suite",
    ];
    roleLevelGroups.forEach((salaries, level) => {
      const avgSalary =
        salaries.reduce((a: number, b: number) => a + b, 0) / salaries.length;
      careerProgression.roleLevelProgression.push({
        roleLevel: level,
        averageSalary: Math.round(avgSalary),
        offerCount: salaries.length,
      });
    });

    // Sort by level order
    careerProgression.roleLevelProgression.sort((a, b) => {
      const aIndex = levelOrder.indexOf(a.roleLevel.toLowerCase());
      const bIndex = levelOrder.indexOf(b.roleLevel.toLowerCase());
      return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
    });

    // Calculate progression impact (salary increase when moving up levels)
    if (careerProgression.roleLevelProgression.length > 1) {
      let totalIncrease = 0;
      let increaseCount = 0;
      for (let i = 1; i < careerProgression.roleLevelProgression.length; i++) {
        const prev = careerProgression.roleLevelProgression[i - 1];
        const curr = careerProgression.roleLevelProgression[i];
        const increase = curr.averageSalary - prev.averageSalary;
        if (increase > 0) {
          totalIncrease += increase;
          increaseCount++;
          careerProgression.levelIncreaseCount++;
        }
      }
      careerProgression.averageIncreasePerLevel =
        increaseCount > 0 ? Math.round(totalIncrease / increaseCount) : 0;
      careerProgression.progressionImpact =
        careerProgression.averageIncreasePerLevel;
    }

    // Calculate stats (must be before recommendations)
    const baseSalaries = offers.map((o: any) => Number(o.baseSalary));
    const totalComps = offers.map((o: any) => Number(o.totalCompensation));
    const averageBaseSalary =
      baseSalaries.reduce((a: number, b: number) => a + b, 0) /
      baseSalaries.length;
    const averageTotalComp =
      totalComps.reduce((a: number, b: number) => a + b, 0) / totalComps.length;
    const highestOffer = Math.max(...baseSalaries);

    const negotiated = offers.filter((o: any) => o.negotiationAttempted);
    const successful = negotiated.filter((o: any) => o.negotiationSuccessful);
    const negotiationSuccessRate =
      negotiated.length > 0 ? (successful.length / negotiated.length) * 100 : 0;

    // Get latest offer and market benchmarks (must be before recommendations)
    const latestOffer = offers[offers.length - 1];
    const benchmarks = await prisma.salaryMarketBenchmark.findMany({
      where: {
        industry: (latestOffer as any).industry || undefined,
        roleLevel: (latestOffer as any).roleLevel || undefined,
        locationCity: (latestOffer as any).locationCity || undefined,
        locationState: (latestOffer as any).locationState || undefined,
      },
    });

    let marketPosition = null;
    if (benchmarks.length > 0 && (latestOffer as any).marketPercentile) {
      marketPosition = {
        percentile: (latestOffer as any).marketPercentile,
        benchmark: benchmarks[0],
      };
    }

    // Generate strategy recommendations (after all calculations)
    const recommendations: string[] = [];

    // Negotiation recommendations
    if (negotiationSuccessRate < 50 && negotiated.length > 0) {
      recommendations.push(
        "Consider improving negotiation preparation. Your success rate is below average."
      );
    } else if (negotiationSuccessRate >= 75) {
      recommendations.push(
        "Excellent negotiation skills! Continue leveraging this strength."
      );
    }

    // Career progression recommendations
    if (careerProgression.roleLevelProgression.length > 1) {
      const latestLevel =
        careerProgression.roleLevelProgression[
          careerProgression.roleLevelProgression.length - 1
        ];
      const levelIndex = levelOrder.indexOf(
        latestLevel.roleLevel.toLowerCase()
      );
      if (levelIndex < levelOrder.length - 1) {
        const nextLevel = levelOrder[levelIndex + 1];
        recommendations.push(
          `Consider targeting ${nextLevel} roles for your next career move to maximize salary growth.`
        );
      }
    }

    // Timing recommendations
    if (progression.length > 1) {
      const recentOffers = offers.slice(-3);
      const avgTimeBetweenOffers =
        recentOffers.length > 1
          ? (new Date(
              (recentOffers[recentOffers.length - 1] as any).offerDate
            ).getTime() -
              new Date((recentOffers[0] as any).offerDate).getTime()) /
            (1000 * 60 * 60 * 24 * 30)
          : 0;

      if (avgTimeBetweenOffers < 6) {
        recommendations.push(
          "You're receiving offers frequently. Consider being more selective to maximize compensation."
        );
      } else if (avgTimeBetweenOffers > 18) {
        recommendations.push(
          "Consider increasing application volume or networking to generate more opportunities."
        );
      }
    }

    // Market positioning recommendations
    if (marketPosition && (latestOffer as any).marketPercentile) {
      if ((latestOffer as any).marketPercentile < 50) {
        recommendations.push(
          "Your current offers are below market median. Focus on negotiation or targeting higher-paying companies."
        );
      } else if ((latestOffer as any).marketPercentile >= 75) {
        recommendations.push(
          "You're in the top quartile! Maintain this positioning by continuing to target premium opportunities."
        );
      }
    }

    // Optimal timing insights
    const timingInsights = {
      bestTimeToMove: "",
      averageTimeBetweenOffers: 0,
      salaryGrowthRate: 0,
      recommendedNextMove: "",
    };

    if (offers.length > 1) {
      const timeDiffs: number[] = [];
      for (let i = 1; i < offers.length; i++) {
        const days =
          (new Date((offers[i] as any).offerDate).getTime() -
            new Date((offers[i - 1] as any).offerDate).getTime()) /
          (1000 * 60 * 60 * 24);
        timeDiffs.push(days);
      }
      timingInsights.averageTimeBetweenOffers =
        timeDiffs.length > 0
          ? Math.round(
              timeDiffs.reduce((a: number, b: number) => a + b, 0) /
                timeDiffs.length
            )
          : 0;

      // Calculate salary growth rate
      const firstSalary = Number((offers[0] as any).baseSalary);
      const lastSalary = Number((offers[offers.length - 1] as any).baseSalary);
      const timeSpan =
        (new Date((offers[offers.length - 1] as any).offerDate).getTime() -
          new Date((offers[0] as any).offerDate).getTime()) /
        (1000 * 60 * 60 * 24 * 365);
      timingInsights.salaryGrowthRate =
        timeSpan > 0 && firstSalary > 0
          ? ((lastSalary - firstSalary) / firstSalary / timeSpan) * 100
          : 0;

      // Determine best time to move
      if (timingInsights.salaryGrowthRate > 15) {
        timingInsights.bestTimeToMove =
          "Your salary growth rate is strong. Consider making moves when you've maximized learning in your current role.";
      } else if (timingInsights.salaryGrowthRate > 5) {
        timingInsights.bestTimeToMove =
          "Moderate salary growth. Consider strategic moves every 2-3 years to accelerate growth.";
      } else {
        timingInsights.bestTimeToMove =
          "Consider more frequent moves or targeting higher-growth opportunities to accelerate salary progression.";
      }

      // Recommended next move timing
      const monthsSinceLastOffer =
        (Date.now() -
          new Date((offers[offers.length - 1] as any).offerDate).getTime()) /
        (1000 * 60 * 60 * 24 * 30);
      if (monthsSinceLastOffer > 12) {
        timingInsights.recommendedNextMove =
          "Consider actively exploring new opportunities. It's been over a year since your last offer.";
      } else if (monthsSinceLastOffer > 6) {
        timingInsights.recommendedNextMove =
          "Good time to start networking and exploring opportunities for your next career move.";
      } else {
        timingInsights.recommendedNextMove =
          "Continue building skills and relationships. Consider exploring opportunities in 3-6 months.";
      }
    }

    res.status(200).json({
      success: true,
      data: {
        offers: offers.map((o: any) => ({
          id: o.id,
          offerDate: o.offerDate,
          baseSalary: Number(o.baseSalary),
          totalCompensation: Number(o.totalCompensation),
          benefitsValue: o.benefitsValue ? Number(o.benefitsValue) : null,
          equityValue: o.equityValue ? Number(o.equityValue) : null,
          bonusAmount: o.bonusAmount ? Number(o.bonusAmount) : null,
          industry: o.industry,
          roleLevel: o.roleLevel,
          negotiationAttempted: o.negotiationAttempted,
          negotiationSuccessful: o.negotiationSuccessful,
          negotiationIncreasePercentage: o.negotiationIncreasePercentage
            ? Number(o.negotiationIncreasePercentage)
            : null,
          offerAccepted: o.offerAccepted,
          job: o.jobOpportunity,
        })),
        progression,
        stats: {
          averageBaseSalary: Math.round(averageBaseSalary),
          averageTotalComp: Math.round(averageTotalComp),
          highestOffer: Math.round(highestOffer),
          negotiationSuccessRate:
            Math.round(negotiationSuccessRate * 100) / 100,
        },
        marketPosition,
        benefitsTrends,
        careerProgression,
        recommendations,
        timingInsights,
      },
    });
  } catch (error) {
    console.error("[Get Salary Progression Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to get salary progression analytics"
    );
  }
};

/**
 * Analyze application quality for a job opportunity
 * Evaluates resume, cover letter, and overall package quality
 * Implements caching: updates existing job_match_analysis record with quality scores
 */
export const analyzeApplicationQuality = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const { jobId, resumeId, coverLetterId, forceRefresh } = req.body;

    if (!userId) {
      sendErrorResponse(res, 401, "UNAUTHORIZED", "Authentication required");
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Job ID is required", [
        { field: "jobId", message: "Job ID is required" },
      ]);
      return;
    }

    // Check cache first (unless forceRefresh is true)
    if (!forceRefresh) {
      const cachedAnalysis = await prisma.job_match_analysis.findFirst({
        where: {
          job_id: jobId,
          user_id: userId,
          application_quality_score: { not: null },
        },
        orderBy: {
          analysis_date: "desc",
        },
      });

      // Cache is valid if less than 24 hours old
      if (cachedAnalysis && cachedAnalysis.analysis_date) {
        const now = new Date();
        const cacheExpiryDate = new Date(now);
        cacheExpiryDate.setHours(cacheExpiryDate.getHours() - 24);
        const analysisDate = new Date(cachedAnalysis.analysis_date);

        if (analysisDate >= cacheExpiryDate) {
          const cachedData = {
            applicationQualityScore: cachedAnalysis.application_quality_score,
            resumeQualityMetrics: cachedAnalysis.resume_quality_metrics,
            coverLetterQualityMetrics:
              cachedAnalysis.cover_letter_quality_metrics,
            alignmentMetrics: cachedAnalysis.alignment_metrics,
            qualityFlags: cachedAnalysis.quality_flags,
            improvementRecommendations:
              cachedAnalysis.quality_improvement_suggestions,
            comparisonStats: cachedAnalysis.comparison_stats,
          };

          res.status(200).json({
            success: true,
            data: cachedData,
            cached: true,
            analysisDate: cachedAnalysis.analysis_date,
          });
          return;
        }
      }
    }

    // Fetch job opportunity
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      sendErrorResponse(res, 404, "NOT_FOUND", "Job opportunity not found");
      return;
    }

    // Fetch resume
    const resumeToUse = resumeId || job.resumeId;
    let resumeContent: any = null;

    if (resumeToUse) {
      const resume = await prisma.resume.findUnique({
        where: { id: resumeToUse },
      });
      if (resume) {
        resumeContent = resume.content;
      }
    }

    if (!resumeContent) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Resume not found for this job opportunity",
        [
          {
            field: "resumeId",
            message: "Resume is required for quality analysis",
          },
        ]
      );
      return;
    }

    // Fetch cover letter
    // If coverLetterId is explicitly null, don't use job's cover letter (user selected "none")
    // If coverLetterId is undefined, fall back to job's cover letter
    const coverLetterToUse =
      coverLetterId === null ? null : coverLetterId || job.coverLetterId;
    let coverLetterContent: any = null;

    if (coverLetterToUse) {
      const coverLetter = await prisma.cover_letters.findUnique({
        where: { id: coverLetterToUse },
      });
      if (coverLetter) {
        coverLetterContent = coverLetter.content;
      }
    }

    // Fetch user profile for additional context
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: {
        workExperiences: {
          orderBy: { displayOrder: "asc" },
        },
        skills: {
          orderBy: { displayOrder: "asc" },
        },
      },
    });

    if (!userProfile) {
      sendErrorResponse(res, 404, "NOT_FOUND", "User profile not found");
      return;
    }

    // Prepare AI input
    const aiInput = {
      jobDescription: job.description || "",
      jobTitle: job.title,
      companyName: job.company,
      resumeContent,
      coverLetterContent: coverLetterContent || "No cover letter provided",
      userSkills: userProfile.skills.map((skill) => ({
        skillName: skill.skillName,
        proficiencyLevel: skill.proficiencyLevel || undefined,
      })),
      userExperience: userProfile.workExperiences.map((exp) => ({
        companyName: exp.companyName,
        positionTitle: exp.positionTitle,
        startDate: exp.startDate?.toISOString() || "",
        endDate: exp.endDate?.toISOString(),
        description: exp.description || "",
      })),
      jobRequirements: job.personalNotes || undefined,
    };

    // Call AI service
    const analysisResult = await aiService.analyzeApplicationQuality(aiInput);

    // Save or update analysis in database
    // First, check if there's an existing job_match_analysis record to update
    const existingAnalysis = await prisma.job_match_analysis.findFirst({
      where: {
        job_id: jobId,
        user_id: userId,
      },
      orderBy: {
        analysis_date: "desc",
      },
    });

    let savedAnalysis;

    if (existingAnalysis) {
      // Update existing record with quality scores
      savedAnalysis = await prisma.job_match_analysis.update({
        where: { id: existingAnalysis.id },
        data: {
          application_quality_score: analysisResult.applicationQualityScore,
          resume_quality_metrics: analysisResult.resumeQualityMetrics as any,
          cover_letter_quality_metrics:
            analysisResult.coverLetterQualityMetrics as any,
          alignment_metrics: analysisResult.alignmentMetrics as any,
          quality_flags: analysisResult.qualityFlags as any,
          quality_improvement_suggestions:
            analysisResult.improvementRecommendations as any,
          comparison_stats: analysisResult.comparisonStats as any,
          updated_at: new Date(),
        },
      });
    } else {
      // Create new record (this should rarely happen, usually job match analysis exists first)
      savedAnalysis = await prisma.job_match_analysis.create({
        data: {
          job_id: jobId,
          user_id: userId,
          overall_match_score: 0, // Placeholder, should be filled by job matching analysis
          category_scores: {},
          strengths: [],
          gaps: [],
          improvement_suggestions: [],
          matched_skills: [],
          missing_skills: [],
          application_quality_score: analysisResult.applicationQualityScore,
          resume_quality_metrics: analysisResult.resumeQualityMetrics as any,
          cover_letter_quality_metrics:
            analysisResult.coverLetterQualityMetrics as any,
          alignment_metrics: analysisResult.alignmentMetrics as any,
          quality_flags: analysisResult.qualityFlags as any,
          quality_improvement_suggestions:
            analysisResult.improvementRecommendations as any,
          comparison_stats: analysisResult.comparisonStats as any,
        },
      });
    }

    // Return result
    res.status(200).json({
      success: true,
      data: analysisResult,
      cached: false,
      analysisDate: savedAnalysis.updated_at || savedAnalysis.created_at,
    });
  } catch (error) {
    console.error("[Analyze Application Quality Error]", error);
    sendErrorResponse(
      res,
      500,
      "INTERNAL_ERROR",
      "Failed to analyze application quality"
    );
  }
};
