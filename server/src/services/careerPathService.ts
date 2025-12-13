// Career Path Service - Business logic for career path simulation

import { prisma } from '../db';
import { aiService } from './aiService';
import {
  CareerPathSimulationInput,
  CareerPathSimulationResult,
  UserProfileContext
} from '../types/careerPath.types';

export class CareerPathService {
  /**
   * Generate career path simulation with caching
   */
  async generateSimulation(
    userId: string,
    input: CareerPathSimulationInput,
    forceRefresh: boolean = false
  ): Promise<CareerPathSimulationResult> {
    // Check cache (1-week TTL)
    if (!forceRefresh) {
      const cached = await this.getCachedSimulation(userId, input);
      if (cached) {
        console.log('[Career Path Service] Returning cached simulation');
        return cached.simulationResults as unknown as CareerPathSimulationResult;
      }
    }

    console.log('[Career Path Service] Generating new simulation');

    // Fetch user profile data for context
    const userProfile = await this.getUserProfileContext(userId);

    // Generate simulation using AI
    const simulationResult = await aiService.simulateCareerPaths(input, userProfile);

    // Add simulation ID
    const simulationId = this.generateSimulationId();
    simulationResult.simulationId = simulationId;

    // Save to database for caching
    await prisma.careerPathSimulation.create({
      data: {
        userId,
        jobId: input.jobId,
        currentRole: input.currentRole,
        targetRole: input.targetRole || 'Optimized Career Growth',
        currentSalary: input.currentSalary,
        yearsOfExperience: input.yearsOfExperience,
        industry: input.industry,
        location: input.location,
        companySize: input.companySize,
        companyGrowthStage: input.companyGrowthStage,
        successCriteria: input.successCriteria as any,
        simulationResults: simulationResult as any,
      }
    });

    return simulationResult;
  }

  /**
   * Get cached simulation if fresh (<1 week)
   */
  private async getCachedSimulation(
    userId: string,
    input: CareerPathSimulationInput
  ) {
    const cacheExpiryDate = new Date();
    cacheExpiryDate.setDate(cacheExpiryDate.getDate() - 7); // 1 week TTL

    // Find most recent simulation matching input parameters
    const cached = await prisma.careerPathSimulation.findFirst({
      where: {
        userId,
        currentRole: input.currentRole,
        industry: input.industry,
        location: input.location,
        simulationDate: {
          gte: cacheExpiryDate
        }
      },
      orderBy: {
        simulationDate: 'desc'
      }
    });

    return cached;
  }

  /**
   * Fetch user context for personalized simulation
   */
  private async getUserProfileContext(userId: string): Promise<UserProfileContext | undefined> {
    try {
      const profile = await prisma.userProfile.findUnique({
        where: { userId },
        include: {
          skills: {
            select: {
              skillName: true
            },
            take: 20
          },
          education: {
            select: {
              degreeType: true,
              major: true,
              institutionName: true
            },
            orderBy: {
              endDate: 'desc'
            },
            take: 3
          },
          workExperiences: {
            select: {
              positionTitle: true,
              companyName: true,
              startDate: true,
              endDate: true,
              isCurrent: true
            },
            orderBy: {
              startDate: 'desc'
            },
            take: 5
          }
        }
      });

      if (!profile) return undefined;

      return {
        skills: profile.skills.map(s => s.skillName),
        education: profile.education.map(e =>
          `${e.degreeType || 'Degree'} in ${e.major || 'General Studies'} from ${e.institutionName}`
        ),
        workHistory: profile.workExperiences.map(w => {
          const endDate = w.isCurrent ? new Date() : (w.endDate || new Date());
          const years = Math.max(0,
            (endDate.getFullYear() - new Date(w.startDate).getFullYear())
          );
          return {
            title: w.positionTitle,
            company: w.companyName,
            years
          };
        })
      };
    } catch (error) {
      console.error('[Career Path Service] Error fetching user profile context:', error);
      return undefined;
    }
  }

  /**
   * Get simulation history for a user
   */
  async getSimulationHistory(userId: string, limit: number = 10) {
    return await prisma.careerPathSimulation.findMany({
      where: { userId },
      orderBy: { simulationDate: 'desc' },
      take: limit,
      select: {
        id: true,
        currentRole: true,
        targetRole: true,
        industry: true,
        location: true,
        simulationDate: true,
        jobOpportunity: {
          select: {
            title: true,
            company: true
          }
        }
      }
    });
  }

  /**
   * Get specific simulation by ID
   */
  async getSimulation(simulationId: string, userId: string) {
    const simulation = await prisma.careerPathSimulation.findFirst({
      where: {
        id: simulationId,
        userId  // Ensure user owns this simulation
      }
    });

    if (!simulation) {
      return null;
    }

    return {
      ...simulation,
      simulationResults: simulation.simulationResults as unknown as CareerPathSimulationResult
    };
  }

  /**
   * Generate unique simulation ID
   */
  private generateSimulationId(): string {
    return `sim_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}

export const careerPathService = new CareerPathService();
