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
import { cleanHtmlForExtraction, generateJobExtractionPrompt, validateExtractedData } from "./llm/prompts/url.prompts";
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
  CompanyNewsInput,
  CompanyNewsOutput,
  JobMatchingInput,
  JobMatchingOutput,
  SkillsGapInput,
  SkillsGapOutput,
  InterviewInsightsInput,
  InterviewInsightsOutput,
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
  category: 'technical' | 'behavioral' | 'cultural' | 'situational';
  difficulty: 'easy' | 'medium' | 'hard';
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
  readinessLevel: 'needs-practice' | 'good' | 'excellent';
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
            description: "Company name"
          },
          companySize: {
            type: "string",
            description: "Company size - CRITICAL: MAX 50 CHARACTERS. Provide only the size value (e.g., '10,000+', 'Enterprise', 'Mid-size', '500-1000'). Do NOT include redundant words like 'employees' - just the size number or category."
          },
          industry: {
            type: "string",
            description: "Industry sector - can be a few words (e.g., 'Cloud Computing', 'Technology', 'Financial Services')"
          },
          location: {
            type: "string",
            description: "Headquarters location (city, state/country) - can include full address if helpful"
          },
          website: {
            type: "string",
            description: "Company website URL"
          },
          description: {
            type: "string",
            description: "Company overview including recent news and summary - 2-3 sentences, 100-150 words, provide comprehensive information"
          },
          mission: {
            type: "string",
            description: "Mission statement and core values - 2-3 sentences, 100-150 words, provide detailed information"
          },
          leadership: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                title: { type: "string" }
              },
              required: ["name", "title"]
            },
            description: "Key executives and leadership team - 3-5 entries, include full names and titles"
          },
          productsAndServices: {
            type: "array",
            items: { type: "string" },
            description: "Main products or services - 5-8 items, can be descriptive (e.g., 'Cloud Infrastructure Services', 'Machine Learning Platforms')"
          },
          competitiveLandscape: {
            type: "string",
            description: "Market position and differentiators - 2-3 sentences, 100-150 words, provide detailed competitive analysis"
          },
          contactInfo: {
            type: "object",
            properties: {
              email: { type: "string", description: "Company email address" },
              phone: { type: "string", description: "Company phone number" },
              address: { type: "string", description: "Company address" }
            }
          },
          socialMedia: {
            type: "object",
            properties: {
              linkedin: { type: "string", description: "LinkedIn URL or handle (e.g., 'linkedin.com/company/amazon' or '@amazon')" },
              twitter: { type: "string", description: "Twitter/X handle (e.g., '@amazon' or 'twitter.com/amazon')" }
            }
          }
        },
        required: ["companyName", "description", "mission", "competitiveLandscape"]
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

  async getEditingSuggestions(input: { content: string; type: string }): Promise<any> {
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
  async getInterviewInsights(input: InterviewInsightsInput): Promise<InterviewInsightsOutput> {
    try {
      const prompt = buildInterviewInsightsPrompt(input);

      const response = await this.llmProvider.generate<InterviewInsightsOutput>({
        prompt,
        systemPrompt: interviewInsightsSystemPrompt,
        jsonSchema: interviewInsightsSchema,
        temperature: 0.5, // Moderate temperature for balanced analysis
        maxTokens: 8000, // Increased from 4000 to handle comprehensive interview insights
      });

      return response.content;
    } catch (error) {
      console.error("[AI Service - Interview Insights Error]", error);
      throw new Error("Failed to get interview insights");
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
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Cache-Control': 'max-age=0',
          'Referer': parsedUrl.origin, // Set referer to the same origin
        },
        redirect: 'follow', // Follow redirects
      });

      if (!response.ok) {
        // Provide more detailed error information
        const errorText = response.status === 400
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
        systemPrompt: "You are a job posting data extraction assistant. Extract structured job information from HTML content and return valid JSON only.",
        temperature: 0.3,
        maxTokens: 2000,
      });

      // Parse the response
      let extractedData;
      try {
        // Try to parse as JSON
        extractedData = typeof llmResponse.content === 'string'
          ? JSON.parse(llmResponse.content)
          : llmResponse.content;
      } catch (parseError) {
        // If parsing fails, try to extract JSON from the response
        const content = typeof llmResponse.content === 'string'
          ? llmResponse.content
          : JSON.stringify(llmResponse.content);

        // Remove markdown code blocks if present
        let cleaned = content.trim();
        cleaned = cleaned.replace(/```json\n?/g, '');
        cleaned = cleaned.replace(/```\n?/g, '');
        cleaned = cleaned.trim();

        // Try to find JSON object in the response
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          extractedData = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error('No valid JSON found in LLM response');
        }
      }

      // Validate and sanitize the extracted data
      const validatedData = validateExtractedData(extractedData);

      return validatedData;
    } catch (error) {
      console.error("[AI Service - Extract Job From URL Error]", error);
      throw new Error(`Failed to extract job from URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
      const { question, questionCategory, response, jobTitle, companyName } = input;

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
          alternativeApproaches: { type: "array", items: { type: "string" } }
        },
        required: ["score", "strengths", "improvements", "detailedFeedback"]
      };

      const aiResponse = await this.llmProvider.generate({
        prompt,
        systemPrompt: "You are an expert interview coach who provides structured JSON feedback.",
        temperature: 0.3,
        maxTokens: 4000,
        jsonSchema: analysisSchema // <--- ADDING THIS FIXES EVERYTHING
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
  async generateMockInterviewQuestions(input: GenerateQuestionsInput): Promise<InterviewQuestion[]> {
    const {
      jobTitle,
      companyName,
      jobDescription,
      insightsData,
      numberOfQuestions = 5
    } = input;

    // Build context from insights if available
    let insightsContext = '';
    if (insightsData) {
      insightsContext = `
COMPANY INTERVIEW INSIGHTS:
- Interview Culture: ${insightsData.companySpecificInsights?.interviewCulture || 'Not available'}
- Valued Traits: ${insightsData.companySpecificInsights?.valuedTraits?.join(', ') || 'Not available'}
- Common Interview Formats: ${insightsData.companySpecificInsights?.interviewFormats?.join(', ') || 'Not available'}

COMMON QUESTIONS AT THIS COMPANY:
${insightsData.commonQuestions?.slice(0, 5).map((q: any) => `- ${q.question} (${q.category})`).join('\n') || 'Not available'}
`;
    }

    const prompt = mockInterviewPrompts.generateQuestions({
      jobTitle,
      companyName,
      jobDescription,
      insightsContext,
      numberOfQuestions
    });

    try {
      const response = await this.llmProvider.generate<{ questions: InterviewQuestion[] }>({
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
                    enum: ["behavioral", "technical", "cultural", "situational"]
                  },
                  difficulty: {
                    type: "string",
                    enum: ["easy", "medium", "hard"]
                  },
                  expectedPoints: {
                    type: "array",
                    items: { type: "string" }
                  }
                },
                required: ["id", "question", "category", "difficulty"]
              }
            }
          },
          required: ["questions"]
        }
      });

      return response.content.questions || [];
    } catch (error) {
      console.error('[AI Service] Error generating mock interview questions:', error);
      throw new Error('Failed to generate interview questions');
    }
  }

  /**
   * Evaluate a mock interview response
   */
  async evaluateMockInterviewResponse(input: EvaluateResponseInput): Promise<ResponseFeedback> {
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
              items: { type: "string" }
            },
            improvements: {
              type: "array",
              items: { type: "string" }
            },
            detailedFeedback: { type: "string" }
          },
          required: ["score", "strengths", "improvements", "detailedFeedback"]
        }
      });

      return {
        score: response.content.score || 0,
        strengths: response.content.strengths || [],
        improvements: response.content.improvements || [],
        detailedFeedback: response.content.detailedFeedback || ''
      };
    } catch (error) {
      console.error('[AI Service] Error evaluating mock interview response:', error);
      throw new Error('Failed to evaluate interview response');
    }
  }

  /**
   * Generate mock interview performance summary
   */
  async generateMockInterviewSummary(input: GenerateSummaryInput): Promise<PerformanceSummary> {
    const { jobTitle, companyName, responses } = input;

    const responsesText = responses.map((r, i) => `
QUESTION ${i + 1} (${r.category}):
${r.question}

CANDIDATE'S RESPONSE:
${r.response}

FEEDBACK RECEIVED:
- Score: ${r.feedback.score}/100
- Strengths: ${r.feedback.strengths.join(', ')}
- Improvements: ${r.feedback.improvements.join(', ')}
- Detailed: ${r.feedback.detailedFeedback}
`).join('\n---\n');

    const prompt = mockInterviewPrompts.generateSummary({
      jobTitle,
      companyName,
      responsesText,
      totalQuestions: responses.length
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
                situational: { type: "number", minimum: 0, maximum: 100 }
              }
            },
            strengths: {
              type: "array",
              items: { type: "string" }
            },
            areasForImprovement: {
              type: "array",
              items: { type: "string" }
            },
            confidenceTips: {
              type: "array",
              items: { type: "string" }
            },
            readinessLevel: {
              type: "string",
              enum: ["needs-practice", "good", "excellent"]
            },
            detailedAnalysis: { type: "string" }
          },
          required: ["overallScore", "categoryScores", "strengths", "areasForImprovement", "confidenceTips", "readinessLevel", "detailedAnalysis"]
        }
      });

      return {
        overallScore: response.content.overallScore || 0,
        categoryScores: response.content.categoryScores || {},
        strengths: response.content.strengths || [],
        areasForImprovement: response.content.areasForImprovement || [],
        confidenceTips: response.content.confidenceTips || [],
        readinessLevel: response.content.readinessLevel || 'needs-practice',
        detailedAnalysis: response.content.detailedAnalysis || ''
      };
    } catch (error) {
      console.error('[AI Service] Error generating mock interview summary:', error);
      throw new Error('Failed to generate performance summary');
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
      console.error('[AI Service] Error generating LinkedIn message:', error);
      throw new Error('Failed to generate LinkedIn message');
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
      const response = await this.llmProvider.generate<LinkedInProfileOptimizationOutput>({
        prompt,
        systemPrompt: linkedinOptimizationSystemPrompt,
        jsonSchema: linkedinOptimizationSchema,
        temperature: 0.7,
        maxTokens: 2000,
      });
      return response.content;
    } catch (error) {
      console.error('[AI Service] Error generating LinkedIn optimization:', error);
      throw new Error('Failed to generate LinkedIn optimization suggestions');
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
      const response = await this.llmProvider.generate<NetworkingStrategyOutput>({
        prompt,
        systemPrompt: networkingStrategySystemPrompt,
        jsonSchema: networkingStrategySchema,
        temperature: 0.8,
        maxTokens: 2500,
      });
      return response.content;
    } catch (error) {
      console.error('[AI Service] Error generating networking strategy:', error);
      throw new Error('Failed to generate networking strategy');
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
      const response = await this.llmProvider.generate<ContentSharingStrategyOutput>({
        prompt,
        systemPrompt: contentSharingSystemPrompt,
        jsonSchema: contentSharingStrategySchema,
        temperature: 0.7,
        maxTokens: 2000,
      });
      return response.content;
    } catch (error) {
      console.error('[AI Service] Error generating content sharing strategy:', error);
      throw new Error('Failed to generate content sharing strategy');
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
      const response = await this.llmProvider.generate<NetworkingCampaignOutput>({
        prompt,
        systemPrompt: networkingCampaignSystemPrompt,
        jsonSchema: networkingCampaignSchema,
        temperature: 0.8,
        maxTokens: 3000,
      });
      return response.content;
    } catch (error) {
      console.error('[AI Service] Error generating networking campaign:', error);
      throw new Error('Failed to generate networking campaign');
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
      console.error("[AI Service] Error generating interview analytics insights:", error);
      throw new Error("Failed to generate interview analytics insights");
    }
  }

async generateFollowUpEmail(input: FollowUpEmailInput): Promise<FollowUpEmailOutput> {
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
      throw new Error('Job opportunity not found');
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

    console.log('[AI Service] Generating follow-up email with prompt length:', prompt.length);

    // Define the JSON schema for the response
    const responseSchema = {
      type: "object",
      properties: {
        subject: {
          type: "string",
          description: "The email subject line"
        },
        body: {
          type: "string",
          description: "The complete email body with proper formatting"
        }
      },
      required: ["subject", "body"]
    };

    // Call LLM provider with proper format
    const result = await this.llmProvider.generate<{ subject: string; body: string }>({
      prompt: prompt,
      temperature: 0.7, // Slightly creative but still professional
      maxTokens: 1000, // Enough for a professional email
      jsonSchema: responseSchema, // Request JSON response
    });

    console.log('[AI Service] Received response content:', result.content);

    if (!result || !result.content) {
      throw new Error('Empty response from AI service');
    }

    // The content is already typed as { subject: string; body: string }
    const emailContent = result.content;
    
    // Validate the response has required fields
    if (!emailContent.subject || !emailContent.body) {
      console.error('[AI Service] Invalid response structure:', emailContent);
      throw new Error('Invalid response structure - missing subject or body');
    }

    console.log('[AI Service] Parsed email - Subject:', emailContent.subject);

    // Get suggested timing and tips based on email type
    let suggestedTiming = '';
    let tips: string[] = [];

    switch (input.type) {
      case 'thank_you':
        suggestedTiming = 'Send within 24 hours of the interview';
        tips = [
          'Send within 24 hours while the interview is still fresh',
          'Keep it concise - aim for 3-4 short paragraphs',
          'Mention specific conversation points to show you were engaged',
          'Proofread carefully before sending',
          'If you met multiple interviewers, send personalized emails to each',
        ];
        break;
      case 'status_inquiry':
        suggestedTiming = 'Send 1-2 weeks after the expected timeline or last contact';
        tips = [
          'Wait at least 1-2 weeks past the expected timeline before following up',
          'Keep the tone professional and patient',
          'Reiterate your interest without seeming desperate',
          'Make it easy for them to respond with a simple update',
          'If no response after 1 week, consider one more gentle follow-up',
        ];
        break;
      case 'feedback_request':
        suggestedTiming = 'Send within a few days after receiving a rejection';
        tips = [
          'Only request feedback after receiving a rejection',
          'Keep expectations low - many companies have policies against providing detailed feedback',
          'Express genuine interest in professional growth',
          'Thank them for their time regardless of whether they provide feedback',
          'Use any feedback constructively for future interviews',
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
    console.error('[AI Service] Generate Follow-Up Email Error:', error);
    
    // Provide more specific error message
    if (error instanceof Error) {
      throw new Error(`Failed to generate follow-up email: ${error.message}`);
    }
    throw new Error('Failed to generate follow-up email');
  }
}

private buildFollowUpEmailPrompt(
  input: FollowUpEmailInput,
  job: { title: string; company: string; description: string | null },
  userProfile: { firstName: string | null; lastName: string | null; email: string | null } | null
): string {
  const userName = userProfile?.firstName && userProfile?.lastName
    ? `${userProfile.firstName} ${userProfile.lastName}`
    : '[Your Name]';

  const baseContext = `
You are a professional career coach helping a job seeker write a follow-up email after an interview.

Job Details:
- Position: ${job.title}
- Company: ${job.company}
${input.interviewerName ? `- Interviewer: ${input.interviewerName}${input.interviewerTitle ? ` (${input.interviewerTitle})` : ''}` : ''}
${input.interviewDate ? `- Interview Date: ${input.interviewDate}` : ''}

Interview Context:
${input.conversationReferences}
${input.specificTopics ? `\nSpecific Topics Discussed: ${input.specificTopics}` : ''}
${input.nextSteps ? `\nMentioned Next Steps: ${input.nextSteps}` : ''}

User's Name: ${userName}
`;

  let specificInstructions = '';

  switch (input.type) {
    case 'thank_you':
      specificInstructions = `
Generate a professional thank-you email with the following requirements:

1. **Subject Line**: Create a clear, professional subject line (e.g., "Thank You - ${job.title} Interview")

2. **Email Body Structure**:
   - Opening: Express sincere gratitude for the interviewer's time
   - Body Paragraph 1: Reference specific conversation points from the interview context provided
   - Body Paragraph 2: Reiterate your enthusiasm and how your skills align with the role
   - Body Paragraph 3 (if applicable): Mention next steps if they were discussed
   - Closing: Professional sign-off with continued interest

3. **Tone**: Warm, professional, enthusiastic but not desperate

4. **Length**: 200-300 words total

5. **Personalization**: 
   - Use the interviewer's name if provided (${input.interviewerName || 'Hiring Manager'})
   - Reference specific topics discussed
   - Connect your background to what was discussed

IMPORTANT: Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks, no extra text):
{
  "subject": "the subject line here",
  "body": "the complete email body with proper formatting and line breaks using \\n for newlines"
}
`;
      break;

    case 'status_inquiry':
      specificInstructions = `
Generate a professional status inquiry email with the following requirements:

1. **Subject Line**: Create a polite subject line (e.g., "Following Up: ${job.title} Application")

2. **Email Body Structure**:
   - Opening: Polite greeting to ${input.interviewerName || 'the hiring team'}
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

    case 'feedback_request':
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
    cleanText = cleanText.replace(/```json\s*/g, '');
    cleanText = cleanText.replace(/```\s*/g, '');
    cleanText = cleanText.replace(/^```/g, '');
    cleanText = cleanText.replace(/```$/g, '');
    
    // Try to find JSON object if there's extra text
    const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleanText = jsonMatch[0];
    }

    console.log('[AI Service] Attempting to parse JSON (first 200 chars):', cleanText.substring(0, 200));

    const parsed = JSON.parse(cleanText);

    // Validate parsed response
    if (!parsed.subject || !parsed.body) {
      throw new Error('Invalid response structure - missing subject or body');
    }

    // Get suggested timing and tips based on email type
    let suggestedTiming = '';
    let tips: string[] = [];

    switch (emailType) {
      case 'thank_you':
        suggestedTiming = 'Send within 24 hours of the interview';
        tips = [
          'Send within 24 hours while the interview is still fresh',
          'Keep it concise - aim for 3-4 short paragraphs',
          'Mention specific conversation points to show you were engaged',
          'Proofread carefully before sending',
          'If you met multiple interviewers, send personalized emails to each',
        ];
        break;
      case 'status_inquiry':
        suggestedTiming = 'Send 1-2 weeks after the expected timeline or last contact';
        tips = [
          'Wait at least 1-2 weeks past the expected timeline before following up',
          'Keep the tone professional and patient',
          'Reiterate your interest without seeming desperate',
          'Make it easy for them to respond with a simple update',
          'If no response after 1 week, consider one more gentle follow-up',
        ];
        break;
      case 'feedback_request':
        suggestedTiming = 'Send within a few days after receiving a rejection';
        tips = [
          'Only request feedback after receiving a rejection',
          'Keep expectations low - many companies have policies against providing detailed feedback',
          'Express genuine interest in professional growth',
          'Thank them for their time regardless of whether they provide feedback',
          'Use any feedback constructively for future interviews',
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
    console.error('[AI Service] Error parsing follow-up email response:', error);
    console.error('[AI Service] Raw text (first 500 chars):', text.substring(0, 500));
    
    if (error instanceof SyntaxError) {
      throw new Error('Failed to parse AI response as JSON. The AI may have returned invalid JSON.');
    }
    
    throw new Error('Failed to parse AI response for follow-up email');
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
      console.error('[AI Service] Error generating informational interview outreach:', error);
      throw new Error('Failed to generate outreach message');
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
      console.error('[AI Service] Error generating informational interview preparation:', error);
      throw new Error('Failed to generate preparation framework');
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
      console.error('[AI Service] Error generating informational interview follow-up:', error);
      throw new Error('Failed to generate follow-up message');
    }
  }

  
