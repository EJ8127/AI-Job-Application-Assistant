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
  const clamped = Math.min(Math.max(numeric, MIN_WEIGHT_VALUE), MAX_WEIGHT_VALUE);
  return Math.round(clamped * 100) / 100;
};

const sanitizeCustomCriteria = (
  customCriteria?: Record<string, number>
): Record<string, number> | undefined => {
  if (!customCriteria) return undefined;
  const sanitizedEntries = Object.entries(customCriteria)
    .map(([key, value]) => [key.trim(), clampWeightValue(value)] as const)
    .filter(
      ([key, value]) =>
        Boolean(key) && value !== null
    )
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
      clampWeightValue(input.requirements) ?? DEFAULT_MATCH_WEIGHTS.requirements,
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
    merged.experience = clampWeightValue(source.experience) ?? merged.experience;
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

  if (
    merged.customCriteria &&
    !Object.keys(merged.customCriteria).length
  ) {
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
        .map(([key, value]) => [String(key), Math.round(value * 10000) / 10000])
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
    education: prefs.education_weight ? Number(prefs.education_weight) : undefined,
    requirements: prefs.requirements_weight
      ? Number(prefs.requirements_weight)
      : undefined,
    customCriteria: (prefs.custom_criteria as Record<string, number>) || undefined,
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
        location: `${userProfile.locationCity || ""}, ${userProfile.locationState || ""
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
        location: `${userProfile.locationCity || ""}, ${userProfile.locationState || ""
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

    const responseWeights =
      sanitized ?? { ...DEFAULT_MATCH_WEIGHTS, customCriteria: undefined };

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
        custom_criteria:
          sanitized.customCriteria ? (sanitized.customCriteria as Prisma.InputJsonValue) : Prisma.DbNull,
        created_at: new Date(),
        updated_at: new Date(),
      },
      update: {
        skills_weight: new Prisma.Decimal(sanitized.skills),
        experience_weight: new Prisma.Decimal(sanitized.experience),
        education_weight: new Prisma.Decimal(sanitized.education),
        requirements_weight: new Prisma.Decimal(sanitized.requirements),
        custom_criteria:
          sanitized.customCriteria ? (sanitized.customCriteria as Prisma.InputJsonValue) : Prisma.DbNull,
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
    const limit = Math.min(Math.max(parseInt(limitParam || "20", 10) || 20, 1), 100);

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
    const limit = Math.min(Math.max(parseInt(limitParam || "10", 10) || 10, 1), 100);
    const minScoreParam = req.query.minScore as string | undefined;
    const minScore = Math.max(parseInt(minScoreParam || "0", 10) || 0, 0);

    const jobWhere: Prisma.JobOpportunityWhereInput = {
      userId,
    };

    if (
      statusFilter !== "all" &&
      ["interested", "applied", "phone_screen", "interview", "offer", "rejected"].includes(
        statusFilter
      )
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
            weightsUsed: weights ? formatWeightsForResponse(weights) : undefined,
          };
        })
      )
    )
      .filter(Boolean)
      .sort(
        (a, b) =>
          (b as any).latestScore - (a as any).latestScore
      )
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
      orderBy: [
        { job_id: "asc" },
        { analysis_date: "desc" },
      ],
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
          (analysis.category_scores as Record<string, number>)?.requirements ?? ""
        ),
        escapeCsvField(strengths[0]?.description ?? ""),
        escapeCsvField(gaps[0]?.description ?? ""),
        escapeCsvField(
          weights
            ? JSON.stringify(formatWeightsForResponse(weights))
            : ""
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
          prioritizedLearningPath: cachedAnalysis.prioritized_learning_path as any,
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
        prioritized_learning_path: analysisResult.prioritizedLearningPath as any,
        overall_gap_score: analysisResult.overallGapScore,
        analysis_date: analysisDate,
      },
      update: {
        matched_skills: analysisResult.matchedSkills as any,
        missing_skills: analysisResult.missingSkills as any,
        weak_skills: analysisResult.weakSkills as any,
        learning_resources: analysisResult.learningResources as any,
        prioritized_learning_path: analysisResult.prioritizedLearningPath as any,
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
      const researchDate = new Date((cachedInsights.updated_at ?? cachedInsights.created_at) as Date);
      if (researchDate >= cacheExpiryDate) {
        // Cache is fresh, return cached result
        const cachedData = {
          companyName: cachedInsights.company_name,
          jobTitle: cachedInsights.job_title,
          interviewProcess: cachedInsights.interview_process as any,
          commonQuestions: cachedInsights.common_questions as any,
          interviewerInformation: cachedInsights.interviewer_information as any,
          companySpecificInsights: cachedInsights.company_specific_insights as any,
          preparationRecommendations: cachedInsights.preparation_recommendations as any,
          researchDate: cachedInsights.research_date.toISOString().split('T')[0],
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
        company_specific_insights: insightsResult.companySpecificInsights as any,
        preparation_recommendations: insightsResult.preparationRecommendations as any,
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
        company_specific_insights: insightsResult.companySpecificInsights as any,
        preparation_recommendations: insightsResult.preparationRecommendations as any,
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
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Task index is required", [
        { field: "taskIndex", message: "Task index is required" },
      ]);
      return;
    }

    if (typeof completed !== "boolean") {
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Completed must be a boolean", [
        { field: "completed", message: "Completed must be a boolean" },
      ]);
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

    if (!prepRecs?.preparationChecklist || !Array.isArray(prepRecs.preparationChecklist)) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "No checklist items found"
      );
      return;
    }

    if (taskIndex < 0 || taskIndex >= prepRecs.preparationChecklist.length) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Invalid task index"
      );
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
      sendErrorResponse(res, 400, "VALIDATION_ERROR", "Updates must be an array", [
        { field: "updates", message: "Updates must be an array" },
      ]);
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

    if (!prepRecs?.preparationChecklist || !Array.isArray(prepRecs.preparationChecklist)) {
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
        weakSkillsCount: Array.isArray(h.weak_skills) ? (h.weak_skills as any[]).length : 0,
      })),
      progressMetrics: history.length > 0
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
    const missingSkillsMap = new Map<string, { count: number; importance: string[] }>();
    const weakSkillsMap = new Map<string, { count: number; priority: string[] }>();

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
            if (skill.importance && !existing.importance.includes(skill.importance)) {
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

    if (!url || typeof url !== 'string') {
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
    const { question, questionCategory, response, jobTitle, companyName } = req.body;

    if (!question || !questionCategory || !response) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const result = await aiService.analyzeInterviewResponse({
      question,
      questionCategory,
      response,
      jobTitle,
      companyName
    });

    return res.json({ success: true, data: result });
  } catch (error) {
    console.error("[Interview Analysis Controller Error]", error);
    return res.status(500).json({ error: "Failed to analyze interview response" });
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
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "User profile not found"
      );
      return;
    }

    const fullName = [userProfile.firstName, userProfile.lastName].filter(Boolean).join(' ') || undefined;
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
        location: userProfile.locationCity && userProfile.locationState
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
    const { jobTitle, companyName, jobDescription, insightsData, numberOfQuestions } = req.body;

    if (!jobTitle || !companyName) {
      sendErrorResponse(
        res,
        400,
        "VALIDATION_ERROR",
        "Job title and company name are required",
        [
          { field: "jobTitle", message: "Job title is required" },
          { field: "companyName", message: "Company name is required" }
        ]
      );
      return;
    }

    console.log(`[Mock Interview] Generating questions for ${jobTitle} at ${companyName}`);

    const questions = await aiService.generateMockInterviewQuestions({
      jobTitle,
      companyName,
      jobDescription,
      insightsData,
      numberOfQuestions: numberOfQuestions || 5
    });

    res.status(200).json({
      success: true,
      data: { questions }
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
      companyName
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
          { field: "companyName", message: "Company name is required" }
        ]
      );
      return;
    }

    console.log(`[Mock Interview] Evaluating response for question: ${question.substring(0, 50)}...`);

    const feedback = await aiService.evaluateMockInterviewResponse({
      question,
      category,
      difficulty: difficulty || 'medium',
      expectedPoints,
      userResponse,
      jobTitle,
      companyName
    });

    res.status(200).json({
      success: true,
      data: { feedback }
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
          { field: "responses", message: "Responses array is required" }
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

    console.log(`[Mock Interview] Generating summary for ${responses.length} responses`);

    const summary = await aiService.generateMockInterviewSummary({
      jobTitle,
      companyName,
      responses
    });

    res.status(200).json({
      success: true,
      data: { summary }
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
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "User profile not found"
      );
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
          orderBy: { startDate: 'desc' },
        },
        skills: true,
        education: true,
      },
    });

    if (!userProfile) {
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "User profile not found"
      );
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
        workExperiences: userProfile.workExperiences.map(exp => ({
          companyName: exp.companyName,
          positionTitle: exp.positionTitle,
          description: exp.description || undefined,
        })),
        skills: userProfile.skills.map(s => ({
          skillName: s.skillName,
        })),
        education: userProfile.education
          .filter(edu => edu.degreeType !== null)
          .map(edu => ({
            institutionName: edu.institutionName,
            degreeType: edu.degreeType!,
            major: edu.major || undefined,
          })),
      },
    };

    const result = await aiService.generateLinkedInOptimization(optimizationInput);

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
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "User profile not found"
      );
      return;
    }

    const strategyInput: NetworkingStrategyInput = {
      ...input,
      userProfile: {
        industry: userProfile.industry || undefined,
        headline: userProfile.headline || undefined,
        skills: userProfile.skills.map(s => ({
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
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "User profile not found"
      );
      return;
    }

    const strategyInput: ContentSharingStrategyInput = {
      ...input,
      userProfile: {
        industry: userProfile.industry || undefined,
        headline: userProfile.headline || undefined,
        skills: userProfile.skills.map(s => ({
          skillName: s.skillName,
        })),
      },
    };

    const result = await aiService.generateContentSharingStrategy(strategyInput);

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

    if (!input.campaignName || !input.targetCompanies || !input.targetRoles || !input.goals || !input.timeline) {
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
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "User profile not found"
      );
      return;
    }

    const campaignInput: NetworkingCampaignInput = {
      ...input,
      userProfile: {
        industry: userProfile.industry || undefined,
        headline: userProfile.headline || undefined,
        skills: userProfile.skills.map(s => ({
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
    const { contactId, contactName, contactCompany, contactJobTitle, relationshipStrength, userGoals } = req.body;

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
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "User profile not found"
      );
      return;
    }

    const userFullName = [userProfile.firstName, userProfile.lastName].filter(Boolean).join(' ') || userProfile.preferredName || 'User';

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
    const { contactId, contactName, contactCompany, contactJobTitle, contactIndustry, userGoals, topicsToDiscuss } = req.body;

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
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "User profile not found"
      );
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
    console.error("[Generate Informational Interview Preparation Error]", error);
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
    const { contactId, contactName, interviewDate, keyInsights, nextSteps } = req.body;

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
      sendErrorResponse(
        res,
        404,
        "NOT_FOUND",
        "User profile not found"
      );
      return;
    }

    const userFullName = [userProfile.firstName, userProfile.lastName].filter(Boolean).join(' ') || userProfile.preferredName || 'User';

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
          orderBy: { timestamp: 'asc' }
        }
      }
    });


    // Calculate key metrics
    const totalInterviews = jobs.filter(job => 
      job.applicationHistory.some(h => 
          h.status === 'interview' 
      )
    ).length;
    console.log(`[Interview Analytics] Total Interviews: ${totalInterviews}`);

    const totalOffers = jobs.filter(job => job.currentStatus === 'offer').length;
    const successRate = totalInterviews > 0 
      ? Math.round((totalOffers / totalInterviews) * 100 * 10) / 10 
      : 0;

    // Build context for AI analysis
    const analyticsContext = {
      totalJobs: jobs.length,
      totalInterviews,
      totalOffers,
      successRate,
      industries: [...new Set(jobs.map(j => j.industry).filter(Boolean))],
      jobTypes: [...new Set(jobs.map(j => j.jobType).filter(Boolean))],
      recentTrend: jobs.length > 0 ? 'improving' : 'stable'
    };

    // Try AI service, fall back to rule-based insights on error
    let aiInsights: AnalyticsInsights;
    try {
      aiInsights = await aiService.generateInterviewAnalyticsInsights(analyticsContext);
    } catch (error) {
      console.error("[Interview Analytics] AI generation failed, using fallback:", error);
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
          topPerformers
        }
      }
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
const generateFallbackInsights = (context: AnalyticsContext): AnalyticsInsights => {
  const strengths: Array<{ area: string; evidence: string }> = [];
  const improvements: Array<{ area: string; suggestion: string; priority: 'high' | 'medium' | 'low' }> = [];
  const optimalStrategies: Array<{ strategy: string; reasoning: string }> = [];

  // Analyze success rate
  if (context.successRate >= 40) {
    strengths.push({
      area: 'Strong Interview Performance',
      evidence: `Your ${context.successRate}% interview-to-offer conversion rate is above the industry average of 25%.`
    });
  } else if (context.successRate < 25 && context.totalInterviews >= 3) {
    improvements.push({
      area: 'Interview Conversion Rate',
      suggestion: 'Focus on improving interview performance through mock interviews and behavioral question practice.',
      priority: 'high'
    });
  }

  // Application volume
  if (context.totalJobs >= 20) {
    strengths.push({
      area: 'Application Volume',
      evidence: `You've tracked ${context.totalJobs} opportunities, showing strong dedication to your job search.`
    });
  } else if (context.totalJobs < 10) {
    improvements.push({
      area: 'Application Volume',
      suggestion: 'Consider increasing your application volume to create more interview opportunities.',
      priority: 'medium'
    });
  }

  // Industry focus
  if (context.industries.length === 1) {
    optimalStrategies.push({
      strategy: 'Maintain focused industry targeting',
      reasoning: `Focusing on ${context.industries[0]} allows you to develop deep industry knowledge and tailor your approach.`
    });
  } else if (context.industries.length > 5) {
    improvements.push({
      area: 'Industry Focus',
      suggestion: 'Consider narrowing your focus to 2-3 target industries for more tailored applications.',
      priority: 'medium'
    });
  }

  // Interview practice
  if (context.totalInterviews < 5) {
    improvements.push({
      area: 'Interview Experience',
      suggestion: 'Gain more interview experience by applying to practice roles and conducting mock interviews.',
      priority: 'low'
    });
  }

  // Strategy based on trend
  if (context.recentTrend === 'improving') {
    optimalStrategies.push({
      strategy: 'Continue current approach',
      reasoning: 'Your recent trend shows improvement. Maintain your current preparation strategies and application methods.'
    });
  }

  // Default strategies if none added
  if (optimalStrategies.length === 0) {
    optimalStrategies.push({
      strategy: 'Focus on quality over quantity',
      reasoning: 'Tailor each application carefully to increase interview conversion rates rather than mass applying.'
    });
  }

  // Default improvements if none added
  if (improvements.length === 0) {
    improvements.push({
      area: 'Interview Preparation',
      suggestion: 'Practice common interview questions and research companies thoroughly before interviews.',
      priority: 'medium'
    });
  }

  // Default strengths if none added
  if (strengths.length === 0) {
    strengths.push({
      area: 'Active Job Search',
      evidence: `You're actively tracking ${context.totalJobs} opportunities and ${context.totalInterviews} interviews.`
    });
  }

  return {
    strengths,
    improvements,
    optimalStrategies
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
          orderBy: { timestamp: 'asc' }
        }
      }
    });

    // Initialize counters
    const funnel = {
      interested: 0,
      applied: 0,
      phoneScreen: 0,
      interview: 0,
      offer: 0,
      rejected: 0
    };

    let totalTimeToOffer = 0;
    let offerCount = 0;
    let activeInterviews = 0;
    const totalInterviews = jobs.filter(job => 
      job.applicationHistory.some(h => 
          h.status === 'interview' 
      )
    ).length;

    // Process each job
    jobs.forEach(job => {
      const currentStatus = job.currentStatus;
      
      // Count stages reached
      if (currentStatus === 'interested') {
        funnel.interested++;
      }
      if (currentStatus === 'applied' ) {
        funnel.applied++;
      }
      if (currentStatus === 'phone_screen') {
        funnel.phoneScreen++;
      }
      if (currentStatus === 'interview') {
        funnel.interview++;
      }
      if (currentStatus === 'offer') {
        funnel.offer++;
        
        // Calculate time to offer
        const interestedEntry = job.applicationHistory.find(h => h.status === 'interested');
        const offerEntry = job.applicationHistory.find(h => h.status === 'offer');
        if (interestedEntry && offerEntry) {
          const daysDiff = Math.floor(
            (new Date(offerEntry.timestamp).getTime() - new Date(interestedEntry.timestamp).getTime()) 
            / (1000 * 60 * 60 * 24)
          );
          totalTimeToOffer += daysDiff;
          offerCount++;
        }
      }
      if (currentStatus === 'rejected') {
        funnel.rejected++;
      }

      // Count active interviews
      if (currentStatus === 'interview' || currentStatus === 'phone_screen') {
        activeInterviews++;
      }
    });

    const averageTimeToOffer = offerCount > 0 
      ? Math.round(totalTimeToOffer / offerCount) 
      : 0;

    res.status(200).json({
      success: true,
      data: {
        totalJobs: jobs.length,
        conversionFunnel: funnel,
        averageTimeToOffer,
        activeInterviews,
        totalInterviews
      }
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

    const timeframe = (req.query.timeframe as string) || '6m';
    
    // Calculate date range
    const now = new Date();
    let startDate = new Date();
    switch (timeframe) {
      case '3m':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case '6m':
        startDate.setMonth(now.getMonth() - 6);
        break;
      case '1y':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      case 'all':
        startDate = new Date('2000-01-01');
        break;
    }

    // Fetch jobs within timeframe
    const jobs = await prisma.jobOpportunity.findMany({
      where: {
        userId,
        createdAt: {
          gte: startDate
        }
      },
      include: {
        applicationHistory: {
          orderBy: { timestamp: 'asc' }
        }
      }
    });

    // Group by month
    const monthlyData = new Map<string, {
      applied: number;
      interviews: number;
      offers: number;
    }>();

    jobs.forEach(job => {
      const month = new Date(job.createdAt).toISOString().slice(0, 7); // YYYY-MM
      
      if (!monthlyData.has(month)) {
        monthlyData.set(month, { applied: 0, interviews: 0, offers: 0 });
      }
      
      const data = monthlyData.get(month)!;
      
      // Count applied
      if (job.applicationHistory.some(h => 
        ['applied', 'phone_screen', 'interview', 'offer'].includes(h.status)
      )) {
        data.applied++;
      }
      
      // Count interviews
      if (job.applicationHistory.some(h => 
        ['interview', 'offer'].includes(h.status)
      )) {
        data.interviews++;
      }
      
      // Count offers
      if (job.currentStatus === 'offer') {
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
        successRate: data.interviews > 0 
          ? Math.round((data.offers / data.interviews) * 100) 
          : 0
      }))
      .sort((a, b) => a.period.localeCompare(b.period));

    // Industry performance
    const industryMap = new Map<string, {
      interviews: number;
      offers: number;
    }>();

    jobs.forEach(job => {
      const industry = job.industry || 'Other';
      
      if (!industryMap.has(industry)) {
        industryMap.set(industry, { interviews: 0, offers: 0 });
      }
      
      const data = industryMap.get(industry)!;
      
      if (job.applicationHistory.some(h => 
        ['interview', 'offer'].includes(h.status)
      )) {
        data.interviews++;
      }
      
      if (job.currentStatus === 'offer') {
        data.offers++;
      }
    });

    const industryPerformance = Array.from(industryMap.entries())
      .map(([industry, data]) => ({
        industry,
        interviews: data.interviews,
        offers: data.offers,
        successRate: data.interviews > 0 
          ? Math.round((data.offers / data.interviews) * 100) 
          : 0
      }))
      .filter(item => item.interviews > 0)
      .sort((a, b) => b.successRate - a.successRate);

    // Calculate improvement trend
    let improvementTrend: 'improving' | 'stable' | 'declining' = 'stable';
    if (timeSeriesData.length >= 2) {
      const recentRates = timeSeriesData.slice(-3).map(d => d.successRate);
      const earlierRates = timeSeriesData.slice(0, 3).map(d => d.successRate);
      
      const recentAvg = recentRates.reduce((a, b) => a + b, 0) / recentRates.length;
      const earlierAvg = earlierRates.reduce((a, b) => a + b, 0) / earlierRates.length;
      
      if (recentAvg > earlierAvg + 10) {
        improvementTrend = 'improving';
      } else if (recentAvg < earlierAvg - 10) {
        improvementTrend = 'declining';
      }
    }

    res.status(200).json({
      success: true,
      data: {
        timeSeriesData,
        industryPerformance,
        improvementTrend
      }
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
          orderBy: { timestamp: 'asc' }
        }
      }
    });

    // Get interview insights for jobs that have them
    const jobIds = jobs.map(j => j.id);
    const insights = await prisma.interviews.findMany({
      where: {
        job_id: { in: jobIds }
      }
    });

    console.log('insights:', insights);

    // Map insights to jobs
    const insightsMap = new Map(insights.map(i => [i.job_id, i]));

    // Analyze by format
    const formatMap = new Map<string, {
      total: number;
      successful: number;
      totalDaysToDecision: number;
      decisionCount: number;
    }>();

    jobs.forEach(job => {
      const insight = insightsMap.get(job.id);
      
      // Determine format from insights or default
    
      // Use most common format or first one
      const format = insight?.interview_type || 'unknown';
      console.log(`Job ${job.id} format:`, format);
      
      // Only count jobs that reached interview stage
      const hasInterview = job.applicationHistory.some(h => 
        ['interview', 'offer', 'rejected'].includes(h.status)
      );
      
      if (!hasInterview) return;

      if (!formatMap.has(format)) {
        formatMap.set(format, {
          total: 0,
          successful: 0,
          totalDaysToDecision: 0,
          decisionCount: 0
        });
      }

      const data = formatMap.get(format)!;
      data.total++;

      if (job.currentStatus === 'offer') {
        data.successful++;
      }

      // Calculate time to decision (from interview to final status)
      const interviewEntry = job.applicationHistory.find(h => h.status === 'interview');
      const finalEntry = job.applicationHistory[job.applicationHistory.length - 1];
      
      if (interviewEntry && finalEntry && ['offer', 'rejected'].includes(finalEntry.status)) {
        const daysDiff = Math.floor(
          (new Date(finalEntry.timestamp).getTime() - new Date(interviewEntry.timestamp).getTime()) 
          / (1000 * 60 * 60 * 24)
        );
        data.totalDaysToDecision += daysDiff;
        data.decisionCount++;
      }
    });

    const formatBreakdown = Array.from(formatMap.entries())
      .map(([format, data]) => ({
        format: format as 'phone' | 'in-person' | 'onsite' | 'hybrid',
        total: data.total,
        successful: data.successful,
        successRate: data.total > 0 
          ? Math.round((data.successful / data.total) * 100 * 10) / 10 
          : 0,
        avgTimeToDecision: data.decisionCount > 0 
          ? Math.round(data.totalDaysToDecision / data.decisionCount) 
          : 0
      }))
      .filter(item => item.format !== 'unknown' && item.total > 0);

    // Analyze by company type (derived from industry or estimated from company name)
    const companyTypeMap = new Map<string, {
      interviews: number;
      offers: number;
    }>();

    jobs.forEach(job => {
      const hasInterview = job.applicationHistory.some(h => 
        ['interview', 'offer'].includes(h.status)
      );
      
      if (!hasInterview) return;

      const companyType = job.industry?.toLowerCase() || '';


      if (!companyTypeMap.has(companyType)) {
        companyTypeMap.set(companyType, { interviews: 0, offers: 0 });
      }

      const data = companyTypeMap.get(companyType)!;
      data.interviews++;

      if (job.currentStatus === 'offer') {
        data.offers++;
      }
    });

    const companyTypeAnalysis = Array.from(companyTypeMap.entries())
      .map(([companyType, data]) => ({
        companyType,
        interviews: data.interviews,
        offers: data.offers,
        successRate: data.interviews > 0 
          ? Math.round((data.offers / data.interviews) * 100 * 10) / 10 
          : 0
      }))
      .sort((a, b) => b.successRate - a.successRate);

    res.status(200).json({
      success: true,
      data: {
        formatBreakdown,
        companyTypeAnalysis
      }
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
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'Authentication required');
      return;
    }

    if (!jobId) {
      sendErrorResponse(res, 400, 'VALIDATION_ERROR', 'Job ID is required', [
        { field: 'jobId', message: 'Job ID is required' },
      ]);
      return;
    }

    if (!type || !['thank_you', 'status_inquiry', 'feedback_request'].includes(type)) {
      sendErrorResponse(res, 400, 'VALIDATION_ERROR', 'Valid email type is required', [
        { field: 'type', message: 'Type must be thank_you, status_inquiry, or feedback_request' },
      ]);
      return;
    }

    if (!conversationReferences || conversationReferences.trim().length < 10) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Conversation references are required and must be at least 10 characters',
        [{ field: 'conversationReferences', message: 'Please provide meaningful conversation references' }]
      );
      return;
    }

    // Verify job belongs to user
    const job = await prisma.jobOpportunity.findUnique({
      where: { id: jobId },
      select: { userId: true },
    });

    if (!job) {
      sendErrorResponse(res, 404, 'NOT_FOUND', 'Job opportunity not found');
      return;
    }

    if (job.userId !== userId) {
      sendErrorResponse(
        res,
        403,
        'FORBIDDEN',
        'Not authorized to access this job'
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
    console.error('[Generate Follow-Up Email Error]', error);
    sendErrorResponse(
      res,
      500,
      'INTERNAL_ERROR',
      error.message || 'Failed to generate follow-up email'
    );
  }
};

