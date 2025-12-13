export interface SalaryResearchInput {
  roleTitle: string;
  location: string;
  yearsOfExperience: number;
  companySize?: 'startup' | 'small' | 'medium' | 'large' | 'enterprise';
  industry?: string;
  skills?: string[];
}

export interface MarketSalaryData {
  roleTitle: string;
  location: string;
  marketData: {
    percentile25: number;
    percentile50: number;
    percentile75: number;
    percentile90: number;
    average: number;
    dataPoints: number;
    lastUpdated: string;
  };
  factors: Array<{
    factor: string;
    impact: 'low' | 'medium' | 'high';
    description: string;
  }>;
  comparableRoles: Array<{
    title: string;
    salaryRange: string;
  }>;
}

export interface NegotiationPointsInput {
  roleTitle: string;
  companyName: string;
  yearsOfExperience: number;
  keyAchievements: string[];
  technicalSkills: string[];
  targetSalary?: number;
  currentOffer?: number;
  marketData?: MarketSalaryData;
}

export interface NegotiationTalkingPoints {
  strengths: Array<{
    category: string;
    points: string[];
  }>;
  scripts: Array<{
    scenario: string;
    script: string;
  }>;
  timingStrategies: Array<{
    phase: string;
    strategy: string;
    rationale: string;
  }>;
}

export interface CompensationOffer {
  company: string;
  baseSalary: number;
  signingBonus?: number;
  equity?: {
    value: number;
    vesting: string;
    type: 'RSUs' | 'Stock Options' | 'ISO' | 'NSO';
  };
  bonus?: {
    target: number; // percentage
    amount: number;
  };
  benefits?: {
    pto: number;
    health: string;
    retirement401k?: string;
    other?: string[];
  };
  notes?: string;
}

export interface CompensationEvaluationInput {
  offers: CompensationOffer[];
  priorities?: {
    baseSalary: number; // weight 1-5
    equity: number;
    workLifeBalance: number;
    growth: number;
    stability: number;
  };
}

export interface CompensationEvaluation {
  offers: Array<CompensationOffer & {
    id: string;
    totalComp: number;
    yearOneComp: number;
    yearFourComp: number;
  }>;
  analysis: {
    recommendation: string;
    considerations: string[];
    riskAssessment: string;
  };
  comparison: {
    bestBaseSalary: string;
    bestTotalComp: string;
    bestEquity: string;
    bestBenefits: string;
  };
}

export interface CounterOfferInput {
  currentOffer: {
    baseSalary: number;
    signingBonus?: number;
    equity?: number;
    bonus?: number;
  };
  targetSalary: number;
  marketData: MarketSalaryData;
  justification: string[];
}

export interface CounterOfferStrategy {
  counterOffer: {
    baseSalary: number;
    signingBonus?: number;
    equity?: number;
    bonus?: number;
    totalValue: number;
  };
  justification: string;
  alternativeRequests: string[];
  walkAwayPoint: number;
  script: string;
}

// Compare Offers Types
export interface OfferForComparison {
  company: string;
  baseSalary: number;
  signingBonus?: number;
  equity?: {
    value: number;
    vesting: string;
    type: 'RSUs' | 'Stock Options' | 'ISO' | 'NSO';
  };
  bonus?: {
    target: number; // percentage
    amount: number;
  };
  benefits?: {
    pto: number;
    health: string;
    retirement401k?: string;
    other?: string[];
  };
  location: {
    city: string;
    state: string;
  };
  remotePolicy: string;
  nonFinancialFactors: {
    cultureFit: number; // 1-10
    growthOpportunities: number; // 1-10
    workLifeBalance: number; // 1-10
  };
  notes?: string;
}

export interface OfferComparisonInput {
  offers: OfferForComparison[];
}

export interface OfferComparisonResult {
  offers: Array<OfferForComparison & {
    id: string;
    totalComp: number;
    yearOneComp: number;
    yearFourComp: number;
    costOfLivingAdjustedComp: number;
    negotiationRecommendation: string;
  }>;
  analysis: {
    recommendation: string;
    considerations: string[];
    riskAssessment: string;
  };
  comparison: {
    bestBaseSalary: string;
    bestTotalComp: string;
    bestAdjustedComp: string;
    bestEquity: string;
    bestBenefits: string;
    bestWorkLifeBalance: string;
    bestGrowth: string;
    bestCulture: string;
  };
}