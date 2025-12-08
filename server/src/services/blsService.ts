// services/blsService.ts
import { OEWSFileService } from './oewsFileService';

export interface BLSWageData {
  socCode: string;
  socTitle: string;
  metroAreaCode?: string;
  metroAreaName?: string;
  dataYear: number;
  percentiles: {
    p10?: number;   // 10th percentile annual wage
    p25?: number;   // 25th percentile annual wage
    p50: number;    // Median (50th percentile) annual wage
    p75?: number;   // 75th percentile annual wage
    p90?: number;   // 90th percentile annual wage
  };
  employmentCount?: number;
  lastUpdated: Date;
}

export interface BLSSeriesData {
  seriesID: string;
  data: Array<{
    year: string;
    period: string;
    periodName: string;
    value: string;
    footnotes: any[];
  }>;
}

/**
 * Service for fetching BLS OEWS salary data
 * Now uses locally downloaded XLSX file instead of API
 */
export class BLSService {
  private oewsFileService: OEWSFileService;

  constructor() {
    this.oewsFileService = new OEWSFileService();
  }

  /**
   * Fetch salary data from BLS OEWS file for a given SOC code
   * Supports state-level data with national fallback
   */
  async fetchSalaryData(
    socCode: string,
    socTitle: string,
    stateCode?: string,
    locationName?: string
  ): Promise<BLSWageData> {
    try {
      const location = stateCode ? `${stateCode}` : 'national';
      console.log(`[BLS Service] Fetching wage data for SOC ${socCode} (${location})`);

      // Get data from XLSX file (state-specific or national)
      const oewsData = this.oewsFileService.getWageData(socCode, stateCode);

      if (!oewsData) {
        throw new Error(`No wage data available for SOC code ${socCode}`);
      }

      // Determine display name
      let displayName: string;
      if (oewsData.stateCode && oewsData.stateName) {
        displayName = oewsData.stateName;
      } else {
        displayName = 'United States (National Average)';
      }

      // Return in BLSWageData format
      return {
        socCode: oewsData.socCode,
        socTitle: oewsData.socTitle,
        metroAreaCode: oewsData.stateCode,
        metroAreaName: displayName,
        dataYear: oewsData.dataYear,
        percentiles: oewsData.percentiles,
        employmentCount: oewsData.employmentCount,
        lastUpdated: oewsData.lastUpdated,
      };
    } catch (error) {
      console.error('[BLS Service] Error fetching salary data:', error);
      throw error;
    }
  }
}