/**
 * Research market salary data for a role
 * POST /api/salary-negotiation/market-research
 */
export const researchMarketSalary = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'Authentication required');
      return;
    }

    const {
      roleTitle,
      location,
      yearsOfExperience,
      companySize,
      industry,
      skills,
    } = req.body as SalaryResearchInput;

    // Validation
    if (!roleTitle || !roleTitle.trim()) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Role title is required',
        [{ field: 'roleTitle', message: 'Role title is required' }]
      );
      return;
    }

    if (!location || !location.trim()) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Location is required',
        [{ field: 'location', message: 'Location is required' }]
      );
      return;
    }

    if (
      yearsOfExperience === undefined ||
      yearsOfExperience === null ||
      yearsOfExperience < 0
    ) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Years of experience is required',
        [{ field: 'yearsOfExperience', message: 'Valid years of experience is required' }]
      );
      return;
    }

    console.log(`[Salary Research] Researching: ${roleTitle} in ${location}`);

    const marketData = await aiService.researchMarketSalary({
      roleTitle,
      location,
      yearsOfExperience,
      companySize,
      industry,
      skills,
    });

    res.status(200).json({
      success: true,
      data: marketData,
    });
  } catch (error: any) {
    console.error('[Research Market Salary Error]', error);
    sendErrorResponse(
      res,
      500,
      'INTERNAL_ERROR',
      error.message || 'Failed to research market salary data'
    );
  }
};

