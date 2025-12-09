// services/socMappingService.ts

import prisma from '../config/database';
import { GeminiProvider } from './llm/providers/gemini';

export interface SOCMapping {
  socCode: string;
  socTitle: string;
  confidence: number;
  reasoning?: string;
}

/**
 * Service for mapping job titles to Standard Occupational Classification (SOC) codes
 * Uses Gemini AI with database caching to minimize API calls
 */
export class SOCMappingService {
  private gemini: GeminiProvider;

  constructor() {
    this.gemini = new GeminiProvider();
  }

  /**
   * Map a job title to a SOC code
   * Checks database cache first, then uses Gemini AI if not found
   */
  async mapJobTitleToSOC(jobTitle: string): Promise<SOCMapping> {
    if (!jobTitle || !jobTitle.trim()) {
      throw new Error('Job title is required');
    }

    const normalizedTitle = this.normalizeJobTitle(jobTitle);

    // Check cache first
    const cached = await this.getCachedMapping(normalizedTitle);
    if (cached) {
      // Increment usage count
      await this.incrementUsageCount(cached.id);

      return {
        socCode: cached.socCode,
        socTitle: cached.socTitle,
        confidence: cached.confidence ? Number(cached.confidence) : 0.9,
      };
    }

    // Cache miss - use Gemini to map
    const mapping = await this.mapWithGemini(jobTitle);

    // Validate SOC code format
    if (!this.validateSOCCode(mapping.socCode)) {
      throw new Error(`Invalid SOC code format: ${mapping.socCode}`);
    }

    // Store in cache
    await this.cacheMapping(jobTitle, normalizedTitle, mapping);

    return mapping;
  }

  /**
   * Get cached SOC mapping from database
   */
  private async getCachedMapping(normalizedTitle: string) {
    return await prisma.socCodeMapping.findUnique({
      where: { normalizedTitle },
    });
  }

  /**
   * Increment usage count for a mapping (track popularity)
   */
  private async incrementUsageCount(id: string): Promise<void> {
    await prisma.socCodeMapping.update({
      where: { id },
      data: { usageCount: { increment: 1 } },
    });
  }

  /**
   * Use Gemini AI to map job title to SOC code
   */
  private async mapWithGemini(jobTitle: string): Promise<SOCMapping> {
    const prompt = this.buildSOCMappingPrompt(jobTitle);

    try {
      const response = await this.gemini.generate<SOCMappingResponse>({
        systemPrompt: 'You are an expert in the Standard Occupational Classification (SOC) system used by the US Bureau of Labor Statistics.',
        userPrompt: prompt,
        temperature: 0.3, // Lower temperature for more consistent results
        maxTokens: 300,
        jsonSchema: {
          type: 'object',
          properties: {
            socCode: { type: 'string' },
            socTitle: { type: 'string' },
            confidence: { type: 'number' },
            reasoning: { type: 'string' },
          },
          required: ['socCode', 'socTitle', 'confidence'],
        },
      });

      const data = response.content;

      // Ensure SOC code has hyphen (format: XX-XXXX)
      let socCode = data.socCode.trim();
      if (!socCode.includes('-') && socCode.length === 6) {
        socCode = `${socCode.substring(0, 2)}-${socCode.substring(2)}`;
      }

      return {
        socCode,
        socTitle: data.socTitle.trim(),
        confidence: data.confidence,
        reasoning: data.reasoning,
      };
    } catch (error) {
      console.error('[SOC Mapping] Gemini API error:', error);
      throw new Error('Failed to map job title to SOC code using AI');
    }
  }

  /**
   * Build prompt for SOC code mapping
   */
  private buildSOCMappingPrompt(jobTitle: string): string {
    return `Given the following job title, provide the most accurate Standard Occupational Classification (SOC) code and official title from the 2018 SOC taxonomy.

Job Title: "${jobTitle}"

Instructions:
1. Identify the SOC code that best matches this job title
2. Use the official SOC title (not the user's job title)
3. Provide your confidence level (0.0 to 1.0)
4. Explain your reasoning briefly

Return a JSON object with:
{
  "socCode": "XX-XXXX",
  "socTitle": "Official SOC Occupation Title",
  "confidence": 0.95,
  "reasoning": "Brief explanation of why this SOC code was chosen"
}

Common SOC codes for reference:
- 15-1252: Software Developers
- 15-1256: Software Quality Assurance Analysts and Testers
- 15-1244: Network and Computer Systems Administrators
- 15-1299: Computer Occupations, All Other
- 13-2011: Accountants and Auditors
- 11-2021: Marketing Managers
- 11-2022: Sales Managers
- 41-3099: Sales Representatives, Services, All Other
- 13-1161: Market Research Analysts and Marketing Specialists

If uncertain, choose the closest broad category and indicate a lower confidence score.`;
  }

  /**
   * Cache the SOC mapping in database
   */
  private async cacheMapping(
    jobTitle: string,
    normalizedTitle: string,
    mapping: SOCMapping
  ): Promise<void> {
    try {
      await prisma.socCodeMapping.create({
        data: {
          jobTitle,
          normalizedTitle,
          socCode: mapping.socCode,
          socTitle: mapping.socTitle,
          confidence: mapping.confidence,
          mappingSource: 'gemini',
          usageCount: 1,
        },
      });
    } catch (error) {
      // If unique constraint fails (race condition), ignore
      // Another request already cached this mapping
      console.warn('[SOC Mapping] Cache insert failed (likely duplicate):', error);
    }
  }

  /**
   * Normalize job title for consistent cache lookups
   */
  private normalizeJobTitle(jobTitle: string): string {
    return jobTitle.trim().toLowerCase()
      .replace(/\s+/g, ' ') // Normalize whitespace
      .replace(/[^\w\s-]/g, ''); // Remove special characters except hyphens
  }

  /**
   * Validate SOC code format (XX-XXXX)
   */
  private validateSOCCode(socCode: string): boolean {
    const pattern = /^\d{2}-\d{4}$/;
    return pattern.test(socCode);
  }

  /**
   * Get all cached mappings (useful for admin/debugging)
   */
  async getAllCachedMappings(limit: number = 100) {
    return await prisma.socCodeMapping.findMany({
      take: limit,
      orderBy: { usageCount: 'desc' },
    });
  }

  /**
   * Manually add/update a SOC mapping (admin feature)
   */
  async manuallyMapSOC(
    jobTitle: string,
    socCode: string,
    socTitle: string,
    confidence: number = 1.0
  ): Promise<void> {
    if (!this.validateSOCCode(socCode)) {
      throw new Error(`Invalid SOC code format: ${socCode}`);
    }

    const normalizedTitle = this.normalizeJobTitle(jobTitle);

    await prisma.socCodeMapping.upsert({
      where: { normalizedTitle },
      create: {
        jobTitle,
        normalizedTitle,
        socCode,
        socTitle,
        confidence,
        mappingSource: 'manual',
        usageCount: 1,
      },
      update: {
        socCode,
        socTitle,
        confidence,
        mappingSource: 'manual',
      },
    });
  }
}

// Type for Gemini response
interface SOCMappingResponse {
  socCode: string;
  socTitle: string;
  confidence: number;
  reasoning?: string;
}