/**
 * Research market salary data for a specific role and location
 */
async researchMarketSalary(input: SalaryResearchInput): Promise<MarketSalaryData> {
  const prompt = `You are a compensation research expert. Research market salary data for the following role:

Role: ${input.roleTitle}
Location: ${input.location}
Years of Experience: ${input.yearsOfExperience}
${input.companySize ? `Company Size: ${input.companySize}` : ''}
${input.industry ? `Industry: ${input.industry}` : ''}
${input.skills?.length ? `Key Skills: ${input.skills.join(', ')}` : ''}

Provide comprehensive market salary data including:
1. Salary ranges at different percentiles (25th, 50th, 75th, 90th)
2. Key factors that impact compensation for this role
3. Comparable roles and their salary ranges

Base your analysis on current market trends, location cost of living, and industry standards.`;

  const schema = {
    type: 'object',
    properties: {
      roleTitle: { type: 'string' },
      location: { type: 'string' },
      marketData: {
        type: 'object',
        properties: {
          percentile25: { type: 'number' },
          percentile50: { type: 'number' },
          percentile75: { type: 'number' },
          percentile90: { type: 'number' },
          average: { type: 'number' },
          dataPoints: { type: 'number' },
          lastUpdated: { type: 'string' }
        },
        required: ['percentile25', 'percentile50', 'percentile75', 'percentile90', 'average', 'dataPoints', 'lastUpdated']
      },
      factors: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            factor: { type: 'string' },
            impact: { type: 'string', enum: ['low', 'medium', 'high'] },
            description: { type: 'string' }
          },
          required: ['factor', 'impact', 'description']
        }
      },
      comparableRoles: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            salaryRange: { type: 'string' }
          },
          required: ['title', 'salaryRange']
        }
      }
    },
    required: ['roleTitle', 'location', 'marketData', 'factors', 'comparableRoles']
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
async generateNegotiationPoints(input: NegotiationPointsInput): Promise<NegotiationTalkingPoints> {
  const prompt = `You are a career negotiation coach. Generate comprehensive negotiation talking points for:

Role: ${input.roleTitle}
Company: ${input.companyName}
Years of Experience: ${input.yearsOfExperience}
${input.currentOffer ? `Current Offer: $${input.currentOffer.toLocaleString()}` : ''}
${input.targetSalary ? `Target Salary: $${input.targetSalary.toLocaleString()}` : ''}

Key Achievements:
${input.keyAchievements.map((a, i) => `${i + 1}. ${a}`).join('\n')}

Technical Skills:
${input.technicalSkills.join(', ')}

${input.marketData ? `Market Data Context:
- 50th Percentile: $${input.marketData.marketData.percentile50.toLocaleString()}
- 75th Percentile: $${input.marketData.marketData.percentile75.toLocaleString()}
- 90th Percentile: $${input.marketData.marketData.percentile90.toLocaleString()}` : ''}

Generate:
1. Categorized strengths and talking points based on achievements and skills
2. Specific negotiation scripts for different scenarios (initial response, counteroffer, benefits negotiation, timeline)
3. Timing strategies for different negotiation phases

Make the scripts professional, confident, and data-driven. Focus on value delivery rather than just salary numbers.`;

  const schema = {
    type: 'object',
    properties: {
      strengths: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            category: { type: 'string' },
            points: { type: 'array', items: { type: 'string' } }
          },
          required: ['category', 'points']
        }
      },
      scripts: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            scenario: { type: 'string' },
            script: { type: 'string' }
          },
          required: ['scenario', 'script']
        }
      },
      timingStrategies: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            phase: { type: 'string' },
            strategy: { type: 'string' },
            rationale: { type: 'string' }
          },
          required: ['phase', 'strategy', 'rationale']
        }
      }
    },
    required: ['strengths', 'scripts', 'timingStrategies']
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
async evaluateCompensation(input: CompensationEvaluationInput): Promise<CompensationEvaluation> {
  const offersText = input.offers.map((offer, idx) => `
Offer ${idx + 1} - ${offer.company}:
- Base Salary: $${offer.baseSalary.toLocaleString()}
${offer.signingBonus ? `- Signing Bonus: $${offer.signingBonus.toLocaleString()}` : ''}
${offer.equity ? `- Equity: $${offer.equity.value.toLocaleString()} (${offer.equity.type}, ${offer.equity.vesting})` : ''}
${offer.bonus ? `- Annual Bonus: ${offer.bonus.target}% target ($${offer.bonus.amount.toLocaleString()})` : ''}
${offer.benefits ? `- PTO: ${offer.benefits.pto} days` : ''}
${offer.benefits?.health ? `- Health Insurance: ${offer.benefits.health}` : ''}
${offer.benefits?.retirement401k ? `- 401k: ${offer.benefits.retirement401k}` : ''}
${offer.notes ? `- Notes: ${offer.notes}` : ''}
  `).join('\n');

  const prioritiesText = input.priorities ? `
User Priorities (1-5 scale):
- Base Salary: ${input.priorities.baseSalary}
- Equity: ${input.priorities.equity}
- Work-Life Balance: ${input.priorities.workLifeBalance}
- Growth: ${input.priorities.growth}
- Stability: ${input.priorities.stability}
  ` : '';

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
    type: 'object',
    properties: {
      offers: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            company: { type: 'string' },
            baseSalary: { type: 'number' },
            signingBonus: { type: 'number' },
            equity: {
              type: 'object',
              properties: {
                value: { type: 'number' },
                vesting: { type: 'string' },
                type: { type: 'string' }
              }
            },
            bonus: {
              type: 'object',
              properties: {
                target: { type: 'number' },
                amount: { type: 'number' }
              }
            },
            benefits: {
              type: 'object',
              properties: {
                pto: { type: 'number' },
                health: { type: 'string' },
                retirement401k: { type: 'string' }
              }
            },
            totalComp: { type: 'number' },
            yearOneComp: { type: 'number' },
            yearFourComp: { type: 'number' },
            notes: { type: 'string' }
          },
          required: ['id', 'company', 'baseSalary', 'totalComp', 'yearOneComp', 'yearFourComp']
        }
      },
      analysis: {
        type: 'object',
        properties: {
          recommendation: { type: 'string' },
          considerations: { type: 'array', items: { type: 'string' } },
          riskAssessment: { type: 'string' }
        },
        required: ['recommendation', 'considerations', 'riskAssessment']
      },
      comparison: {
        type: 'object',
        properties: {
          bestBaseSalary: { type: 'string' },
          bestTotalComp: { type: 'string' },
          bestEquity: { type: 'string' },
          bestBenefits: { type: 'string' }
        },
        required: ['bestBaseSalary', 'bestTotalComp', 'bestEquity', 'bestBenefits']
      }
    },
    required: ['offers', 'analysis', 'comparison']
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
 * Generate counteroffer strategy and script
 */