/**
 * Generate negotiation talking points and scripts
 * POST /api/salary-negotiation/talking-points
 */
export const generateNegotiationPoints = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'Authentication required');
      return;
    }

    const {
      roleTitle,
      companyName,
      yearsOfExperience,
      keyAchievements,
      technicalSkills,
      targetSalary,
      currentOffer,
      marketData,
    } = req.body as NegotiationPointsInput;

    // Validation
    if (!roleTitle || !roleTitle.trim()) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Role title is required',
        [{ field: 'roleTitle', message: 'Role title is required' }]
      );
      return;
    }

    if (!companyName || !companyName.trim()) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Company name is required',
        [{ field: 'companyName', message: 'Company name is required' }]
      );
      return;
    }

    if (
      yearsOfExperience === undefined ||
      yearsOfExperience === null ||
      yearsOfExperience < 0
    ) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Years of experience is required',
        [{ field: 'yearsOfExperience', message: 'Valid years of experience is required' }]
      );
      return;
    }

    if (!keyAchievements || keyAchievements.length === 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'At least one key achievement is required',
        [{ field: 'keyAchievements', message: 'Key achievements are required' }]
      );
      return;
    }

    if (!technicalSkills || technicalSkills.length === 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'At least one technical skill is required',
        [{ field: 'technicalSkills', message: 'Technical skills are required' }]
      );
      return;
    }

    console.log(`[Negotiation Points] Generating for: ${roleTitle} at ${companyName}`);

    const talkingPoints = await aiService.generateNegotiationPoints({
      roleTitle,
      companyName,
      yearsOfExperience,
      keyAchievements,
      technicalSkills,
      targetSalary,
      currentOffer,
      marketData,
    });

    res.status(200).json({
      success: true,
      data: talkingPoints,
    });
  } catch (error: any) {
    console.error('[Generate Negotiation Points Error]', error);
    sendErrorResponse(
      res,
      500,
      'INTERNAL_ERROR',
      error.message || 'Failed to generate negotiation points'
    );
  }
};

