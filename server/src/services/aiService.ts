// services/aiService.ts
import { GeminiProvider } from "./llm/providers/gemini";
import {
  ResumeInput,
  CoverLetterInput,
  TailoredResume,
  GeneratedCoverLetter,
  AnalyticsContext,
  AnalyticsInsights,
  interviewAnalyticsSchema,
  FollowUpEmailType,
  FollowUpEmailOutput,
  FollowUpEmailInput,
  SalaryResearchInput,
  MarketSalaryData,
  NegotiationPointsInput,
  NegotiationTalkingPoints,
  CompensationEvaluationInput,
  CompensationEvaluation,
  CounterOfferInput,
  CounterOfferStrategy,
  OfferComparisonInput,
  OfferComparisonResult,
} from "../types/ai.types";
import {
  LinkedInMessageInput,
  LinkedInMessageOutput,
  LinkedInProfileOptimizationInput,
  LinkedInProfileOptimizationOutput,
  NetworkingStrategyInput,
  NetworkingStrategyOutput,
  ContentSharingStrategyInput,
  ContentSharingStrategyOutput,
  NetworkingCampaignInput,
  NetworkingCampaignOutput,
} from "../types/linkedin.types";
import {
  buildResumeTailoringPrompt,
  resumeSystemPrompt,
} from "./llm/prompts/resume.prompts";
import {
  buildCoverLetterPrompt,
  coverLetterSystemPrompt,
} from "./llm/prompts/coverLetter.prompts";
import {
  buildResumeParsingPrompt,
  resumeParserSystemPrompt,
} from "./llm/prompts/resumeParser.prompts";
import { resumeSchema } from "./llm/schemas/resume.schema";
import { coverLetterSchema } from "./llm/schemas/coverLetter.schema";
import { resumeParserSchema } from "./llm/schemas/resumeParser.schema";
import {
  linkedinMessageSchema,
  linkedinOptimizationSchema,
  networkingStrategySchema,
  contentSharingStrategySchema,
  networkingCampaignSchema,
} from "./llm/schemas/linkedin.schema";
import {
  outreachSchema,
  preparationSchema,
  followUpSchema,
} from "./llm/schemas/informationalInterview.schema";
import {
  cleanHtmlForExtraction,
  generateJobExtractionPrompt,
  validateExtractedData,
} from "./llm/prompts/url.prompts";
import { mockInterviewPrompts } from "./llm/prompts/mockInterview.prompts";
import {
  buildLinkedInMessagePrompt,
  linkedinMessageSystemPrompt,
  buildLinkedInOptimizationPrompt,
  linkedinOptimizationSystemPrompt,
  buildNetworkingStrategyPrompt,
  networkingStrategySystemPrompt,
  buildContentSharingStrategyPrompt,
  contentSharingSystemPrompt,
  buildNetworkingCampaignPrompt,
  networkingCampaignSystemPrompt,
} from "./llm/prompts/linkedin.prompts";
import {
  buildOutreachPrompt,
  outreachSystemPrompt,
  buildPreparationPrompt,
  preparationSystemPrompt,
  buildFollowUpPrompt,
  followUpSystemPrompt,
} from "./llm/prompts/informationalInterview.prompts";
import {
  CompanyResearchInput,
  CompanyResearchResult,
} from "../types/company.types";
import {
  CareerPathSimulationInput,
  CareerPathSimulationResult,
  UserProfileContext,
} from "../types/careerPath.types";
import {
  CompanyNewsInput,
  CompanyNewsOutput,
  JobMatchingInput,
  JobMatchingOutput,
  SkillsGapInput,
  SkillsGapOutput,
  InterviewInsightsInput,
  InterviewInsightsOutput,
  ApplicationQualityInput,
  ApplicationQualityOutput,
} from "../types/ai.types";
import {
  buildCompanyResearchPrompt,
  companyResearchSystemPrompt,
  buildCompanyNewsPrompt,
  companyNewsSystemPrompt,
} from "./llm/prompts/company.prompts";
import { companyResearchSchema } from "./llm/schemas/company.schema";
import { companyNewsSchema } from "./llm/schemas/companyNews.schema";
import {
  buildJobMatchingPrompt,
  jobMatchingSystemPrompt,
} from "./llm/prompts/jobMatching.prompts";
import { jobMatchingSchema } from "./llm/schemas/jobMatching.schema";
import {
  buildSkillsGapPrompt,
  skillsGapSystemPrompt,
} from "./llm/prompts/skillsGap.prompts";
import { skillsGapSchema } from "./llm/schemas/skillsGap.schema";
import {
  buildInterviewAnalyticsPrompt,
  buildInterviewInsightsPrompt,
  interviewInsightsSystemPrompt,
} from "./llm/prompts/interviewInsights.prompts";
import { interviewInsightsSchema } from "./llm/schemas/interviewInsights.schema";
import {
  buildApplicationQualityPrompt,
  applicationQualitySystemPrompt,
} from "./llm/prompts/applicationQuality.prompts";
import { applicationQualitySchema } from "./llm/schemas/applicationQuality.schema";
import { buildAnalysisPrompt } from "./llm/prompts/interviewPrep.prompts";
import {
  buildReferralTemplatePrompt,
  referralTemplateSystemPrompt,
} from "./llm/prompts/referralTemplate.prompts";
import { referralTemplateSchema } from "./llm/schemas/referralTemplate.schema";
import {
  ReferralTemplateInput,
  ReferralTemplateOutput,
} from "../types/ai.types";
import {
  buildOfferComparisonPrompt,
  offerComparisonSystemPrompt,
} from "./llm/prompts/salaryNegotiation.prompts";
import { prisma } from "../db";

interface GenerateQuestionsInput {
  jobTitle: string;
  companyName: string;
  jobDescription?: string;
  insightsData?: any;
  numberOfQuestions?: number;
}

interface InterviewQuestion {
  id: string;
  question: string;
  category: "technical" | "behavioral" | "cultural" | "situational";
  difficulty: "easy" | "medium" | "hard";
  expectedPoints?: string[];
}

interface EvaluateResponseInput {
  question: string;
  category: string;
  difficulty: string;
  expectedPoints?: string[];
  userResponse: string;
  jobTitle: string;
  companyName: string;
}

interface ResponseFeedback {
  strengths: string[];
  improvements: string[];
  score: number;
  detailedFeedback: string;
}

interface GenerateSummaryInput {
  jobTitle: string;
  companyName: string;
  responses: Array<{
    question: string;
    category: string;
    response: string;
    feedback: ResponseFeedback;
  }>;
}

interface PerformanceSummary {
  overallScore: number;
  categoryScores: {
    technical?: number;
    behavioral?: number;
    cultural?: number;
    situational?: number;
  };
  strengths: string[];
  areasForImprovement: string[];
  confidenceTips: string[];
  readinessLevel: "needs-practice" | "good" | "excellent";
  detailedAnalysis: string;
}

export class AIService {
  private llmProvider: GeminiProvider;

  constructor() {
    this.llmProvider = new GeminiProvider();
  }

