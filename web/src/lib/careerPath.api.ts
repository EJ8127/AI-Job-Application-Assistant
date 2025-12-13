// Career Path API Client

import { apiClient } from './api';
import {
  CareerPathSimulationInput,
  CareerPathSimulationResult
} from '@/types/careerPath.types';

export const careerPathApi = {
  /**
   * Generate career path simulation
   */
  generateSimulation: async (
    input: CareerPathSimulationInput,
    forceRefresh: boolean = false
  ): Promise<CareerPathSimulationResult> => {
    const response = await apiClient.fetch<{
      success: boolean;
      data: CareerPathSimulationResult;
    }>(
      `/career-path/simulate${forceRefresh ? '?refresh=true' : ''}`,
      {
        method: 'POST',
        body: JSON.stringify(input),
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.success) {
      throw new Error('Failed to generate simulation');
    }

    return response.data;
  },

  /**
   * Get simulation history
   */
  getHistory: async (limit: number = 10) => {
    const response = await apiClient.fetch<{
      success: boolean;
      data: { history: any[] };
    }>(`/career-path/history?limit=${limit}`);

    if (!response.success) {
      throw new Error('Failed to fetch simulation history');
    }

    return response.data.history;
  },

  /**
   * Get specific simulation
   */
  getSimulation: async (simulationId: string) => {
    const response = await apiClient.fetch<{
      success: boolean;
      data: any;
    }>(`/career-path/${simulationId}`);

    if (!response.success) {
      throw new Error('Failed to fetch simulation');
    }

    return response.data;
  }
};
