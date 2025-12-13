import { CompensationEvaluation, CompensationEvaluationInput, CounterOfferInput, CounterOfferStrategy, MarketSalaryData, NegotiationPointsInput, NegotiationTalkingPoints, OfferComparisonInput, OfferComparisonResult, SalaryResearchInput } from '@/types/salaryNegotiation.types';
import { apiClient } from './api';


export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

/**
 * Research market salary data for a role
 */
export const researchMarketSalary = async (
  input: SalaryResearchInput
): Promise<ApiResponse<MarketSalaryData>> => {
  try {
    const response = await apiClient.fetch<ApiResponse<MarketSalaryData>>(
      '/salary-negotiation/market-research',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    return response;
  } catch (error: any) {
    console.error('[API] Research Market Salary Error:', error);
    throw new Error(
      error?.message || 'Failed to research market salary data. Please try again.'
    );
  }
};

/**
 * Generate negotiation talking points and scripts
 */
export const generateNegotiationPoints = async (
  input: NegotiationPointsInput
): Promise<ApiResponse<NegotiationTalkingPoints>> => {
  try {
    const response = await apiClient.fetch<ApiResponse<NegotiationTalkingPoints>>(
      '/salary-negotiation/talking-points',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    return response;
  } catch (error: any) {
    console.error('[API] Generate Negotiation Points Error:', error);
    throw new Error(
      error?.message || 'Failed to generate negotiation points. Please try again.'
    );
  }
};

/**
 * Evaluate and compare compensation offers
 */
export const evaluateCompensation = async (
  input: CompensationEvaluationInput
): Promise<ApiResponse<CompensationEvaluation>> => {
  try {
    const response = await apiClient.fetch<ApiResponse<CompensationEvaluation>>(
      '/salary-negotiation/evaluate-offers',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    return response;
  } catch (error: any) {
    console.error('[API] Evaluate Compensation Error:', error);
    throw new Error(
      error?.message || 'Failed to evaluate compensation offers. Please try again.'
    );
  }
};

/**
 * Generate counteroffer strategy
 */
export const generateCounterOffer = async (
  input: CounterOfferInput
): Promise<ApiResponse<CounterOfferStrategy>> => {
  try {
    const response = await apiClient.fetch<ApiResponse<CounterOfferStrategy>>(
      '/salary-negotiation/counter-offer',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    return response;
  } catch (error: any) {
    console.error('[API] Generate Counter Offer Error:', error);
    throw new Error(
      error?.message || 'Failed to generate counteroffer strategy. Please try again.'
    );
  }
};

/**
 * Compare multiple job offers with cost of living and non-financial factors
 */
export const compareOffers = async (
  input: OfferComparisonInput
): Promise<ApiResponse<OfferComparisonResult>> => {
  try {
    const response = await apiClient.fetch<ApiResponse<OfferComparisonResult>>(
      '/salary-negotiation/compare-offers',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    return response;
  } catch (error: any) {
    console.error('[API] Compare Offers Error:', error);
    throw new Error(
      error?.message || 'Failed to compare offers. Please try again.'
    );
  }
};