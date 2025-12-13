// Career Path Simulation Types

// ========================================
// Input Types
// ========================================

export interface CareerPathSimulationInput {
  currentRole: string;
  targetRole?: string;
  currentSalary: number;
  yearsOfExperience: number;
  industry: string;
  location: string;
  companySize?: 'startup' | 'small' | 'medium' | 'large' | 'enterprise';
  companyGrowthStage?: 'early' | 'growth' | 'mature' | 'public';

  successCriteria: {
    workLifeBalance: number;      // 1-10 scale
    learningOpportunities: number; // 1-10 scale
    impact: number;               // 1-10 scale
    salaryGrowth: number;         // 1-10 scale
    titleProgression: number;     // 1-10 scale
  };

  // Optional: if simulating from a specific job offer
  jobId?: string;
  offerDetails?: {
    baseSalary: number;
    equity?: number;
    bonus?: number;
  };
}

// ========================================
// Trajectory Types
// ========================================

export interface CareerMilestone {
  year: number;
  title: string;
  salary: number;
  totalComp: number;
  description: string;
  skillsRequired: string[];
  probabilityOfAttainment: number; // 0-100
}

export interface SalaryProjection {
  year: number;
  bestCase: number;
  averageCase: number;
  worstCase: number;
  marketPercentile: number; // 25, 50, 75, 90
}

export interface DecisionPoint {
  year: number;
  title: string;
  decision: string;
  pathDivergence: string;
  impact: 'high' | 'medium' | 'low';
  recommendation: string;
}

export interface RiskFactor {
  factor: string;
  severity: 'high' | 'medium' | 'low';
  mitigation: string;
}

export interface SuccessCriteriaScore {
  workLifeBalance: number;      // 0-100
  learningOpportunities: number; // 0-100
  impact: number;               // 0-100
  salaryGrowth: number;         // 0-100
  titleProgression: number;     // 0-100
  overall: number;              // 0-100 weighted average
}

export interface TotalEarnings {
  bestCase: number;
  averageCase: number;
  worstCase: number;
  assumptions?: string[];
}

export interface CareerPathTrajectory {
  pathName: string;
  description: string;

  // 5-year projections
  fiveYearMilestones: CareerMilestone[];
  fiveYearSalaryProjection: SalaryProjection[];
  fiveYearTotalEarnings: TotalEarnings;

  // 10-year projections
  tenYearMilestones: CareerMilestone[];
  tenYearSalaryProjection: SalaryProjection[];
  tenYearTotalEarnings: TotalEarnings;

  // Lifetime earnings estimate
  lifetimeEarnings: TotalEarnings;

  // Success criteria alignment
  successCriteriaScore: SuccessCriteriaScore;

  // Risk assessment
  riskFactors: RiskFactor[];
}

// ========================================
// Output Types
// ========================================

export interface IndustryContext {
  trends: string[];
  economicOutlook: string;
  demandForecast: string;
  disruptionRisks: string[];
}

export interface Recommendation {
  optimalPath: string;
  reasoning: string;
  nextSteps: string[];
  alternativePaths: string[];
}

export interface ComparisonMatrixEntry {
  criteria: string;
  paths: Record<string, number>; // pathName -> score
}

export interface SimulationMetadata {
  generatedAt: string;
  validUntil: string;
  confidenceLevel: number; // 0-100
  dataSources: string[];
}

export interface CareerPathSimulationResult {
  simulationId?: string;
  trajectories: CareerPathTrajectory[];
  decisionPoints: DecisionPoint[];
  recommendation: Recommendation;
  industryContext: IndustryContext;
  comparisonMatrix: ComparisonMatrixEntry[];
  metadata: SimulationMetadata;
}

// ========================================
// User Profile Context (for AI enrichment)
// ========================================

export interface UserProfileContext {
  skills: string[];
  education: string[];
  workHistory: Array<{
    title: string;
    company: string;
    years: number;
  }>;
}