async generateCounterOffer(input: CounterOfferInput): Promise<CounterOfferStrategy> {
  const prompt = `You are a salary negotiation strategist. Create a counteroffer strategy for:

Current Offer:
- Base Salary: $${input.currentOffer.baseSalary.toLocaleString()}
${input.currentOffer.signingBonus ? `- Signing Bonus: $${input.currentOffer.signingBonus.toLocaleString()}` : ''}
${input.currentOffer.equity ? `- Equity: $${input.currentOffer.equity.toLocaleString()}` : ''}
${input.currentOffer.bonus ? `- Bonus: $${input.currentOffer.bonus.toLocaleString()}` : ''}

Target Salary: $${input.targetSalary.toLocaleString()}

Market Data:
- 50th Percentile: $${input.marketData.marketData.percentile50.toLocaleString()}
- 75th Percentile: $${input.marketData.marketData.percentile75.toLocaleString()}
- 90th Percentile: $${input.marketData.marketData.percentile90.toLocaleString()}

Justification Points:
${input.justification.map((j, i) => `${i + 1}. ${j}`).join('\n')}

Generate:
1. A specific counteroffer with breakdown (base, bonus, equity, signing bonus)
2. Professional justification statement
3. Alternative requests if they can't meet the full counteroffer
4. Walk-away point based on market data
5. Complete negotiation script

The counteroffer should be ambitious but reasonable, backed by market data and value proposition.`;

  const schema = {
    type: 'object',
    properties: {
      counterOffer: {
        type: 'object',
        properties: {
          baseSalary: { type: 'number' },
          signingBonus: { type: 'number' },
          equity: { type: 'number' },
          bonus: { type: 'number' },
          totalValue: { type: 'number' }
        },
        required: ['baseSalary', 'totalValue']
      },
      justification: { type: 'string' },
      alternativeRequests: { type: 'array', items: { type: 'string' } },
      walkAwayPoint: { type: 'number' },
      script: { type: 'string' }
    },
    required: ['counterOffer', 'justification', 'alternativeRequests', 'walkAwayPoint', 'script']
  };

  const response = await this.llmProvider.generate<CounterOfferStrategy>({
    prompt,
    jsonSchema: schema,
    temperature: 0.4,
    maxTokens: 2000,
  });

  return response.content;
}

}

export const aiService = new AIService();