/**
 * Evaluate and compare compensation offers
 * POST /api/salary-negotiation/evaluate-offers
 */
export const evaluateCompensation = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'Authentication required');
      return;
    }

    const { offers, priorities } = req.body as CompensationEvaluationInput;

    // Validation
    if (!offers || offers.length === 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'At least one offer is required',
        [{ field: 'offers', message: 'Offers are required' }]
      );
      return;
    }

    // Validate each offer has required fields
    for (let i = 0; i < offers.length; i++) {
      const offer = offers[i];
      if (!offer.company || !offer.company.trim()) {
        sendErrorResponse(
          res,
          400,
          'VALIDATION_ERROR',
          `Company name is required for offer ${i + 1}`,
          [{ field: `offers[${i}].company`, message: 'Company name is required' }]
        );
        return;
      }
      if (!offer.baseSalary || offer.baseSalary <= 0) {
        sendErrorResponse(
          res,
          400,
          'VALIDATION_ERROR',
          `Valid base salary is required for offer ${i + 1}`,
          [{ field: `offers[${i}].baseSalary`, message: 'Base salary is required' }]
        );
        return;
      }
    }

    console.log(`[Compensation Evaluation] Evaluating ${offers.length} offers`);

    const evaluation = await aiService.evaluateCompensation({
      offers,
      priorities,
    });

    res.status(200).json({
      success: true,
      data: evaluation,
    });
  } catch (error: any) {
    console.error('[Evaluate Compensation Error]', error);
    sendErrorResponse(
      res,
      500,
      'INTERNAL_ERROR',
      error.message || 'Failed to evaluate compensation offers'
    );
  }
};