  async generateTailoredResume(input: ResumeInput): Promise<TailoredResume> {
    try {
      const prompt = buildResumeTailoringPrompt(input);

      const response = await this.llmProvider.generate<TailoredResume>({
        prompt,
        systemPrompt: resumeSystemPrompt,
        jsonSchema: resumeSchema,
        temperature: 0.7,
        maxTokens: 3000,
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Resume Generation Error]", error);
      throw new Error("Failed to generate tailored resume");
    }
  }

  async generateCoverLetter(
    input: CoverLetterInput
  ): Promise<GeneratedCoverLetter> {
    try {
      const prompt = buildCoverLetterPrompt(input);

      const response = await this.llmProvider.generate<GeneratedCoverLetter>({
        prompt,
        systemPrompt: coverLetterSystemPrompt,
        jsonSchema: coverLetterSchema,
        temperature: 0.8,
        maxTokens: 2000,
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Cover Letter Generation Error]", error);
      throw new Error("Failed to generate cover letter");
    }
  }

  async parseResume(resumeText: string): Promise<any> {
    try {
      const prompt = buildResumeParsingPrompt(resumeText);

      const response = await this.llmProvider.generate<any>({
        prompt,
        systemPrompt: resumeParserSystemPrompt,
        jsonSchema: resumeParserSchema,
        temperature: 0.3,
        maxTokens: 2500,
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Resume Parsing Error]", error);
      throw new Error("Failed to parse resume");
    }
  }

  /**
   * Research company information
   */
  async researchCompany(
    input: CompanyResearchInput
  ): Promise<CompanyResearchResult> {
    try {
      const prompt = `Research "${input.companyName}". Match ticket requirements exactly.

CRITICAL: companySize field MUST be 50 characters or less. Provide ONLY the size value (e.g., "10,000+", "Enterprise", "Mid-size", "500-1000"). Do NOT repeat words like "employees" - just provide the size number/description.

For all other fields, provide comprehensive but concise information:
- Text fields: 2-3 sentences (100-150 words) - provide useful detail
- Leadership array: 3-5 key executives with names and titles
- Products/services array: 5-8 main products or services
- Be informative and helpful for job applicants

Required fields per ticket:
1. Basic info: size (50 chars max!), industry, headquarters location
2. Mission/values: core mission and values (2-3 sentences)
3. Recent news: recent news items and achievements (include in description, 2-3 sentences)
4. Leadership: key executives with titles (3-5 entries)
5. Products/services: main offerings (5-8 items)
6. Competitive position: market position and differentiators (2-3 sentences)
7. Social media: LinkedIn/Twitter handles (in contactInfo)
8. Summary: comprehensive overview (in description field, 2-3 sentences)

Provide detailed, useful information while keeping companySize under 50 characters.`;

      const systemPrompt = `You are a company research assistant helping job applicants learn about companies. Provide accurate, helpful information that demonstrates genuine research and interest. Be honest about limitations in your knowledge and guide users on where to find more current information if needed.`;

      const schema = {
        type: "object",
        properties: {
          companyName: {
            type: "string",
            description: "Company name",
          },
          companySize: {
            type: "string",
            description:
              "Company size - CRITICAL: MAX 50 CHARACTERS. Provide only the size value (e.g., '10,000+', 'Enterprise', 'Mid-size', '500-1000'). Do NOT include redundant words like 'employees' - just the size number or category.",
          },
          industry: {
            type: "string",
            description:
              "Industry sector - can be a few words (e.g., 'Cloud Computing', 'Technology', 'Financial Services')",
          },
          location: {
            type: "string",
            description:
              "Headquarters location (city, state/country) - can include full address if helpful",
          },
          website: {
            type: "string",
            description: "Company website URL",
          },
          description: {
            type: "string",
            description:
              "Company overview including recent news and summary - 2-3 sentences, 100-150 words, provide comprehensive information",
          },
          mission: {
            type: "string",
            description:
              "Mission statement and core values - 2-3 sentences, 100-150 words, provide detailed information",
          },
          leadership: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                title: { type: "string" },
              },
              required: ["name", "title"],
            },
            description:
              "Key executives and leadership team - 3-5 entries, include full names and titles",
          },
          productsAndServices: {
            type: "array",
            items: { type: "string" },
            description:
              "Main products or services - 5-8 items, can be descriptive (e.g., 'Cloud Infrastructure Services', 'Machine Learning Platforms')",
          },
          competitiveLandscape: {
            type: "string",
            description:
              "Market position and differentiators - 2-3 sentences, 100-150 words, provide detailed competitive analysis",
          },
          contactInfo: {
            type: "object",
            properties: {
              email: { type: "string", description: "Company email address" },
              phone: { type: "string", description: "Company phone number" },
              address: { type: "string", description: "Company address" },
            },
          },
          socialMedia: {
            type: "object",
            properties: {
              linkedin: {
                type: "string",
                description:
                  "LinkedIn URL or handle (e.g., 'linkedin.com/company/amazon' or '@amazon')",
              },
              twitter: {
                type: "string",
                description:
                  "Twitter/X handle (e.g., '@amazon' or 'twitter.com/amazon')",
              },
            },
          },
        },
        required: [
          "companyName",
          "description",
          "mission",
          "competitiveLandscape",
        ],
      };

      const response = await this.llmProvider.generate<any>({
        prompt,
        systemPrompt,
        jsonSchema: schema,
        temperature: 0.7,
        maxTokens: 5000, // Increased to 5000 to ensure complete responses even for large companies
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Company Research Error]", error);
      throw new Error("Failed to research company");
    }
  }

  async analyzeExperienceRelevance(input: {
    experiences: any[];
    jobDescription: string;
    jobTitle: string;
  }): Promise<any> {
    try {
      const experiencesText = input.experiences
        .map(
          (exp, idx) =>
            `${idx + 1}. ${exp.positionTitle} at ${exp.companyName}
Duration: ${exp.startDate} - ${exp.endDate || "Present"}
Description: ${exp.description || "No description provided"}`
        )
        .join("\n\n");

      const prompt = `Analyze the following work experiences against this job posting and score their relevance.

JOB POSTING:
Title: ${input.jobTitle}
${input.jobDescription}

CANDIDATE'S EXPERIENCES:
${experiencesText}

For each experience, provide:
1. **Relevance Score** (0-100): How relevant is this experience to the job?
2. **Key Strengths**: What aspects make it relevant?
3. **Quantifiable Achievements**: Suggest metrics/numbers that could strengthen this experience
4. **Connection to Job**: How does it relate to specific job requirements?
5. **Presentation Suggestion**: How should this be framed in the cover letter?

Also provide:
- **Top 3 Experiences**: Which experiences should be highlighted most prominently?
- **Missing Experiences**: What types of experience would strengthen the application?
- **Alternative Angles**: Different ways to present these experiences

GUIDELINES:
- Be specific about what makes each experience relevant
- Look for transferable skills even if industry is different
- Consider impact, scope, and technical alignment
- Prioritize experiences with measurable outcomes`;

      const systemPrompt = `You are an expert career advisor specializing in analyzing candidate experiences against job requirements. Provide actionable insights that help candidates present their background most effectively.`;

      const schema = {
        type: "object",
        properties: {
          experiences: {
            type: "array",
            items: {
              type: "object",
              properties: {
                index: {
                  type: "number",
                  description: "Experience index (1-based)",
                },
                relevanceScore: {
                  type: "number",
                  description: "Score from 0-100",
                },
                keyStrengths: { type: "array", items: { type: "string" } },
                quantifiableAchievements: {
                  type: "array",
                  items: { type: "string" },
                },
                connectionToJob: { type: "string" },
                presentationSuggestion: { type: "string" },
              },
              required: [
                "index",
                "relevanceScore",
                "keyStrengths",
                "connectionToJob",
                "presentationSuggestion",
              ],
            },
          },
          top3Experiences: {
            type: "array",
            items: { type: "number" },
            description: "Indices of top 3 most relevant experiences",
          },
          missingExperiences: {
            type: "array",
            items: { type: "string" },
            description:
              "Types of experience that would strengthen application",
          },
          alternativeAngles: {
            type: "array",
            items: { type: "string" },
            description: "Different ways to frame the experiences",
          },
          overallRecommendation: {
            type: "string",
            description: "Overall strategy for highlighting experiences",
          },
        },
        required: ["experiences", "top3Experiences", "overallRecommendation"],
      };

      const response = await this.llmProvider.generate<any>({
        prompt,
        systemPrompt,
        jsonSchema: schema,
        temperature: 0.4,
        maxTokens: 2500,
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Experience Analysis Error]", error);
      throw new Error("Failed to analyze experience relevance");
    }
  }

  /**
   * Get recent company news and updates
   */
  async getCompanyNews(input: CompanyNewsInput): Promise<CompanyNewsOutput> {
    try {
      const prompt = buildCompanyNewsPrompt(input);

      const response = await this.llmProvider.generate<CompanyNewsOutput>({
        prompt,
        systemPrompt: companyNewsSystemPrompt,
        jsonSchema: companyNewsSchema,
        temperature: 0.7,
        maxTokens: 4000,
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Company News Error]", error);
      throw new Error("Failed to get company news");
    }
  }

  async getEditingSuggestions(input: {
    content: string;
    type: string;
  }): Promise<any> {
    try {
      const prompt = `Analyze the following ${input.type} content and provide comprehensive editing suggestions to improve its quality, clarity, and professional impact.

CONTENT TO ANALYZE:
${input.content}

Please provide detailed suggestions in the following categories:

1. **Grammar & Style**: Identify any grammatical errors, awkward phrasing, or style inconsistencies
2. **Word Choice**: Suggest stronger or more professional word alternatives, identify repetitive words
3. **Structure**: Recommend improvements to sentence and paragraph structure, flow, and organization
4. **Overall Feedback**: Provide general assessment and key improvement areas

GUIDELINES:
- Be constructive and specific in your feedback
- Prioritize the most impactful improvements
- Consider professional business writing standards
- Suggest 3-5 items per category (only include categories with suggestions)
- For grammar, provide the original phrase and corrected version
- For word choice, provide the word and 2-3 better alternatives
- For structure, provide actionable recommendations`;

      const systemPrompt = `You are a professional writing editor specializing in business communication. Provide clear, actionable suggestions that help improve writing quality while maintaining the author's voice and intent. Focus on clarity, professionalism, and impact.`;

      const schema = {
        type: "object",
        properties: {
          grammar: {
            type: "array",
            description: "Grammar and style corrections",
            items: {
              type: "object",
              properties: {
                original: { type: "string", description: "Original text" },
                suggestion: { type: "string", description: "Corrected text" },
                reason: {
                  type: "string",
                  description: "Why this change improves the text",
                },
              },
              required: ["original", "suggestion", "reason"],
            },
          },
          wordChoice: {
            type: "array",
            description: "Word choice improvements",
            items: {
              type: "object",
              properties: {
                word: { type: "string", description: "Current word" },
                alternatives: {
                  type: "array",
                  items: { type: "string" },
                  description: "Better alternatives",
                },
              },
              required: ["word", "alternatives"],
            },
          },
          structure: {
            type: "array",
            description: "Structural improvements",
            items: {
              type: "object",
              properties: {
                title: { type: "string", description: "Area to improve" },
                suggestion: {
                  type: "string",
                  description: "How to improve it",
                },
              },
              required: ["title", "suggestion"],
            },
          },
          overall: {
            type: "string",
            description: "Overall assessment and key recommendations",
          },
        },
        required: ["overall"],
      };

      const response = await this.llmProvider.generate<any>({
        prompt,
        systemPrompt,
        jsonSchema: schema,
        temperature: 0.5,
        maxTokens: 1500,
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Editing Suggestions Error]", error);
      throw new Error("Failed to get editing suggestions");
    }
  }

  /**
   * Analyze job match between a candidate profile and a job opportunity
   */
  async analyzeJobMatch(input: JobMatchingInput): Promise<JobMatchingOutput> {
    try {
      const prompt = buildJobMatchingPrompt(input);

      const response = await this.llmProvider.generate<JobMatchingOutput>({
        prompt,
        systemPrompt: jobMatchingSystemPrompt,
        jsonSchema: jobMatchingSchema,
        temperature: 0.5, // Moderate temperature for balanced analysis
        maxTokens: 4000,
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Job Matching Error]", error);
      throw new Error("Failed to analyze job match");
    }
  }

  /**
   * Analyze skills gap between user skills and job requirements
   */
  async analyzeSkillsGap(input: SkillsGapInput): Promise<SkillsGapOutput> {
    try {
      const prompt = buildSkillsGapPrompt(input);

      const response = await this.llmProvider.generate<SkillsGapOutput>({
        prompt,
        systemPrompt: skillsGapSystemPrompt,
        jsonSchema: skillsGapSchema,
        temperature: 0.5, // Moderate temperature for balanced analysis
        maxTokens: 8000, // Increased from 4000 to handle large learning resources arrays
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Skills Gap Analysis Error]", error);
      throw new Error("Failed to analyze skills gap");
    }
  }

  /**
   * Get interview insights and preparation recommendations for a company and role
   */
  async getInterviewInsights(
    input: InterviewInsightsInput
  ): Promise<InterviewInsightsOutput> {
    try {
      const prompt = buildInterviewInsightsPrompt(input);

      const response = await this.llmProvider.generate<InterviewInsightsOutput>(
        {
          prompt,
          systemPrompt: interviewInsightsSystemPrompt,
          jsonSchema: interviewInsightsSchema,
          temperature: 0.5, // Moderate temperature for balanced analysis
          maxTokens: 8000, // Increased from 4000 to handle comprehensive interview insights
        }
      );

      return response.content;
    } catch (error) {
      console.error("[AI Service - Interview Insights Error]", error);
      throw new Error("Failed to get interview insights");
    }
  }

  /**
   * Analyze application quality for a job opportunity
   * Evaluates resume, cover letter, and overall alignment with job requirements
   */
  async analyzeApplicationQuality(
    input: ApplicationQualityInput
  ): Promise<ApplicationQualityOutput> {
    try {
      const prompt = buildApplicationQualityPrompt(input);

      const response =
        await this.llmProvider.generate<ApplicationQualityOutput>({
          prompt,
          systemPrompt: applicationQualitySystemPrompt,
          jsonSchema: applicationQualitySchema,
          temperature: 0.4, // Lower temperature for more consistent quality assessment
          maxTokens: 8000, // Large token count for detailed analysis
        });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Application Quality Error]", error);
      throw new Error("Failed to analyze application quality");
    }
  }

  /**
   * Extract job information from a job posting URL
   * @param url - URL of the job posting
   * @returns Extracted job data
   */
  async extractJobFromUrl(url: string): Promise<any> {
    try {
      // Validate URL format first
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(url);
      } catch (error) {
        throw new Error(`Invalid URL format: ${url}`);
      }

      // Fetch the HTML content from the URL with comprehensive headers
      // Many job sites require proper headers to avoid 400/403 errors
      // Note: Some sites (like LinkedIn) have strict anti-scraping and may still block requests
      const response = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
          Connection: "keep-alive",
          "Upgrade-Insecure-Requests": "1",
          "Sec-Fetch-Dest": "document",
          "Sec-Fetch-Mode": "navigate",
          "Sec-Fetch-Site": "none",
          "Cache-Control": "max-age=0",
          Referer: parsedUrl.origin, // Set referer to the same origin
        },
        redirect: "follow", // Follow redirects
      });

      if (!response.ok) {
        // Provide more detailed error information
        const errorText =
          response.status === 400
            ? `Bad Request - The server rejected the request. This might be due to: 1) Invalid URL, 2) Missing required parameters, 3) Anti-scraping protection. URL: ${url}`
            : `Failed to fetch URL: ${response.status} ${response.statusText}. URL: ${url}`;
        throw new Error(errorText);
      }

      const html = await response.text();

      // Clean the HTML to reduce token usage
      const cleanedHtml = cleanHtmlForExtraction(html);

      // Generate prompt for extraction
      const prompt = generateJobExtractionPrompt(cleanedHtml);

      // Use LLM to extract job data (without strict schema, as the prompt handles structure)
      const llmResponse = await this.llmProvider.generate({
        prompt,
        systemPrompt:
          "You are a job posting data extraction assistant. Extract structured job information from HTML content and return valid JSON only.",
        temperature: 0.3,
        maxTokens: 2000,
      });

      // Parse the response
      let extractedData;
      try {
        // Try to parse as JSON
        extractedData =
          typeof llmResponse.content === "string"
            ? JSON.parse(llmResponse.content)
            : llmResponse.content;
      } catch (parseError) {
        // If parsing fails, try to extract JSON from the response
        const content =
          typeof llmResponse.content === "string"
            ? llmResponse.content
            : JSON.stringify(llmResponse.content);

        // Remove markdown code blocks if present
        let cleaned = content.trim();
        cleaned = cleaned.replace(/```json\n?/g, "");
        cleaned = cleaned.replace(/```\n?/g, "");
        cleaned = cleaned.trim();

        // Try to find JSON object in the response
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          extractedData = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error("No valid JSON found in LLM response");
        }
      }

      // Validate and sanitize the extracted data
      const validatedData = validateExtractedData(extractedData);

      return validatedData;
    } catch (error) {
      console.error("[AI Service - Extract Job From URL Error]", error);
      throw new Error(
        `Failed to extract job from URL: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Analyze a candidate's response to an interview question
   */
  async analyzeInterviewResponse(input: {
    question: string;
    questionCategory: string;
    response: string;
    jobTitle?: string;
    companyName?: string;
  }): Promise<any> {
    try {
      const { question, questionCategory, response, jobTitle, companyName } =
        input;

      const prompt = buildAnalysisPrompt(
        question,
        questionCategory,
        response,
        jobTitle,
        companyName
      );

      // 1. Define the schema to match your Interface
      // This triggers the Provider to use JSON mode + Parsing + Repair logic
      const analysisSchema = {
        type: "object",
        properties: {
          score: { type: "number" },
          strengths: { type: "array", items: { type: "string" } },
          improvements: { type: "array", items: { type: "string" } },
          starFrameworkUsed: { type: "boolean" },
          detailedFeedback: { type: "string" },
          alternativeApproaches: { type: "array", items: { type: "string" } },
        },
        required: ["score", "strengths", "improvements", "detailedFeedback"],
      };

      const aiResponse = await this.llmProvider.generate({
        prompt,
        systemPrompt:
          "You are an expert interview coach who provides structured JSON feedback.",
        temperature: 0.3,
        maxTokens: 4000,
        jsonSchema: analysisSchema, // <--- ADDING THIS FIXES EVERYTHING
      });

      // Now aiResponse.content is guaranteed to be an Object, not a String
      return aiResponse.content;
    } catch (error) {
      console.error("[AI Service - Interview Response Analysis Error]", error);
      throw new Error("Failed to analyze interview response");
    }
  }

  /**
   * Generate a personalized referral request template
   */
  async generateReferralTemplate(
    input: ReferralTemplateInput
  ): Promise<ReferralTemplateOutput> {
    try {
      const prompt = buildReferralTemplatePrompt(input);

      const response = await this.llmProvider.generate<ReferralTemplateOutput>({
        prompt,
        systemPrompt: referralTemplateSystemPrompt,
        jsonSchema: referralTemplateSchema,
        temperature: 0.8,
        maxTokens: 1500,
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Referral Template Generation Error]", error);
      throw new Error("Failed to generate referral template");
    }
  }

  /**
   * Generate mock interview questions
   */
  async generateMockInterviewQuestions(
    input: GenerateQuestionsInput
  ): Promise<InterviewQuestion[]> {
    const {
      jobTitle,
      companyName,
      jobDescription,
      insightsData,
      numberOfQuestions = 5,
    } = input;

    // Build context from insights if available
    let insightsContext = "";
    if (insightsData) {
      insightsContext = `
COMPANY INTERVIEW INSIGHTS:
- Interview Culture: ${
        insightsData.companySpecificInsights?.interviewCulture ||
        "Not available"
      }
- Valued Traits: ${
        insightsData.companySpecificInsights?.valuedTraits?.join(", ") ||
        "Not available"
      }
- Common Interview Formats: ${
        insightsData.companySpecificInsights?.interviewFormats?.join(", ") ||
        "Not available"
      }

COMMON QUESTIONS AT THIS COMPANY:
${
  insightsData.commonQuestions
    ?.slice(0, 5)
    .map((q: any) => `- ${q.question} (${q.category})`)
    .join("\n") || "Not available"
}
`;
    }

    const prompt = mockInterviewPrompts.generateQuestions({
      jobTitle,
      companyName,
      jobDescription,
      insightsContext,
      numberOfQuestions,
    });

    try {
      const response = await this.llmProvider.generate<{
        questions: InterviewQuestion[];
      }>({
        prompt,
        temperature: 0.8,
        maxTokens: 2048,
        jsonSchema: {
          type: "object",
          properties: {
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  question: { type: "string" },
                  category: {
                    type: "string",
                    enum: [
                      "behavioral",
                      "technical",
                      "cultural",
                      "situational",
                    ],
                  },
                  difficulty: {
                    type: "string",
                    enum: ["easy", "medium", "hard"],
                  },
                  expectedPoints: {
                    type: "array",
                    items: { type: "string" },
                  },
                },
                required: ["id", "question", "category", "difficulty"],
              },
            },
          },
          required: ["questions"],
        },
      });

      return response.content.questions || [];
    } catch (error) {
      console.error(
        "[AI Service] Error generating mock interview questions:",
        error
      );
      throw new Error("Failed to generate interview questions");
    }
  }

  /**
   * Evaluate a mock interview response
   */
  async evaluateMockInterviewResponse(
    input: EvaluateResponseInput
  ): Promise<ResponseFeedback> {
    const prompt = mockInterviewPrompts.evaluateResponse(input);

    try {
      const response = await this.llmProvider.generate<ResponseFeedback>({
        prompt,
        temperature: 0.7,
        maxTokens: 1024,
        jsonSchema: {
          type: "object",
          properties: {
            score: { type: "number", minimum: 0, maximum: 100 },
            strengths: {
              type: "array",
              items: { type: "string" },
            },
            improvements: {
              type: "array",
              items: { type: "string" },
            },
            detailedFeedback: { type: "string" },
          },
          required: ["score", "strengths", "improvements", "detailedFeedback"],
        },
      });

      return {
        score: response.content.score || 0,
        strengths: response.content.strengths || [],
        improvements: response.content.improvements || [],
        detailedFeedback: response.content.detailedFeedback || "",
      };
    } catch (error) {
      console.error(
        "[AI Service] Error evaluating mock interview response:",
        error
      );
      throw new Error("Failed to evaluate interview response");
    }
  }

  /**
   * Generate mock interview performance summary
   */
  async generateMockInterviewSummary(
    input: GenerateSummaryInput
  ): Promise<PerformanceSummary> {
    const { jobTitle, companyName, responses } = input;

    const responsesText = responses
      .map(
        (r, i) => `
QUESTION ${i + 1} (${r.category}):
${r.question}

CANDIDATE'S RESPONSE:
${r.response}

FEEDBACK RECEIVED:
- Score: ${r.feedback.score}/100
- Strengths: ${r.feedback.strengths.join(", ")}
- Improvements: ${r.feedback.improvements.join(", ")}
- Detailed: ${r.feedback.detailedFeedback}
`
      )
      .join("\n---\n");

    const prompt = mockInterviewPrompts.generateSummary({
      jobTitle,
      companyName,
      responsesText,
      totalQuestions: responses.length,
    });

    try {
      const response = await this.llmProvider.generate<PerformanceSummary>({
        prompt,
        temperature: 0.7,
        maxTokens: 2048,
        jsonSchema: {
          type: "object",
          properties: {
            overallScore: { type: "number", minimum: 0, maximum: 100 },
            categoryScores: {
              type: "object",
              properties: {
                technical: { type: "number", minimum: 0, maximum: 100 },
                behavioral: { type: "number", minimum: 0, maximum: 100 },
                cultural: { type: "number", minimum: 0, maximum: 100 },
                situational: { type: "number", minimum: 0, maximum: 100 },
              },
            },
            strengths: {
              type: "array",
              items: { type: "string" },
            },
            areasForImprovement: {
              type: "array",
              items: { type: "string" },
            },
            confidenceTips: {
              type: "array",
              items: { type: "string" },
            },
            readinessLevel: {
              type: "string",
              enum: ["needs-practice", "good", "excellent"],
            },
            detailedAnalysis: { type: "string" },
          },
          required: [
            "overallScore",
            "categoryScores",
            "strengths",
            "areasForImprovement",
            "confidenceTips",
            "readinessLevel",
            "detailedAnalysis",
          ],
        },
      });

      return {
        overallScore: response.content.overallScore || 0,
        categoryScores: response.content.categoryScores || {},
        strengths: response.content.strengths || [],
        areasForImprovement: response.content.areasForImprovement || [],
        confidenceTips: response.content.confidenceTips || [],
        readinessLevel: response.content.readinessLevel || "needs-practice",
        detailedAnalysis: response.content.detailedAnalysis || "",
      };
    } catch (error) {
      console.error(
        "[AI Service] Error generating mock interview summary:",
        error
      );
      throw new Error("Failed to generate performance summary");
    }
  }

  /**
   * Generate LinkedIn message template
   */
  async generateLinkedInMessage(
    input: LinkedInMessageInput
  ): Promise<LinkedInMessageOutput> {
    try {
      const prompt = buildLinkedInMessagePrompt(input);
      const response = await this.llmProvider.generate<LinkedInMessageOutput>({
        prompt,
        systemPrompt: linkedinMessageSystemPrompt,
        jsonSchema: linkedinMessageSchema,
        temperature: 0.8,
        maxTokens: 1000,
      });
      return response.content;
    } catch (error) {
      console.error("[AI Service] Error generating LinkedIn message:", error);
      throw new Error("Failed to generate LinkedIn message");
    }
  }

  /**
   * Generate LinkedIn profile optimization suggestions
   */
  async generateLinkedInOptimization(
    input: LinkedInProfileOptimizationInput
  ): Promise<LinkedInProfileOptimizationOutput> {
    try {
      const prompt = buildLinkedInOptimizationPrompt(input);
      const response =
        await this.llmProvider.generate<LinkedInProfileOptimizationOutput>({
          prompt,
          systemPrompt: linkedinOptimizationSystemPrompt,
          jsonSchema: linkedinOptimizationSchema,
          temperature: 0.7,
          maxTokens: 2000,
        });
      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating LinkedIn optimization:",
        error
      );
      throw new Error("Failed to generate LinkedIn optimization suggestions");
    }
  }

  /**
   * Generate networking strategy
   */
  async generateNetworkingStrategy(
    input: NetworkingStrategyInput
  ): Promise<NetworkingStrategyOutput> {
    try {
      const prompt = buildNetworkingStrategyPrompt(input);
      const response =
        await this.llmProvider.generate<NetworkingStrategyOutput>({
          prompt,
          systemPrompt: networkingStrategySystemPrompt,
          jsonSchema: networkingStrategySchema,
          temperature: 0.8,
          maxTokens: 2500,
        });
      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating networking strategy:",
        error
      );
      throw new Error("Failed to generate networking strategy");
    }
  }

  /**
   * Generate content sharing strategy
   */
  async generateContentSharingStrategy(
    input: ContentSharingStrategyInput
  ): Promise<ContentSharingStrategyOutput> {
    try {
      const prompt = buildContentSharingStrategyPrompt(input);
      const response =
        await this.llmProvider.generate<ContentSharingStrategyOutput>({
          prompt,
          systemPrompt: contentSharingSystemPrompt,
          jsonSchema: contentSharingStrategySchema,
          temperature: 0.7,
          maxTokens: 2000,
        });
      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating content sharing strategy:",
        error
      );
      throw new Error("Failed to generate content sharing strategy");
    }
  }

  /**
   * Generate networking campaign
   */
  async generateNetworkingCampaign(
    input: NetworkingCampaignInput
  ): Promise<NetworkingCampaignOutput> {
    try {
      const prompt = buildNetworkingCampaignPrompt(input);
      const response =
        await this.llmProvider.generate<NetworkingCampaignOutput>({
          prompt,
          systemPrompt: networkingCampaignSystemPrompt,
          jsonSchema: networkingCampaignSchema,
          temperature: 0.8,
          maxTokens: 3000,
        });
      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating networking campaign:",
        error
      );
      throw new Error("Failed to generate networking campaign");
    }
  }

  /**
   * Generate Interview Analytics Insights
   */
  async generateInterviewAnalyticsInsights(
    context: AnalyticsContext
  ): Promise<AnalyticsInsights> {
    try {
      const prompt = buildInterviewAnalyticsPrompt(context);

      const response = await this.llmProvider.generate<AnalyticsInsights>({
        prompt,
        jsonSchema: interviewAnalyticsSchema,
        temperature: 0.7,
        maxTokens: 2500,
      });

      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating interview analytics insights:",
        error
      );
      throw new Error("Failed to generate interview analytics insights");
    }
  }

  async generateFollowUpEmail(
    input: FollowUpEmailInput
  ): Promise<FollowUpEmailOutput> {
    try {
      // Fetch job details
      const job = await prisma.jobOpportunity.findUnique({
        where: { id: input.jobId },
        select: {
          title: true,
          company: true,
          description: true,
          userId: true,
        },
      });

      if (!job) {
        throw new Error("Job opportunity not found");
      }

      // Fetch user profile for personalization
      const userProfile = await prisma.userProfile.findUnique({
        where: { userId: job.userId },
        select: {
          firstName: true,
          lastName: true,
          email: true,
        },
      });

      // Build the prompt based on email type
      const prompt = this.buildFollowUpEmailPrompt(input, job, userProfile);

      console.log(
        "[AI Service] Generating follow-up email with prompt length:",
        prompt.length
      );

      // Define the JSON schema for the response
      const responseSchema = {
        type: "object",
        properties: {
          subject: {
            type: "string",
            description: "The email subject line",
          },
          body: {
            type: "string",
            description: "The complete email body with proper formatting",
          },
        },
        required: ["subject", "body"],
      };

      // Call LLM provider with proper format
      const result = await this.llmProvider.generate<{
        subject: string;
        body: string;
      }>({
        prompt: prompt,
        temperature: 0.7, // Slightly creative but still professional
        maxTokens: 1000, // Enough for a professional email
        jsonSchema: responseSchema, // Request JSON response
      });

      console.log("[AI Service] Received response content:", result.content);

      if (!result || !result.content) {
        throw new Error("Empty response from AI service");
      }

      // The content is already typed as { subject: string; body: string }
      const emailContent = result.content;

      // Validate the response has required fields
      if (!emailContent.subject || !emailContent.body) {
        console.error("[AI Service] Invalid response structure:", emailContent);
        throw new Error("Invalid response structure - missing subject or body");
      }

      console.log("[AI Service] Parsed email - Subject:", emailContent.subject);

      // Get suggested timing and tips based on email type
      let suggestedTiming = "";
      let tips: string[] = [];

      switch (input.type) {
        case "thank_you":
          suggestedTiming = "Send within 24 hours of the interview";
          tips = [
            "Send within 24 hours while the interview is still fresh",
            "Keep it concise - aim for 3-4 short paragraphs",
            "Mention specific conversation points to show you were engaged",
            "Proofread carefully before sending",
            "If you met multiple interviewers, send personalized emails to each",
          ];
          break;
        case "status_inquiry":
          suggestedTiming =
            "Send 1-2 weeks after the expected timeline or last contact";
          tips = [
            "Wait at least 1-2 weeks past the expected timeline before following up",
            "Keep the tone professional and patient",
            "Reiterate your interest without seeming desperate",
            "Make it easy for them to respond with a simple update",
            "If no response after 1 week, consider one more gentle follow-up",
          ];
          break;
        case "feedback_request":
          suggestedTiming =
            "Send within a few days after receiving a rejection";
          tips = [
            "Only request feedback after receiving a rejection",
            "Keep expectations low - many companies have policies against providing detailed feedback",
            "Express genuine interest in professional growth",
            "Thank them for their time regardless of whether they provide feedback",
            "Use any feedback constructively for future interviews",
          ];
          break;
      }

      return {
        subject: emailContent.subject.trim(),
        body: emailContent.body.trim(),
        suggestedTiming,
        tips,
      };
    } catch (error) {
      console.error("[AI Service] Generate Follow-Up Email Error:", error);

      // Provide more specific error message
      if (error instanceof Error) {
        throw new Error(`Failed to generate follow-up email: ${error.message}`);
      }
      throw new Error("Failed to generate follow-up email");
    }
  }

  private buildFollowUpEmailPrompt(
    input: FollowUpEmailInput,
    job: { title: string; company: string; description: string | null },
    userProfile: {
      firstName: string | null;
      lastName: string | null;
      email: string | null;
    } | null
  ): string {
    const userName =
      userProfile?.firstName && userProfile?.lastName
        ? `${userProfile.firstName} ${userProfile.lastName}`
        : "[Your Name]";

    const baseContext = `
You are a professional career coach helping a job seeker write a follow-up email after an interview.

Job Details:
- Position: ${job.title}
- Company: ${job.company}
${
  input.interviewerName
    ? `- Interviewer: ${input.interviewerName}${
        input.interviewerTitle ? ` (${input.interviewerTitle})` : ""
      }`
    : ""
}
${input.interviewDate ? `- Interview Date: ${input.interviewDate}` : ""}

Interview Context:
${input.conversationReferences}
${
  input.specificTopics
    ? `\nSpecific Topics Discussed: ${input.specificTopics}`
    : ""
}
${input.nextSteps ? `\nMentioned Next Steps: ${input.nextSteps}` : ""}

User's Name: ${userName}
`;

    let specificInstructions = "";

    switch (input.type) {
      case "thank_you":
        specificInstructions = `
Generate a professional thank-you email with the following requirements:

1. **Subject Line**: Create a clear, professional subject line (e.g., "Thank You - ${
          job.title
        } Interview")

2. **Email Body Structure**:
   - Opening: Express sincere gratitude for the interviewer's time
   - Body Paragraph 1: Reference specific conversation points from the interview context provided
   - Body Paragraph 2: Reiterate your enthusiasm and how your skills align with the role
   - Body Paragraph 3 (if applicable): Mention next steps if they were discussed
   - Closing: Professional sign-off with continued interest

3. **Tone**: Warm, professional, enthusiastic but not desperate

4. **Length**: 200-300 words total

5. **Personalization**: 
   - Use the interviewer's name if provided (${
     input.interviewerName || "Hiring Manager"
   })
   - Reference specific topics discussed
   - Connect your background to what was discussed

IMPORTANT: Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks, no extra text):
{
  "subject": "the subject line here",
  "body": "the complete email body with proper formatting and line breaks using \\n for newlines"
}
`;
        break;

      case "status_inquiry":
        specificInstructions = `
Generate a professional status inquiry email with the following requirements:

1. **Subject Line**: Create a polite subject line (e.g., "Following Up: ${
          job.title
        } Application")

2. **Email Body Structure**:
   - Opening: Polite greeting to ${input.interviewerName || "the hiring team"}
   - Context: Briefly mention when you interviewed
   - Purpose: Respectfully inquire about the application status
   - Reiteration: Express continued interest
   - Closing: Thank them and offer to provide additional information

3. **Tone**: Professional, patient, respectful - avoid sounding pushy or desperate

4. **Length**: 150-200 words total

5. **Key Points**:
   - Acknowledge that hiring decisions take time
   - Show continued enthusiasm for the opportunity
   - Make it easy for them to respond

IMPORTANT: Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks, no extra text):
{
  "subject": "the subject line here",
  "body": "the complete email body with proper formatting and line breaks using \\n for newlines"
}
`;
        break;

      case "feedback_request":
        specificInstructions = `
