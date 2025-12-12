// services/oewsFileService.ts
import * as XLSX from "xlsx";
import * as path from "path";

export interface OEWSWageData {
  socCode: string;
  socTitle: string;
  dataYear: number;
  stateCode?: string;
  stateName?: string;
  percentiles: {
    p10?: number;
    p25?: number;
    p50: number; // Median
    p75?: number;
    p90?: number;
  };
  meanWage?: number;
  employmentCount?: number;
  lastUpdated: Date;
}

/**
 * Service to parse BLS OEWS data from downloaded XLSX files
 * Supports both national and state-level data
 */
export class OEWSFileService {
  private nationalCache: Map<string, OEWSWageData> = new Map();
  private stateCache: Map<string, Map<string, OEWSWageData>> = new Map(); // stateCode -> socCode -> data
  private nationalLoaded: boolean = false;
  private stateLoaded: boolean = false;
  private readonly nationalFilePath: string;
  private readonly stateFilePath: string;
  private readonly dataYear: number = 2024;

  constructor() {
    // Paths to XLSX files
    this.nationalFilePath = path.join(
      __dirname,
      "..",
      "national_M2024_dl.xlsx"
    );
    this.stateFilePath = path.join(__dirname, "..", "state_M2024_dl.xlsx");
  }

  /**
   * Load and parse the national XLSX file
   */
  private loadNationalData(): void {
    if (this.nationalLoaded) return;

    console.log(
      "[OEWS File Service] Loading national data from:",
      this.nationalFilePath
    );

    try {
      const workbook = XLSX.readFile(this.nationalFilePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: "",
      }) as any[][];

      // Skip header row (index 0)
      for (let i = 1; i < data.length; i++) {
        const row = data[i];

        const socCode = this.formatSOCCode(String(row[8] || "")); // OCC_CODE column
        const socTitle = String(row[9] || ""); // OCC_TITLE column
        const totEmp = Number(row[11]); // TOT_EMP
        const aMean = Number(row[18]); // A_MEAN
        const aPct10 = this.parseWage(row[25]); // A_PCT10
        const aPct25 = this.parseWage(row[26]); // A_PCT25
        const aMedian = this.parseWage(row[27]); // A_MEDIAN
        const aPct75 = this.parseWage(row[28]); // A_PCT75
        const aPct90 = this.parseWage(row[29]); // A_PCT90

        // Only store if we have valid median data
        if (socCode && aMedian && aMedian > 0) {
          this.nationalCache.set(socCode, {
            socCode,
            socTitle,
            dataYear: this.dataYear,
            percentiles: {
              p10: aPct10,
              p25: aPct25,
              p50: aMedian,
              p75: aPct75,
              p90: aPct90,
            },
            meanWage: aMean > 0 ? aMean : undefined,
            employmentCount: totEmp > 0 ? totEmp : undefined,
            lastUpdated: new Date(),
          });
        }
      }

      this.nationalLoaded = true;
      console.log(
        `[OEWS File Service] Loaded ${this.nationalCache.size} national occupations`
      );
    } catch (error) {
      console.error(
        "[OEWS File Service] Error loading national XLSX file:",
        error
      );
      throw new Error("Failed to load national OEWS data file");
    }
  }

  /**
   * Load and parse the state XLSX file
   */
  private loadStateData(): void {
    if (this.stateLoaded) return;

    console.log(
      "[OEWS File Service] Loading state data from:",
      this.stateFilePath
    );

    try {
      const workbook = XLSX.readFile(this.stateFilePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: "",
      }) as any[][];

      // Skip header row (index 0)
      for (let i = 1; i < data.length; i++) {
        const row = data[i];

        const stateCode = String(row[3] || ""); // PRIM_STATE column
        const stateName = String(row[1] || ""); // AREA_TITLE column
        const socCode = this.formatSOCCode(String(row[8] || "")); // OCC_CODE column
        const socTitle = String(row[9] || ""); // OCC_TITLE column
        const totEmp = Number(row[11]); // TOT_EMP
        const aMean = Number(row[18]); // A_MEAN
        const aPct10 = this.parseWage(row[25]); // A_PCT10
        const aPct25 = this.parseWage(row[26]); // A_PCT25
        const aMedian = this.parseWage(row[27]); // A_MEDIAN
        const aPct75 = this.parseWage(row[28]); // A_PCT75
        const aPct90 = this.parseWage(row[29]); // A_PCT90

        // Only store if we have valid data
        if (stateCode && socCode && aMedian && aMedian > 0) {
          // Initialize state map if needed
          if (!this.stateCache.has(stateCode)) {
            this.stateCache.set(stateCode, new Map());
          }

          this.stateCache.get(stateCode)!.set(socCode, {
            socCode,
            socTitle,
            dataYear: this.dataYear,
            stateCode,
            stateName,
            percentiles: {
              p10: aPct10,
              p25: aPct25,
              p50: aMedian,
              p75: aPct75,
              p90: aPct90,
            },
            meanWage: aMean > 0 ? aMean : undefined,
            employmentCount: totEmp > 0 ? totEmp : undefined,
            lastUpdated: new Date(),
          });
        }
      }

      this.stateLoaded = true;
      console.log(
        `[OEWS File Service] Loaded data for ${this.stateCache.size} states`
      );
    } catch (error) {
      console.error(
        "[OEWS File Service] Error loading state XLSX file:",
        error
      );
      throw new Error("Failed to load state OEWS data file");
    }
  }

  /**
   * Format SOC code to standard format (XX-XXXX)
   */
  private formatSOCCode(code: string): string {
    // Remove any whitespace
    code = code.trim();

    // If already formatted with hyphen, return as-is
    if (code.includes("-")) {
      return code;
    }

    // If no hyphen, add it (e.g., "151252" -> "15-1252")
    if (code.length === 6) {
      return `${code.substring(0, 2)}-${code.substring(2)}`;
    }

    // If it's 7 chars with trailing 0, remove it first
    if (code.length === 7 && code.endsWith("0")) {
      code = code.substring(0, 6);
      return `${code.substring(0, 2)}-${code.substring(2)}`;
    }

    return code;
  }

  /**
   * Parse wage value (handle # symbols for suppressed data)
   */
  private parseWage(value: any): number | undefined {
    if (
      value === "#" ||
      value === "" ||
      value === null ||
      value === undefined
    ) {
      return undefined;
    }
    const num = Number(value);
    return num > 0 ? num : undefined;
  }

  /**
   * Get wage data for a specific SOC code and optional state
   * Falls back to national data if state data not available
   */
  public getWageData(socCode: string, stateCode?: string): OEWSWageData | null {
    // Normalize SOC code format
    const normalizedCode = this.formatSOCCode(socCode);
    const normalizedState = stateCode?.toUpperCase();

    // Try state data first if state code provided
    if (normalizedState) {
      if (!this.stateLoaded) {
        this.loadStateData();
      }

      const stateData = this.stateCache
        .get(normalizedState)
        ?.get(normalizedCode);
      if (stateData) {
        console.log(
          `[OEWS File Service] Found ${normalizedState} data for SOC ${normalizedCode}: ${stateData.socTitle}`
        );
        return stateData;
      } else {
        console.log(
          `[OEWS File Service] No ${normalizedState} data for SOC ${normalizedCode}, falling back to national`
        );
      }
    }

    // Fall back to national data
    if (!this.nationalLoaded) {
      this.loadNationalData();
    }

    const nationalData = this.nationalCache.get(normalizedCode);
    if (nationalData) {
      console.log(
        `[OEWS File Service] Found national data for SOC ${normalizedCode}: ${nationalData.socTitle}`
      );
      return nationalData;
    }

    console.log(`[OEWS File Service] No data found for SOC ${normalizedCode}`);
    return null;
  }

  /**
   * Search for occupations by keyword (national data only)
   */
  public searchOccupations(keyword: string): OEWSWageData[] {
    if (!this.nationalLoaded) {
      this.loadNationalData();
    }

    const results: OEWSWageData[] = [];
    const lowerKeyword = keyword.toLowerCase();

    this.nationalCache.forEach((data) => {
      if (data.socTitle.toLowerCase().includes(lowerKeyword)) {
        results.push(data);
      }
    });

    return results;
  }

  /**
   * Get all available SOC codes (national)
   */
  public getAllSOCCodes(): string[] {
    if (!this.nationalLoaded) {
      this.loadNationalData();
    }

    return Array.from(this.nationalCache.keys());
  }
}