/**
 * Generate counteroffer strategy
 * POST /api/salary-negotiation/counter-offer
 */
export const generateCounterOffer = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      sendErrorResponse(res, 401, 'UNAUTHORIZED', 'Authentication required');
      return;
    }

    const {
      currentOffer,
      targetSalary,
      marketData,
      justification,
    } = req.body as CounterOfferInput;

    // Validation
    if (!currentOffer || !currentOffer.baseSalary) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Current offer with base salary is required',
        [{ field: 'currentOffer', message: 'Current offer is required' }]
      );
      return;
    }

    if (!targetSalary || targetSalary <= 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Target salary is required',
        [{ field: 'targetSalary', message: 'Valid target salary is required' }]
      );
      return;
    }

    if (!marketData) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'Market data is required',
        [{ field: 'marketData', message: 'Market data is required for counteroffer' }]
      );
      return;
    }

    if (!justification || justification.length === 0) {
      sendErrorResponse(
        res,
        400,
        'VALIDATION_ERROR',
        'At least one justification point is required',
        [{ field: 'justification', message: 'Justification points are required' }]
      );
      return;
    }

    console.log(`[Counter Offer] Generating strategy for target: $${targetSalary.toLocaleString()}`);

    const strategy = await aiService.generateCounterOffer({
      currentOffer,
      targetSalary,
      marketData,
      justification,
    });

    res.status(200).json({
      success: true,
      data: strategy,
    });
  } catch (error: any) {
    console.error('[Generate Counter Offer Error]', error);
    sendErrorResponse(
      res,
      500,
      'INTERNAL_ERROR',
      error.message || 'Failed to generate counteroffer strategy'
    );
  }
};