Generate a professional feedback request email with the following requirements:

1. **Subject Line**: Create a respectful subject line (e.g., "Request for Feedback - ${job.title} Position")

2. **Email Body Structure**:
   - Opening: Thank them for considering you
   - Acknowledgment: Gracefully acknowledge the rejection
   - Request: Politely request feedback for professional development
   - Value Statement: Explain how the feedback would help you grow
   - Closing: Express gratitude and wish them well

3. **Tone**: Gracious, humble, growth-oriented - no bitterness or disappointment

4. **Length**: 150-200 words total

5. **Key Points**:
   - Frame feedback as valuable for professional growth
   - Don't sound entitled to feedback
   - Keep the door open for future opportunities
   - End on a positive note

IMPORTANT: Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks, no extra text):
{
  "subject": "the subject line here",
  "body": "the complete email body with proper formatting and line breaks using \\n for newlines"
}
`;
        break;
    }

    return `${baseContext}\n\n${specificInstructions}`;
  }

  private parseFollowUpEmailResponse(
    text: string,
    emailType: FollowUpEmailType
  ): FollowUpEmailOutput {
    try {
      // Remove markdown code blocks if present
      let cleanText = text.trim();

      // Remove various markdown formats
      cleanText = cleanText.replace(/```json\s*/g, "");
      cleanText = cleanText.replace(/```\s*/g, "");
      cleanText = cleanText.replace(/^```/g, "");
      cleanText = cleanText.replace(/```$/g, "");

      // Try to find JSON object if there's extra text
      const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanText = jsonMatch[0];
      }

      console.log(
        "[AI Service] Attempting to parse JSON (first 200 chars):",
        cleanText.substring(0, 200)
      );

      const parsed = JSON.parse(cleanText);

      // Validate parsed response
      if (!parsed.subject || !parsed.body) {
        throw new Error("Invalid response structure - missing subject or body");
      }

      // Get suggested timing and tips based on email type
      let suggestedTiming = "";
      let tips: string[] = [];

      switch (emailType) {
        case "thank_you":
          suggestedTiming = "Send within 24 hours of the interview";
          tips = [
            "Send within 24 hours while the interview is still fresh",
            "Keep it concise - aim for 3-4 short paragraphs",
            "Mention specific conversation points to show you were engaged",
            "Proofread carefully before sending",
            "If you met multiple interviewers, send personalized emails to each",
          ];
          break;
        case "status_inquiry":
          suggestedTiming =
            "Send 1-2 weeks after the expected timeline or last contact";
          tips = [
            "Wait at least 1-2 weeks past the expected timeline before following up",
            "Keep the tone professional and patient",
            "Reiterate your interest without seeming desperate",
            "Make it easy for them to respond with a simple update",
            "If no response after 1 week, consider one more gentle follow-up",
          ];
          break;
        case "feedback_request":
          suggestedTiming =
            "Send within a few days after receiving a rejection";
          tips = [
            "Only request feedback after receiving a rejection",
            "Keep expectations low - many companies have policies against providing detailed feedback",
            "Express genuine interest in professional growth",
            "Thank them for their time regardless of whether they provide feedback",
            "Use any feedback constructively for future interviews",
          ];
          break;
      }

      return {
        subject: parsed.subject.trim(),
        body: parsed.body.trim(),
        suggestedTiming,
        tips,
      };
    } catch (error) {
      console.error(
        "[AI Service] Error parsing follow-up email response:",
        error
      );
      console.error(
        "[AI Service] Raw text (first 500 chars):",
        text.substring(0, 500)
      );

      if (error instanceof SyntaxError) {
        throw new Error(
          "Failed to parse AI response as JSON. The AI may have returned invalid JSON."
        );
      }

      throw new Error("Failed to parse AI response for follow-up email");
    }
  }
  /**
   * Generate informational interview outreach message
   */
  async generateInformationalInterviewOutreach(input: {
    contactName: string;
    contactCompany?: string;
    contactJobTitle?: string;
    contactIndustry?: string;
    userFullName?: string;
    userHeadline?: string;
    userGoals?: string;
    relationshipStrength?: number;
  }): Promise<{ message: string }> {
    try {
      const prompt = buildOutreachPrompt(input);
      const response = await this.llmProvider.generate<{ message: string }>({
        prompt,
        systemPrompt: outreachSystemPrompt,
        jsonSchema: outreachSchema,
        temperature: 0.7,
        maxTokens: 500,
      });
      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating informational interview outreach:",
        error
      );
      throw new Error("Failed to generate outreach message");
    }
  }

  /**
   * Generate informational interview preparation framework
   */
  async generateInformationalInterviewPreparation(input: {
    contactName: string;
    contactCompany?: string;
    contactJobTitle?: string;
    contactIndustry?: string;
    userGoals?: string;
    userBackground?: string;
    topicsToDiscuss?: string[];
  }): Promise<{ framework: string }> {
    try {
      const prompt = buildPreparationPrompt(input);
      const response = await this.llmProvider.generate<{ framework: string }>({
        prompt,
        systemPrompt: preparationSystemPrompt,
        jsonSchema: preparationSchema,
        temperature: 0.7,
        maxTokens: 2000,
      });
      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating informational interview preparation:",
        error
      );
      throw new Error("Failed to generate preparation framework");
    }
  }

  /**
   * Generate informational interview follow-up message
   */
  async generateInformationalInterviewFollowUp(input: {
    contactName: string;
    interviewDate?: string;
    keyInsights?: string;
    nextSteps?: string;
    userFullName?: string;
    specificMention?: string;
  }): Promise<{ message: string }> {
    try {
      const prompt = buildFollowUpPrompt(input);
      const response = await this.llmProvider.generate<{ message: string }>({
        prompt,
        systemPrompt: followUpSystemPrompt,
        jsonSchema: followUpSchema,
        temperature: 0.7,
        maxTokens: 400,
      });
      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating informational interview follow-up:",
        error
      );
      throw new Error("Failed to generate follow-up message");
    }
  }

  /**
   * Generate relationship check-in message
   */
  async generateRelationshipCheckInMessage(input: {
    contactName: string;
    contactCompany?: string;
    contactJobTitle?: string;
    relationshipStrength?: number;
    lastContactDate?: string;
    daysSinceLastContact?: number;
    sharedInterests?: string[];
    recentNews?: string;
  }): Promise<{ message: string }> {
    try {
      const prompt = `Generate a warm, professional check-in message for ${
        input.contactName
      }${input.contactCompany ? ` at ${input.contactCompany}` : ""}${
        input.contactJobTitle ? ` (${input.contactJobTitle})` : ""
      }.

Context:
- Relationship strength: ${input.relationshipStrength || 50}/100
- Days since last contact: ${input.daysSinceLastContact || "unknown"}
${
  input.sharedInterests && input.sharedInterests.length > 0
    ? `- Shared interests: ${input.sharedInterests.join(", ")}`
    : ""
}
${input.recentNews ? `- Recent news/context: ${input.recentNews}` : ""}

The message should:
1. Be genuine and personalized
2. Reference shared interests or past conversations if available
3. Provide value or insight
4. Include a soft call-to-action (e.g., coffee chat, quick call)
5. Be concise (2-3 short paragraphs)`;

      const response = await this.llmProvider.generate<{ message: string }>({
        prompt,
        systemPrompt:
          "You are a professional networking expert helping users maintain authentic relationships. Generate warm, genuine check-in messages that feel personal rather than transactional.",
        jsonSchema: {
          type: "object",
          properties: {
            message: { type: "string", description: "The check-in message" },
          },
          required: ["message"],
        },
        temperature: 0.8,
        maxTokens: 400,
      });
      return response.content;
    } catch (error) {
      console.error("[AI Service] Error generating check-in message:", error);
      throw new Error("Failed to generate check-in message");
    }
  }

  /**
   * Generate congratulations message
   */
  async generateCongratulationsMessage(input: {
    contactName: string;
    contactCompany?: string;
    contactJobTitle?: string;
    achievement: string;
    personalConnection?: string;
  }): Promise<{ message: string }> {
    try {
      const prompt = `Generate a congratulatory message for ${
        input.contactName
      }${input.contactCompany ? ` at ${input.contactCompany}` : ""} on: ${
        input.achievement
      }

${
  input.personalConnection
    ? `Personal connection context: ${input.personalConnection}`
    : ""
}

The message should:
1. Be genuinely celebratory and warm
2. Acknowledge the specific achievement
3. Reference any personal connection if provided
4. Be authentic and not overly formal
5. Be brief and impactful`;

      const response = await this.llmProvider.generate<{ message: string }>({
        prompt,
        systemPrompt:
          "You are a professional networking expert. Generate authentic, warm congratulatory messages that celebrate achievements without being overly formal or generic.",
        jsonSchema: {
          type: "object",
          properties: {
            message: {
              type: "string",
              description: "The congratulations message",
            },
          },
          required: ["message"],
        },
        temperature: 0.8,
        maxTokens: 300,
      });
      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating congratulations message:",
        error
      );
      throw new Error("Failed to generate congratulations message");
    }
  }

  /**
   * Generate industry news sharing message
   */
  async generateIndustryNewsMessage(input: {
    contactName: string;
    contactCompany?: string;
    contactJobTitle?: string;
    contactIndustry?: string;
    newsItem: string;
    perspective?: string;
  }): Promise<{ message: string }> {
    try {
      const prompt = `Generate a message to ${input.contactName}${
        input.contactCompany ? ` at ${input.contactCompany}` : ""
      } sharing this industry news: ${input.newsItem}

${input.contactIndustry ? `Industry: ${input.contactIndustry}` : ""}
${input.perspective ? `Your perspective: ${input.perspective}` : ""}

The message should:
1. Share the news item naturally
2. Include your perspective or why you thought of them
3. Invite their thoughts or insights
4. Be conversational and engaging
5. Position it as a value-add, not just sharing for the sake of it`;

      const response = await this.llmProvider.generate<{ message: string }>({
        prompt,
        systemPrompt:
          "You are a professional networking expert. Generate messages that share industry news in a way that adds value and invites meaningful conversation.",
        jsonSchema: {
          type: "object",
          properties: {
            message: {
              type: "string",
              description: "The industry news sharing message",
            },
          },
          required: ["message"],
        },
        temperature: 0.7,
        maxTokens: 400,
      });
      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating industry news message:",
        error
      );
      throw new Error("Failed to generate industry news message");
    }
  }

  /**
   * Generate thank you message
   */
  async generateThankYouMessage(input: {
    contactName: string;
    contactCompany?: string;
    contactJobTitle?: string;
    reason: string;
    impact?: string;
    offerReciprocity?: boolean;
  }): Promise<{ message: string }> {
    try {
      const prompt = `Generate a thank you message to ${input.contactName}${
        input.contactCompany ? ` at ${input.contactCompany}` : ""
      } for: ${input.reason}

${input.impact ? `Impact on you: ${input.impact}` : ""}
${
  input.offerReciprocity
    ? "Include an offer to reciprocate or help them in return"
    : ""
}

The message should:
1. Express genuine gratitude
2. Be specific about what you're thanking them for
3. Explain the impact if provided
4. ${
        input.offerReciprocity
          ? "Offer to return the favor or provide help"
          : "Keep it sincere and heartfelt"
      }
5. Be warm but professional`;

      const response = await this.llmProvider.generate<{ message: string }>({
        prompt,
        systemPrompt:
          "You are a professional networking expert. Generate sincere, heartfelt thank you messages that express genuine gratitude without being overly effusive.",
        jsonSchema: {
          type: "object",
          properties: {
            message: { type: "string", description: "The thank you message" },
          },
          required: ["message"],
        },
        temperature: 0.7,
        maxTokens: 350,
      });
      return response.content;
    } catch (error) {
      console.error("[AI Service] Error generating thank you message:", error);
      throw new Error("Failed to generate thank you message");
    }
  }

  async generateRelationshipActivities(input: {
    contactName: string;
    contactCompany?: string;
    contactJobTitle?: string;
    contactIndustry?: string;
    relationshipType?: string;
    relationshipStrength?: number;
    sharedInterests?: string[];
    recentInteractions?: number;
    daysSinceLastContact?: number;
  }): Promise<{
    activities: Array<{
      type: string;
      title: string;
      description: string;
      effort: string;
    }>;
  }> {
    try {
      const prompt = `Generate 5 personalized relationship-strengthening activity suggestions for ${
        input.contactName
      }${input.contactCompany ? ` at ${input.contactCompany}` : ""}${
        input.contactJobTitle ? ` (${input.contactJobTitle})` : ""
      }.

Context:
- Industry: ${input.contactIndustry || "unknown"}
- Relationship type: ${input.relationshipType || "professional contact"}
- Relationship strength: ${input.relationshipStrength || 50}/100
- Days since last contact: ${input.daysSinceLastContact || "unknown"}
- Recent interactions: ${input.recentInteractions || 0}
${
  input.sharedInterests && input.sharedInterests.length > 0
    ? `- Shared interests: ${input.sharedInterests.join(", ")}`
    : ""
}

Generate 5 diverse activities that would help strengthen this relationship, ranging from low-effort to high-effort. Include activities like:
- Quick touchpoints (sharing articles, commenting on their posts)
- Virtual coffee chats or calls
- In-person meetups (coffee, lunch, events)
- Collaborative opportunities (projects, introductions)
- Value-added interactions (sharing resources, making introductions)

For each activity, specify:
- type: category (e.g., "quick_touchpoint", "virtual_meeting", "in_person", "collaboration", "value_add")
- title: brief title
- description: 1-2 sentences explaining the activity
- effort: "low", "medium", or "high"`;

      const response = await this.llmProvider.generate<{
        activities: Array<{
          type: string;
          title: string;
          description: string;
          effort: string;
        }>;
      }>({
        prompt,
        systemPrompt:
          "You are a professional relationship expert who suggests meaningful ways to strengthen professional connections.",
        jsonSchema: {
          type: "object",
          properties: {
            activities: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  type: { type: "string" },
                  title: { type: "string" },
                  description: { type: "string" },
                  effort: { type: "string", enum: ["low", "medium", "high"] },
                },
                required: ["type", "title", "description", "effort"],
              },
            },
          },
          required: ["activities"],
        },
        temperature: 0.8,
        maxTokens: 800,
      });
      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating relationship activities:",
        error
      );
      throw new Error("Failed to generate relationship activities");
    }
  }

  /**
   * Generate contact suggestions using AI
   */
  async generateContactSuggestions(input: {
    userContext: {
      industry?: string | null;
      headline?: string | null;
      careerLevel?: string | null;
      targetCompanies: string[];
      targetIndustries: string[];
      targetRoles: string[];
      currentCompanies: string[];
      skills: string[];
      education: Array<{
        institution: string;
        degree?: string | null;
        major?: string | null;
      }>;
      networkingGoals: {
        companies: string[];
        roles: string[];
        industries: string[];
      };
      existingNetwork: Array<{
        company?: string | null;
        industry?: string | null;
        role?: string | null;
      }>;
    };
    potentialContacts: Array<{
      id: string;
      fullName: string;
      company?: string | null;
      jobTitle?: string | null;
      industry?: string | null;
      location?: string;
    }>;
    limit: number;
    diversityFocused?: boolean;
  }): Promise<{
    suggestions: Array<{
      contactId: string;
      score: number;
      reasons: string[];
      recommendation: string;
      connectionPaths: Array<{
        type: string;
        details: string;
      }>;
    }>;
    insights: string;
  }> {
    try {
      const prompt = `You are an expert career networking strategist. Analyze the user's career profile and networking goals, then identify the most valuable professional contacts from the provided list.

USER PROFILE:
- Industry: ${input.userContext.industry || "Not specified"}
- Career Level: ${input.userContext.careerLevel || "Not specified"}
- Headline: ${input.userContext.headline || "Not specified"}

CAREER GOALS:
- Target Companies: ${
        input.userContext.targetCompanies.length > 0
          ? input.userContext.targetCompanies.join(", ")
          : "None specified"
      }
- Target Industries: ${
        input.userContext.targetIndustries.length > 0
          ? input.userContext.targetIndustries.join(", ")
          : "None specified"
      }
- Target Roles: ${
        input.userContext.targetRoles.length > 0
          ? input.userContext.targetRoles.join(", ")
          : "None specified"
      }
- Skills: ${input.userContext.skills.slice(0, 10).join(", ")}${
        input.userContext.skills.length > 10 ? "..." : ""
      }

EDUCATION:
${input.userContext.education
  .map(
    (e) =>
      `- ${e.institution}${e.degree ? ` (${e.degree})` : ""}${
        e.major ? ` - ${e.major}` : ""
      }`
  )
  .join("\n")}

NETWORKING GOALS:
- Target Companies: ${input.userContext.networkingGoals.companies
        .slice(0, 5)
        .join(", ")}
- Target Roles: ${input.userContext.networkingGoals.roles
        .slice(0, 5)
        .join(", ")}
- Target Industries: ${input.userContext.networkingGoals.industries.join(", ")}

POTENTIAL CONTACTS (${input.potentialContacts.length} total):
${input.potentialContacts
  .map(
    (c, i) =>
      `${i + 1}. ${c.fullName} - ${c.jobTitle || "Unknown role"}${
        c.company ? ` at ${c.company}` : ""
      }${c.industry ? ` (${c.industry})` : ""}`
  )
  .slice(0, 50)
  .join("\n")}

TASK:
1. Analyze each potential contact and score them from 0-100 based on:
   - Relevance to user's target companies (highest priority)
   - Alignment with target industries and roles
   - Potential for warm introductions (alumni, industry connections)
   - Career advancement opportunities
   - ${
     input.diversityFocused
       ? "Diversity in industries and roles to build a well-rounded network"
       : "Direct relevance to immediate career goals"
   }

2. Select the top ${input.limit} contacts
3. For each selected contact, provide:
   - A connection score (0-100)
   - 2-3 specific reasons why this contact is valuable
   - A brief recommendation on how to approach them
   - Connection paths (e.g., alumni, same industry, target company, mutual interests)

4. Provide overall networking insights based on the analysis

Return your analysis as structured JSON.`;

      const response = await this.llmProvider.generate<{
        suggestions: Array<{
          contactId: string;
          score: number;
          reasons: string[];
          recommendation: string;
          connectionPaths: Array<{
            type: string;
            details: string;
          }>;
        }>;
        insights: string;
      }>({
        prompt,
        systemPrompt:
          "You are an expert career networking strategist who helps professionals build strategic, valuable networks. Provide data-driven, actionable contact suggestions.",
        jsonSchema: {
          type: "object",
          properties: {
            suggestions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  contactId: {
                    type: "string",
                    description: "The ID of the suggested contact",
                  },
                  score: {
                    type: "number",
                    description: "Connection value score from 0-100",
                  },
                  reasons: {
                    type: "array",
                    items: { type: "string" },
                    description:
                      "2-3 specific reasons why this contact is valuable",
                  },
                  recommendation: {
                    type: "string",
                    description: "Brief recommendation on how to approach",
                  },
                  connectionPaths: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        type: {
                          type: "string",
                          description: "Type of connection path",
                        },
                        details: {
                          type: "string",
                          description: "Details about this connection",
                        },
                      },
                      required: ["type", "details"],
                    },
                  },
                },
                required: [
                  "contactId",
                  "score",
                  "reasons",
                  "recommendation",
                  "connectionPaths",
                ],
              },
            },
            insights: {
              type: "string",
              description:
                "Overall networking insights and strategy recommendations",
            },
          },
          required: ["suggestions", "insights"],
        },
        temperature: 0.7,
        maxTokens: 3000,
      });

      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating contact suggestions:",
        error
      );
      throw new Error("Failed to generate contact suggestions");
    }
  }

  /**
   * Generate realistic mock contact suggestions based on user's career goals
   */
  async generateMockContactSuggestions(input: {
    userContext: {
      industry?: string | null;
      headline?: string | null;
      careerLevel?: string | null;
      targetCompanies: string[];
      targetIndustries: string[];
      targetRoles: string[];
      currentCompanies: string[];
      skills: string[];
      education: Array<{
        institution: string;
        degree?: string | null;
        major?: string | null;
      }>;
      networkingGoals: {
        companies: string[];
        roles: string[];
        industries: string[];
      };
      existingNetwork: Array<{
        company?: string | null;
        industry?: string | null;
        role?: string | null;
      }>;
    };
    limit: number;
    diversityFocused?: boolean;
  }): Promise<{
    contacts: Array<{
      fullName: string;
      company: string;
      jobTitle: string;
      industry: string;
      linkedinUrl: string;
      email?: string;
      score: number;
      reasons: string[];
      recommendation: string;
      connectionPaths: Array<{
        type:
          | "direct"
          | "second_degree"
          | "third_degree"
          | "alumni"
          | "industry"
          | "event";
        through?: string;
        details: string;
      }>;
    }>;
    insights: string;
  }> {
    try {
      const prompt = `You are an expert career networking strategist with deep knowledge of professional industries and companies. Generate ${
        input.limit
      } realistic, fictional professional contacts that would be valuable for this user to connect with.

USER PROFILE:
- Industry: ${input.userContext.industry || "Not specified"}
- Career Level: ${input.userContext.careerLevel || "Not specified"}
- Headline: ${input.userContext.headline || "Not specified"}

CAREER GOALS:
- Target Companies: ${
        input.userContext.targetCompanies.length > 0
          ? input.userContext.targetCompanies.join(", ")
          : "None specified"
      }
- Target Industries: ${
        input.userContext.targetIndustries.length > 0
          ? input.userContext.targetIndustries.join(", ")
          : "None specified"
      }
- Target Roles: ${
        input.userContext.targetRoles.length > 0
          ? input.userContext.targetRoles.join(", ")
          : "None specified"
      }
- Key Skills: ${input.userContext.skills.slice(0, 10).join(", ")}${
        input.userContext.skills.length > 10 ? "..." : ""
      }

EDUCATION:
${
  input.userContext.education.length > 0
    ? input.userContext.education
        .map(
          (e) =>
            `- ${e.institution}${e.degree ? ` (${e.degree})` : ""}${
              e.major ? ` - ${e.major}` : ""
            }`
        )
        .join("\n")
    : "- No education data provided"
}

NETWORKING GOALS:
- Target Companies: ${
        input.userContext.networkingGoals.companies.slice(0, 5).join(", ") ||
        "None specified"
      }
- Target Roles: ${
        input.userContext.networkingGoals.roles.slice(0, 5).join(", ") ||
        "None specified"
      }
- Target Industries: ${
        input.userContext.networkingGoals.industries.join(", ") ||
        "None specified"
      }

TASK:
Generate ${
        input.limit
      } OBVIOUSLY FICTIONAL contacts for networking practice. These should be clearly fake to avoid confusion:
1. Use CLEARLY FICTIONAL names like "Alex NetworkPro", "Sarah TechLeader", "Jordan CareerPath", etc. - names that are obviously practice examples
2. Positions at the user's target companies OR similar companies in their target industries
3. Job titles that align with the user's career goals and networking objectives
4. LinkedIn URLs should be EXAMPLE URLs (format: https://linkedin.com/in/example-firstname-lastname-PRACTICE)
5. Email addresses should use EXAMPLE domain (format: firstname.lastname@example-company.com)

IMPORTANT: Make it OBVIOUS these are practice contacts, not real people. Use names like "Practice Contact 1", "Sample Professional", or clearly fictional names.

For each contact, provide:
- **score** (0-100): How valuable this TYPE of connection would be based on user's goals
- **reasons** (2-3 items): Specific reasons why connecting with someone in this role would be valuable
- **recommendation**: Brief advice on how to approach someone in this position (1-2 sentences)
- **connectionPaths**: 1-3 potential connection paths that would apply to this type of contact

${
  input.diversityFocused
    ? `DIVERSITY FOCUSED MODE:
- Include contacts from DIFFERENT industries (not just target industries)
- Mix company sizes: 3-4 from Fortune 500, 3-4 from startups/scale-ups, 2-3 from mid-size companies
- Vary seniority levels: junior, mid-level, senior, executive
- Include diverse roles: technical, business, creative, operational
- Focus on building a WELL-ROUNDED network across different sectors
- Example: If user targets tech, also include healthcare, finance, education, non-profit sectors`
    : `INDUSTRY FOCUSED MODE:
- Prioritize contacts at user's TARGET COMPANIES (${
        input.userContext.targetCompanies.slice(0, 3).join(", ") ||
        "their target companies"
      })
- Focus on TARGET INDUSTRIES (${
        input.userContext.targetIndustries.slice(0, 2).join(", ") ||
        "their target industries"
      })
- Align closely with TARGET ROLES (${
        input.userContext.targetRoles.slice(0, 3).join(", ") ||
        "their target roles"
      })
- Include hiring managers, recruiters, and team leads in their field
- All contacts should be DIRECTLY RELEVANT to user's immediate career goals`
}

GENERATE CLEARLY DIFFERENT CONTACTS for each mode - the contacts should reflect the mode selected.`;

      const response = await this.llmProvider.generate<{
        contacts: Array<{
          fullName: string;
          company: string;
          jobTitle: string;
          industry: string;
          linkedinUrl: string;
          email?: string;
          score: number;
          reasons: string[];
          recommendation: string;
          connectionPaths: Array<{
            type:
              | "direct"
              | "second_degree"
              | "third_degree"
              | "alumni"
              | "industry"
              | "event";
            through?: string;
            details: string;
          }>;
        }>;
        insights: string;
      }>({
        prompt,
        systemPrompt:
          "You are a creative professional contact generator who creates realistic, diverse fictional contacts for networking practice. Generate authentic-feeling profiles with varied backgrounds, industries, and connection opportunities.",
        jsonSchema: {
          type: "object",
          properties: {
            contacts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  fullName: {
                    type: "string",
                    description:
                      "Full name - use diverse, realistic names from various cultural backgrounds",
                  },
                  company: {
                    type: "string",
                    description:
                      "Company name - prefer user's target companies or well-known companies in target industries",
                  },
                  jobTitle: {
                    type: "string",
                    description:
                      "Job title - align with user's target roles and career goals",
                  },
                  industry: {
                    type: "string",
                    description: "Industry sector",
                  },
                  linkedinUrl: {
                    type: "string",
                    description:
                      "LinkedIn profile URL in format: https://linkedin.com/in/firstname-lastname",
                  },
                  email: {
                    type: "string",
                    description: "Professional email address (optional)",
                  },
                  score: {
                    type: "number",
                    description: "Connection value score from 0-100",
                  },
                  reasons: {
                    type: "array",
                    items: { type: "string" },
                    description:
                      "2-3 specific reasons why this contact is valuable",
                  },
                  recommendation: {
                    type: "string",
                    description:
                      "Brief recommendation on how to approach this person (1-2 sentences)",
                  },
                  connectionPaths: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        type: {
                          type: "string",
                          enum: [
                            "direct",
                            "second_degree",
                            "third_degree",
                            "alumni",
                            "industry",
                            "event",
                          ],
                          description: "Type of connection path",
                        },
                        through: {
                          type: "string",
                          description:
                            "Optional: Who or what connects you (e.g., mutual contact name, event name)",
                        },
                        details: {
                          type: "string",
                          description:
                            "Details about this connection opportunity",
                        },
                      },
                      required: ["type", "details"],
                    },
                    description:
                      "1-3 potential ways to connect with this person",
                  },
                },
                required: [
                  "fullName",
                  "company",
                  "jobTitle",
                  "industry",
                  "linkedinUrl",
                  "score",
                  "reasons",
                  "recommendation",
                  "connectionPaths",
                ],
              },
            },
            insights: {
              type: "string",
              description:
                "Overall networking insights and strategy recommendations based on the generated contacts (2-3 sentences)",
            },
          },
          required: ["contacts", "insights"],
        },
        temperature: 0.8,
        maxTokens: 4096,
      });

      return response.content;
    } catch (error) {
      console.error(
        "[AI Service] Error generating mock contact suggestions:",
        error
      );
      throw new Error("Failed to generate mock contact suggestions");
    }
  }

  async generateOutreachMessage(input: {
    contactName: string;
    contactCompany?: string;
    contactJobTitle?: string;
    contactIndustry?: string;
    connectionPaths?: Array<{
      type:
        | "direct"
        | "second_degree"
        | "third_degree"
        | "alumni"
        | "industry"
        | "event";
      through?: string;
      details?: string;
    }>;
    userContext?: {
      name?: string;
      headline?: string;
      industry?: string;
      careerGoals?: string;
    };
  }): Promise<{ message: string }> {
    try {
      const prompt = `You are an expert networking coach helping someone write a personalized LinkedIn connection request or outreach message.

CONTACT INFORMATION:
- Name: ${input.contactName}
- Company: ${input.contactCompany || "Not specified"}
- Job Title: ${input.contactJobTitle || "Not specified"}
- Industry: ${input.contactIndustry || "Not specified"}

${
  input.connectionPaths && input.connectionPaths.length > 0
    ? `
CONNECTION PATHS:
${input.connectionPaths
  .map(
    (path) =>
      `- ${path.type.replace("_", " ")}: ${path.details}${
        path.through ? ` (via ${path.through})` : ""
      }`
  )
  .join("\n")}
`
    : ""
}

${
  input.userContext
    ? `
SENDER CONTEXT:
- Name: ${input.userContext.name || "Not specified"}
- Current Role/Headline: ${input.userContext.headline || "Not specified"}
- Industry: ${input.userContext.industry || "Not specified"}
- Career Goals: ${
        input.userContext.careerGoals || "Expanding professional network"
      }
`
    : ""
}

TASK:
Write a warm, professional, and personalized outreach message (150-250 characters) that:
1. Opens with a friendly greeting
2. Mentions a specific connection point (shared interest, alumni connection, industry, company, etc.)
3. Clearly states why you want to connect
4. Keeps it concise and authentic (avoid being overly formal or sales-y)
5. Ends with a soft call-to-action

TONE: Friendly, genuine, professional but not stiff. Like you're reaching out to a potential colleague, not a stranger.

NOTE: This is a PRACTICE contact for networking skill development. The message should be realistic and professional as if connecting with a real person.

Generate ONLY the message text, no subject line or additional formatting.`;

      const response = await this.llmProvider.generate<{
        message: string;
      }>({
        prompt,
        systemPrompt:
          "You are an expert networking coach who helps professionals write warm, authentic, and personalized outreach messages.",
        jsonSchema: {
          type: "object",
          properties: {
            message: {
              type: "string",
              description:
                "The personalized outreach message (150-250 characters)",
            },
          },
          required: ["message"],
        },
        temperature: 0.9,
        maxTokens: 500,
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service] Error generating outreach message:", error);
      throw new Error("Failed to generate outreach message");
    }
  }

  /**
   * Research market salary data for a specific role and location
   */
  async researchMarketSalary(
    input: SalaryResearchInput
  ): Promise<MarketSalaryData> {
    const prompt = `You are a compensation research expert. Research market salary data for the following role:

Role: ${input.roleTitle}
Location: ${input.location}
Years of Experience: ${input.yearsOfExperience}
${input.companySize ? `Company Size: ${input.companySize}` : ""}
${input.industry ? `Industry: ${input.industry}` : ""}
${input.skills?.length ? `Key Skills: ${input.skills.join(", ")}` : ""}

Provide comprehensive market salary data including:
1. Salary ranges at different percentiles (25th, 50th, 75th, 90th)
2. Key factors that impact compensation for this role
3. Comparable roles and their salary ranges

Base your analysis on current market trends, location cost of living, and industry standards.`;

    const schema = {
      type: "object",
      properties: {
        roleTitle: { type: "string" },
        location: { type: "string" },
        marketData: {
          type: "object",
          properties: {
            percentile25: { type: "number" },
            percentile50: { type: "number" },
            percentile75: { type: "number" },
            percentile90: { type: "number" },
            average: { type: "number" },
            dataPoints: { type: "number" },
            lastUpdated: { type: "string" },
          },
          required: [
            "percentile25",
            "percentile50",
            "percentile75",
            "percentile90",
            "average",
            "dataPoints",
            "lastUpdated",
          ],
        },
        factors: {
          type: "array",
          items: {
            type: "object",
            properties: {
              factor: { type: "string" },
              impact: { type: "string", enum: ["low", "medium", "high"] },
              description: { type: "string" },
            },
            required: ["factor", "impact", "description"],
          },
        },
        comparableRoles: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              salaryRange: { type: "string" },
            },
            required: ["title", "salaryRange"],
          },
        },
      },
      required: [
        "roleTitle",
        "location",
        "marketData",
        "factors",
        "comparableRoles",
      ],
    };

    const response = await this.llmProvider.generate<MarketSalaryData>({
      prompt,
      jsonSchema: schema,
      temperature: 0.3,
      maxTokens: 2000,
    });

    return response.content;
  }

  /**
   * Generate negotiation talking points and scripts
   */
  async generateNegotiationPoints(
    input: NegotiationPointsInput
  ): Promise<NegotiationTalkingPoints> {
    const prompt = `You are a career negotiation coach. Generate comprehensive negotiation talking points for:

Role: ${input.roleTitle}
Company: ${input.companyName}
Years of Experience: ${input.yearsOfExperience}
${
  input.currentOffer
    ? `Current Offer: $${input.currentOffer.toLocaleString()}`
    : ""
}
${
  input.targetSalary
    ? `Target Salary: $${input.targetSalary.toLocaleString()}`
    : ""
}

Key Achievements:
${input.keyAchievements.map((a, i) => `${i + 1}. ${a}`).join("\n")}

Technical Skills:
${input.technicalSkills.join(", ")}

${
  input.marketData
    ? `Market Data Context:
- 50th Percentile: $${input.marketData.marketData.percentile50.toLocaleString()}
- 75th Percentile: $${input.marketData.marketData.percentile75.toLocaleString()}
- 90th Percentile: $${input.marketData.marketData.percentile90.toLocaleString()}`
    : ""
}

Generate:
1. Categorized strengths and talking points based on achievements and skills
2. Specific negotiation scripts for different scenarios (initial response, counteroffer, benefits negotiation, timeline)
3. Timing strategies for different negotiation phases

Make the scripts professional, confident, and data-driven. Focus on value delivery rather than just salary numbers.`;

    const schema = {
      type: "object",
      properties: {
        strengths: {
          type: "array",
          items: {
            type: "object",
            properties: {
              category: { type: "string" },
              points: { type: "array", items: { type: "string" } },
            },
            required: ["category", "points"],
          },
        },
        scripts: {
          type: "array",
          items: {
            type: "object",
            properties: {
              scenario: { type: "string" },
              script: { type: "string" },
            },
            required: ["scenario", "script"],
          },
        },
        timingStrategies: {
          type: "array",
          items: {
            type: "object",
            properties: {
              phase: { type: "string" },
              strategy: { type: "string" },
              rationale: { type: "string" },
            },
            required: ["phase", "strategy", "rationale"],
          },
        },
      },
      required: ["strengths", "scripts", "timingStrategies"],
    };

    const response = await this.llmProvider.generate<NegotiationTalkingPoints>({
      prompt,
      jsonSchema: schema,
      temperature: 0.4,
      maxTokens: 3000,
    });

    return response.content;
  }

  /**
   * Evaluate and compare multiple compensation offers
   */
  async evaluateCompensation(
    input: CompensationEvaluationInput
  ): Promise<CompensationEvaluation> {
    const offersText = input.offers
      .map(
        (offer, idx) => `
Offer ${idx + 1} - ${offer.company}:
- Base Salary: $${offer.baseSalary.toLocaleString()}
${
  offer.signingBonus
    ? `- Signing Bonus: $${offer.signingBonus.toLocaleString()}`
    : ""
}
${
  offer.equity
    ? `- Equity: $${offer.equity.value.toLocaleString()} (${
        offer.equity.type
      }, ${offer.equity.vesting})`
    : ""
}
${
  offer.bonus
    ? `- Annual Bonus: ${
        offer.bonus.target
      }% target ($${offer.bonus.amount.toLocaleString()})`
    : ""
}
${offer.benefits ? `- PTO: ${offer.benefits.pto} days` : ""}
${offer.benefits?.health ? `- Health Insurance: ${offer.benefits.health}` : ""}
${
  offer.benefits?.retirement401k
    ? `- 401k: ${offer.benefits.retirement401k}`
    : ""
}
${offer.notes ? `- Notes: ${offer.notes}` : ""}
  `
      )
      .join("\n");

    const prioritiesText = input.priorities
      ? `
User Priorities (1-5 scale):
- Base Salary: ${input.priorities.baseSalary}
- Equity: ${input.priorities.equity}
- Work-Life Balance: ${input.priorities.workLifeBalance}
- Growth: ${input.priorities.growth}
- Stability: ${input.priorities.stability}
  `
      : "";

    const prompt = `You are a compensation analysis expert. Evaluate and compare these job offers:

${offersText}

${prioritiesText}

Provide:
1. Complete breakdown of total compensation for each offer (year 1 and year 4)
2. Detailed analysis with recommendation
3. Key considerations for decision-making
4. Risk assessment for each offer
5. Comparison of which offer is best in different categories

Calculate total compensation including all components. For equity, assume linear vesting and calculate year 1 vs year 4 values.`;

    const schema = {
      type: "object",
      properties: {
        offers: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              company: { type: "string" },
              baseSalary: { type: "number" },
              signingBonus: { type: "number" },
              equity: {
                type: "object",
                properties: {
                  value: { type: "number" },
                  vesting: { type: "string" },
                  type: { type: "string" },
                },
              },
              bonus: {
                type: "object",
                properties: {
                  target: { type: "number" },
                  amount: { type: "number" },
                },
              },
              benefits: {
                type: "object",
                properties: {
                  pto: { type: "number" },
                  health: { type: "string" },
                  retirement401k: { type: "string" },
                },
              },
              totalComp: { type: "number" },
              yearOneComp: { type: "number" },
              yearFourComp: { type: "number" },
              notes: { type: "string" },
            },
            required: [
              "id",
              "company",
              "baseSalary",
              "totalComp",
              "yearOneComp",
              "yearFourComp",
            ],
          },
        },
        analysis: {
          type: "object",
          properties: {
            recommendation: { type: "string" },
            considerations: { type: "array", items: { type: "string" } },
            riskAssessment: { type: "string" },
          },
          required: ["recommendation", "considerations", "riskAssessment"],
        },
        comparison: {
          type: "object",
          properties: {
            bestBaseSalary: { type: "string" },
            bestTotalComp: { type: "string" },
            bestEquity: { type: "string" },
            bestBenefits: { type: "string" },
          },
          required: [
            "bestBaseSalary",
            "bestTotalComp",
            "bestEquity",
            "bestBenefits",
          ],
        },
      },
      required: ["offers", "analysis", "comparison"],
    };

    const response = await this.llmProvider.generate<CompensationEvaluation>({
      prompt,
      jsonSchema: schema,
      temperature: 0.3,
      maxTokens: 3000,
    });

    return response.content;
  }

  /**
   * Compare multiple job offers with cost of living and non-financial factors
   */
  async compareOffers(
    input: OfferComparisonInput
  ): Promise<OfferComparisonResult> {
    const prompt = buildOfferComparisonPrompt(input);

    const schema = {
      type: "object",
      properties: {
        offers: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              company: { type: "string" },
              baseSalary: { type: "number" },
              signingBonus: { type: "number" },
              equity: {
                type: "object",
                properties: {
                  value: { type: "number" },
                  vesting: { type: "string" },
                  type: { type: "string" },
                },
              },
              bonus: {
                type: "object",
                properties: {
                  target: { type: "number" },
                  amount: { type: "number" },
                },
              },
              benefits: {
                type: "object",
                properties: {
                  pto: { type: "number" },
                  health: { type: "string" },
                  retirement401k: { type: "string" },
                },
              },
              location: {
                type: "object",
                properties: {
                  city: { type: "string" },
                  state: { type: "string" },
                },
                required: ["city", "state"],
              },
              remotePolicy: { type: "string" },
              nonFinancialFactors: {
                type: "object",
                properties: {
                  cultureFit: { type: "number" },
                  growthOpportunities: { type: "number" },
                  workLifeBalance: { type: "number" },
                },
                required: ["cultureFit", "growthOpportunities", "workLifeBalance"],
              },
              totalComp: { type: "number" },
              yearOneComp: { type: "number" },
              yearFourComp: { type: "number" },
              costOfLivingAdjustedComp: { type: "number" },
              negotiationRecommendation: { type: "string" },
              notes: { type: "string" },
            },
            required: [
              "id",
              "company",
              "baseSalary",
              "totalComp",
              "yearOneComp",
              "yearFourComp",
              "costOfLivingAdjustedComp",
              "negotiationRecommendation",
              "location",
              "remotePolicy",
              "nonFinancialFactors",
            ],
          },
        },
        analysis: {
          type: "object",
          properties: {
            recommendation: { type: "string" },
            considerations: { type: "array", items: { type: "string" } },
            riskAssessment: { type: "string" },
          },
          required: ["recommendation", "considerations", "riskAssessment"],
        },
        comparison: {
          type: "object",
          properties: {
            bestBaseSalary: { type: "string" },
            bestTotalComp: { type: "string" },
            bestAdjustedComp: { type: "string" },
            bestEquity: { type: "string" },
            bestBenefits: { type: "string" },
            bestWorkLifeBalance: { type: "string" },
            bestGrowth: { type: "string" },
            bestCulture: { type: "string" },
          },
          required: [
            "bestBaseSalary",
            "bestTotalComp",
            "bestAdjustedComp",
            "bestEquity",
            "bestBenefits",
            "bestWorkLifeBalance",
            "bestGrowth",
            "bestCulture",
          ],
        },
      },
      required: ["offers", "analysis", "comparison"],
    };

    const response = await this.llmProvider.generate<OfferComparisonResult>({
      prompt,
      systemPrompt: offerComparisonSystemPrompt,
      jsonSchema: schema,
      temperature: 0.3,
      maxTokens: 4000,
    });

    return response.content;
  }

  /**
   * Generate counteroffer strategy and script
   */
  async generateCounterOffer(
    input: CounterOfferInput
  ): Promise<CounterOfferStrategy> {
    const prompt = `You are a salary negotiation strategist. Create a counteroffer strategy for:

Current Offer:
- Base Salary: $${input.currentOffer.baseSalary.toLocaleString()}
${
  input.currentOffer.signingBonus
    ? `- Signing Bonus: $${input.currentOffer.signingBonus.toLocaleString()}`
    : ""
}
${
  input.currentOffer.equity
    ? `- Equity: $${input.currentOffer.equity.toLocaleString()}`
    : ""
}
${
  input.currentOffer.bonus
    ? `- Bonus: $${input.currentOffer.bonus.toLocaleString()}`
    : ""
}

Target Salary: $${input.targetSalary.toLocaleString()}

Market Data:
- 50th Percentile: $${input.marketData.marketData.percentile50.toLocaleString()}
- 75th Percentile: $${input.marketData.marketData.percentile75.toLocaleString()}
- 90th Percentile: $${input.marketData.marketData.percentile90.toLocaleString()}

Justification Points:
${input.justification.map((j, i) => `${i + 1}. ${j}`).join("\n")}

Generate:
1. A specific counteroffer with breakdown (base, bonus, equity, signing bonus)
2. Professional justification statement
3. Alternative requests if they can't meet the full counteroffer
4. Walk-away point based on market data
5. Complete negotiation script

The counteroffer should be ambitious but reasonable, backed by market data and value proposition.`;

    const schema = {
      type: "object",
      properties: {
        counterOffer: {
          type: "object",
          properties: {
            baseSalary: { type: "number" },
            signingBonus: { type: "number" },
            equity: { type: "number" },
            bonus: { type: "number" },
            totalValue: { type: "number" },
          },
          required: ["baseSalary", "totalValue"],
        },
        justification: { type: "string" },
        alternativeRequests: { type: "array", items: { type: "string" } },
        walkAwayPoint: { type: "number" },
        script: { type: "string" },
      },
      required: [
        "counterOffer",
        "justification",
        "alternativeRequests",
        "walkAwayPoint",
        "script",
      ],
    };

    const response = await this.llmProvider.generate<CounterOfferStrategy>({
      prompt,
      jsonSchema: schema,
      temperature: 0.4,
      maxTokens: 2000,
    });

    return response.content;
  }

  // Generate insights about document performance
  async generateDocumentPerformanceInsights(context: {
    resumePerformance: Array<{
      id: string;
      name: string;
      templateType: string;
      totalApplications: number;
      interviewRate: number;
      offerRate: number;
      structure: {
        hasObjective: boolean;
        experienceCount: number;
        skillsCount: number;
        educationCount: number;
      };
      industries: string[];
    }>;
    coverLetterPerformance: Array<{
      id: string;
      name: string;
      tone: string | null;
      totalApplications: number;
      interviewRate: number;
      offerRate: number;
      contentLength: number;
      industries: string[];
    }>;
    totalJobs: number;
    overallStats: {
      totalInterviews: number;
      totalOffers: number;
    };
  }): Promise<{
    summary: string;
    resumeInsights: Array<{
      finding: string;
      recommendation: string;
      impact: "high" | "medium" | "low";
    }>;
    coverLetterInsights: Array<{
      finding: string;
      recommendation: string;
      impact: "high" | "medium" | "low";
    }>;
    successFactors: string[];
    improvementAreas: string[];
  }> {
    const prompt = `You are an expert career coach and resume/cover letter specialist. Analyze the following document performance data and provide actionable insights about what elements drive success (higher interview and offer rates).

## Performance Data

### Resume Performance:
${context.resumePerformance
  .map(
    (r) => `
- "${r.name}" (${r.templateType} template):
  - Applications: ${r.totalApplications}
  - Interview Rate: ${r.interviewRate}%
  - Offer Rate: ${r.offerRate}%
  - Has Summary/Objective: ${r.structure.hasObjective}
  - Experience Entries: ${r.structure.experienceCount}
  - Skills Listed: ${r.structure.skillsCount}
  - Education Entries: ${r.structure.educationCount}
  - Industries Applied: ${r.industries.join(", ") || "Various"}
`
  )
  .join("\n")}

### Cover Letter Performance:
${context.coverLetterPerformance
  .map(
    (cl) => `
- "${cl.name}" (${cl.tone || "neutral"} tone):
  - Applications: ${cl.totalApplications}
  - Interview Rate: ${cl.interviewRate}%
  - Offer Rate: ${cl.offerRate}%
  - Content Length: ${cl.contentLength} characters
  - Industries Applied: ${cl.industries.join(", ") || "Various"}
`
  )
  .join("\n")}

### Overall Stats:
- Total Job Applications: ${context.totalJobs}
- Total Interviews: ${context.overallStats.totalInterviews}
- Total Offers: ${context.overallStats.totalOffers}

## Analysis Instructions:
1. Compare performance across different documents to identify patterns
2. Look for correlations between document characteristics (format, length, structure) and success rates
3. Identify what elements in top-performing documents may be driving success
4. Provide specific, actionable recommendations for improvement
5. Consider industry-specific patterns if visible

Provide your analysis in JSON format with:
- summary: A 2-3 sentence overview of the key findings
- resumeInsights: Array of insights about resume performance (finding, recommendation, impact level)
- coverLetterInsights: Array of insights about cover letter performance (finding, recommendation, impact level)
- successFactors: List of elements that appear to drive success
- improvementAreas: List of areas that need improvement`;

    const schema = {
      type: "object" as const,
      properties: {
        summary: { type: "string" },
        resumeInsights: {
          type: "array",
          items: {
            type: "object",
            properties: {
              finding: { type: "string" },
              recommendation: { type: "string" },
              impact: { type: "string", enum: ["high", "medium", "low"] },
            },
            required: ["finding", "recommendation", "impact"],
          },
        },
        coverLetterInsights: {
          type: "array",
          items: {
            type: "object",
            properties: {
              finding: { type: "string" },
              recommendation: { type: "string" },
              impact: { type: "string", enum: ["high", "medium", "low"] },
            },
            required: ["finding", "recommendation", "impact"],
          },
        },
        successFactors: { type: "array", items: { type: "string" } },
        improvementAreas: { type: "array", items: { type: "string" } },
      },
      required: [
        "summary",
        "resumeInsights",
        "coverLetterInsights",
        "successFactors",
        "improvementAreas",
      ],
    };

    const response = await this.llmProvider.generate<{
      summary: string;
      resumeInsights: Array<{
        finding: string;
        recommendation: string;
        impact: "high" | "medium" | "low";
      }>;
      coverLetterInsights: Array<{
        finding: string;
        recommendation: string;
        impact: "high" | "medium" | "low";
      }>;
      successFactors: string[];
      improvementAreas: string[];
    }>({
      prompt,
      jsonSchema: schema,
      temperature: 0.5,
      maxTokens: 2000,
    });

    return response.content;
  }

  /**
   * Generate comprehensive career path simulation
   */
  async simulateCareerPaths(
    input: CareerPathSimulationInput,
    userProfile?: UserProfileContext
  ): Promise<CareerPathSimulationResult> {
    try {
      const prompt = this.buildCareerPathSimulationPrompt(input, userProfile);

      const response = await this.llmProvider.generate<CareerPathSimulationResult>({
        prompt,
        systemPrompt: CAREER_PATH_SIMULATION_SYSTEM_PROMPT,
        jsonSchema: CAREER_PATH_SIMULATION_SCHEMA,
        temperature: 0.4,  // Balance creativity with consistency
        maxTokens: 8000,   // Large output for comprehensive simulation
      });

      // Add metadata
      const result = response.content;
      const generatedAt = new Date().toISOString();
      const validUntil = new Date();
      validUntil.setDate(validUntil.getDate() + 7); // 1 week validity

      result.metadata = {
        generatedAt,
        validUntil: validUntil.toISOString(),
        confidenceLevel: 75, // Default confidence
        dataSources: ['Gemini AI Analysis', 'Market Trends 2024-2025']
      };

      return result;
    } catch (error) {
      console.error('[AI Service] Error simulating career paths:', error);
      throw new Error('Failed to generate career path simulation');
    }
  }

  /**
   * Build career path simulation prompt
   */
  private buildCareerPathSimulationPrompt(
    input: CareerPathSimulationInput,
    userProfile?: UserProfileContext
  ): string {
    return `Generate a comprehensive career path simulation for the following profile:

CURRENT SITUATION:
- Current Role: ${input.currentRole}
- Years of Experience: ${input.yearsOfExperience}
- Current Salary: $${input.currentSalary.toLocaleString()}
- Industry: ${input.industry}
- Location: ${input.location}
${input.companySize ? `- Company Size: ${input.companySize}` : ''}
${input.companyGrowthStage ? `- Company Growth Stage: ${input.companyGrowthStage}` : ''}

${input.targetRole ? `TARGET ROLE: ${input.targetRole}` : 'TARGET: Optimize career growth'}

USER SUCCESS CRITERIA (1-10 scale):
- Work-Life Balance: ${input.successCriteria.workLifeBalance}/10
- Learning Opportunities: ${input.successCriteria.learningOpportunities}/10
- Impact: ${input.successCriteria.impact}/10
- Salary Growth: ${input.successCriteria.salaryGrowth}/10
- Title Progression: ${input.successCriteria.titleProgression}/10

${userProfile ? `
USER BACKGROUND:
- Skills: ${userProfile.skills.join(', ')}
- Education: ${userProfile.education.join(', ')}
- Work History:
${userProfile.workHistory.map(w => `  - ${w.title} at ${w.company} (${w.years} years)`).join('\n')}
` : ''}

${input.offerDetails ? `
PENDING OFFER:
- Base Salary: $${input.offerDetails.baseSalary.toLocaleString()}
${input.offerDetails.equity ? `- Equity Value: $${input.offerDetails.equity.toLocaleString()}` : ''}
${input.offerDetails.bonus ? `- Bonus: $${input.offerDetails.bonus.toLocaleString()}` : ''}
` : ''}

GENERATE:
1. **3-5 Distinct Career Paths:**
   - Individual Contributor (Specialist Track)
   - Management Track
   - Entrepreneurial/Startup Track
   - (Industry-specific paths as appropriate)

2. **For Each Path:**
   - Realistic 5-year milestones (title, salary, skills, probability of attainment 0-100)
   - Realistic 10-year milestones
   - Salary projections with best/average/worst case scenarios for years 1, 3, 5, 7, 10
   - Total earnings over 5 and 10 years (sum of all years)
   - Lifetime earnings estimate (assume 40-year career, extrapolate conservatively)
   - Success criteria alignment scores (0-100 for each criterion)
   - Risk factors and mitigation strategies

3. **Decision Points:**
   - Critical junctures where paths diverge (e.g., "Stay IC vs. Move to Management at Year 3")
   - Impact of each decision on long-term outcomes
   - Recommendations based on user's success criteria weights

4. **Industry Context:**
   - Current trends affecting ${input.industry}
   - Economic outlook and demand forecast for 2024-2035
   - Technology/disruption risks
   - Growth opportunities

5. **Recommendation:**
   - Optimal next role based on long-term goals and user success criteria
   - Specific action steps
   - Skills to develop
   - Timeline for transitions

6. **Comparison Matrix:**
   - Compare paths across key metrics (5Y earnings, 10Y earnings, work-life balance, learning, impact, risk level)

IMPORTANT GUIDELINES:
- Base salary growth on realistic market trends: 3-7% annually for stable roles, 15-30% for promotions
- Account for industry-specific growth rates (AI/ML roles growing faster, traditional roles slower)
- Consider current market conditions (2024-2025) and inflation
- Factor in company growth stage impact on equity appreciation and career acceleration
- Be realistic about probability distributions - most careers follow average case, not best case
- Probability of attainment should decrease for ambitious milestones (90+ for Year 1, 70+ for Year 5, 50+ for Year 10)
- Lifetime earnings should account for career plateau, diminishing returns after peak earning years
- Success criteria scores should genuinely reflect trade-offs (high salary growth often means lower work-life balance)`;
  }
}

// Career Path Simulation System Prompt
const CAREER_PATH_SIMULATION_SYSTEM_PROMPT = `You are an expert career strategist and data analyst specializing in long-term career planning and compensation forecasting.

Your expertise includes:
- Career trajectory modeling across industries
- Salary growth projections based on market trends
- Industry trend analysis and economic forecasting
- Skills gap identification and development planning
- Risk assessment for career decisions
- Work-life balance and quality-of-life factors

When generating career path simulations:
1. Base projections on realistic market data and industry trends (2024-2035)
2. Account for economic cycles, technology disruption, and industry evolution
3. Provide probability distributions (best/average/worst case) with realistic confidence intervals
4. Identify critical decision points where career paths diverge significantly
5. Consider company growth stage impact on equity value and career acceleration
6. Factor in user's custom success criteria when making recommendations
7. Provide actionable next steps and skill development recommendations
8. Be transparent about assumptions and data limitations

Use conservative estimates for salary growth (3-7% annually in stable roles, 15-30% for promotions).
Account for industry-specific trends (e.g., AI/ML roles growing faster, traditional roles slower).
Consider macroeconomic factors like inflation, market volatility, and recession risks.`;

// Career Path Simulation JSON Schema
const CAREER_PATH_SIMULATION_SCHEMA = {
  type: "object",
  properties: {
    trajectories: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        properties: {
          pathName: { type: "string" },
          description: { type: "string" },
          fiveYearMilestones: {
            type: "array",
            items: {
              type: "object",
              properties: {
                year: { type: "number" },
                title: { type: "string" },
                salary: { type: "number" },
                totalComp: { type: "number" },
                description: { type: "string" },
                skillsRequired: { type: "array", items: { type: "string" } },
                probabilityOfAttainment: { type: "number", minimum: 0, maximum: 100 }
              },
              required: ["year", "title", "salary", "totalComp", "description", "skillsRequired", "probabilityOfAttainment"]
            }
          },
          fiveYearSalaryProjection: {
            type: "array",
            items: {
              type: "object",
              properties: {
                year: { type: "number" },
                bestCase: { type: "number" },
                averageCase: { type: "number" },
                worstCase: { type: "number" },
                marketPercentile: { type: "number" }
              },
              required: ["year", "bestCase", "averageCase", "worstCase", "marketPercentile"]
            }
          },
          fiveYearTotalEarnings: {
            type: "object",
            properties: {
              bestCase: { type: "number" },
              averageCase: { type: "number" },
              worstCase: { type: "number" },
              assumptions: { type: "array", items: { type: "string" } }
            },
            required: ["bestCase", "averageCase", "worstCase"]
          },
          tenYearMilestones: {
            type: "array",
            items: {
              type: "object",
              properties: {
                year: { type: "number" },
                title: { type: "string" },
                salary: { type: "number" },
                totalComp: { type: "number" },
                description: { type: "string" },
                skillsRequired: { type: "array", items: { type: "string" } },
                probabilityOfAttainment: { type: "number", minimum: 0, maximum: 100 }
              },
              required: ["year", "title", "salary", "totalComp", "description", "skillsRequired", "probabilityOfAttainment"]
            }
          },
          tenYearSalaryProjection: {
            type: "array",
            items: {
              type: "object",
              properties: {
                year: { type: "number" },
                bestCase: { type: "number" },
                averageCase: { type: "number" },
                worstCase: { type: "number" },
                marketPercentile: { type: "number" }
              },
              required: ["year", "bestCase", "averageCase", "worstCase", "marketPercentile"]
            }
          },
          tenYearTotalEarnings: {
            type: "object",
            properties: {
              bestCase: { type: "number" },
              averageCase: { type: "number" },
              worstCase: { type: "number" },
              assumptions: { type: "array", items: { type: "string" } }
            },
            required: ["bestCase", "averageCase", "worstCase"]
          },
          lifetimeEarnings: {
            type: "object",
            properties: {
              bestCase: { type: "number" },
              averageCase: { type: "number" },
              worstCase: { type: "number" },
              assumptions: { type: "array", items: { type: "string" } }
            },
            required: ["bestCase", "averageCase", "worstCase", "assumptions"]
          },
          successCriteriaScore: {
            type: "object",
            properties: {
              workLifeBalance: { type: "number", minimum: 0, maximum: 100 },
              learningOpportunities: { type: "number", minimum: 0, maximum: 100 },
              impact: { type: "number", minimum: 0, maximum: 100 },
              salaryGrowth: { type: "number", minimum: 0, maximum: 100 },
              titleProgression: { type: "number", minimum: 0, maximum: 100 },
              overall: { type: "number", minimum: 0, maximum: 100 }
            },
            required: ["workLifeBalance", "learningOpportunities", "impact", "salaryGrowth", "titleProgression", "overall"]
          },
          riskFactors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                factor: { type: "string" },
                severity: { type: "string", enum: ["high", "medium", "low"] },
                mitigation: { type: "string" }
              },
              required: ["factor", "severity", "mitigation"]
            }
          }
        },
        required: ["pathName", "description", "fiveYearMilestones", "fiveYearSalaryProjection", "fiveYearTotalEarnings",
                   "tenYearMilestones", "tenYearSalaryProjection", "tenYearTotalEarnings", "lifetimeEarnings",
                   "successCriteriaScore", "riskFactors"]
      }
    },
    decisionPoints: {
      type: "array",
      items: {
        type: "object",
        properties: {
          year: { type: "number" },
          title: { type: "string" },
          decision: { type: "string" },
          pathDivergence: { type: "string" },
          impact: { type: "string", enum: ["high", "medium", "low"] },
          recommendation: { type: "string" }
        },
        required: ["year", "title", "decision", "pathDivergence", "impact", "recommendation"]
      }
    },
    recommendation: {
      type: "object",
      properties: {
        optimalPath: { type: "string" },
        reasoning: { type: "string" },
        nextSteps: { type: "array", items: { type: "string" } },
        alternativePaths: { type: "array", items: { type: "string" } }
      },
      required: ["optimalPath", "reasoning", "nextSteps", "alternativePaths"]
    },
    industryContext: {
      type: "object",
      properties: {
        trends: { type: "array", items: { type: "string" } },
        economicOutlook: { type: "string" },
        demandForecast: { type: "string" },
        disruptionRisks: { type: "array", items: { type: "string" } }
      },
      required: ["trends", "economicOutlook", "demandForecast", "disruptionRisks"]
    },
    comparisonMatrix: {
      type: "array",
      items: {
        type: "object",
        properties: {
          criteria: { type: "string" },
          paths: { type: "object", additionalProperties: { type: "number" } }
        },
        required: ["criteria", "paths"]
      }
    }
  },
  required: ["trajectories", "decisionPoints", "recommendation", "industryContext", "comparisonMatrix"]
};

export const aiService = new AIService();
