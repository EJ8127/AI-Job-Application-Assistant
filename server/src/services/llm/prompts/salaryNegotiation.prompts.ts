// services/llm/prompts/salaryNegotiation.prompts.ts
import { OfferComparisonInput } from "../../../types/ai.types";

export const buildOfferComparisonPrompt = (input: OfferComparisonInput): string => {
  const offersText = input.offers
    .map(
      (offer, idx) => `
Offer ${idx + 1} - ${offer.company}:
Location: ${offer.location.city}, ${offer.location.state}
Remote Policy: ${offer.remotePolicy}

Compensation:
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
${offer.benefits?.pto ? `- PTO: ${offer.benefits.pto} days` : ""}
${offer.benefits?.health ? `- Health Insurance: ${offer.benefits.health}` : ""}
${
  offer.benefits?.retirement401k
    ? `- 401k: ${offer.benefits.retirement401k}`
    : ""
}

Non-Financial Factors (1-10 scale):
- Culture Fit: ${offer.nonFinancialFactors.cultureFit}/10
- Growth Opportunities: ${offer.nonFinancialFactors.growthOpportunities}/10
- Work-Life Balance: ${offer.nonFinancialFactors.workLifeBalance}/10

${offer.notes ? `Additional Notes: ${offer.notes}` : ""}
  `
    )
    .join("\n");

  return `You are a comprehensive career decision advisor. Compare these job offers considering ALL dimensions:

${offersText}

Provide a thorough analysis that includes:

1. **Total Compensation Calculations**: Calculate year 1 and year 4 total compensation for each offer. Assume linear equity vesting.

2. **Cost of Living Adjustment**: Research typical cost of living indices for each location (city, state) and calculate adjusted compensation. Provide a cost-of-living adjusted total compensation that normalizes offers based on location expenses.

3. **Non-Financial Factor Analysis**: Consider the user's ratings for culture fit, growth opportunities, and work-life balance. These are important factors in career satisfaction.

4. **Remote Policy Impact**: Factor in how remote policy affects work-life balance, commute costs, and flexibility.

5. **Comprehensive Recommendation**: Provide an overall recommendation considering:
   - Total compensation (raw and COL-adjusted)
   - Non-financial factors (culture, growth, work-life balance)
   - Location and remote policy
   - Long-term career growth potential

6. **Per-Offer Negotiation Strategy**: For EACH offer, provide specific negotiation recommendations. This should include:
   - What to negotiate (salary, equity, signing bonus, benefits)
   - Leverage points based on the comparison
   - Specific talking points for that company

7. **Comparison Highlights**: Identify which offer is best in each category:
   - Best base salary
   - Best total compensation
   - Best cost-of-living adjusted compensation
   - Best equity package
   - Best benefits
   - Best work-life balance rating
   - Best growth opportunities rating
   - Best culture fit rating

8. **Risk Assessment**: Identify potential risks with each offer (equity value uncertainty, location constraints, etc.)

Be comprehensive and data-driven. Help the user make the best career decision.`;
};

export const offerComparisonSystemPrompt = `You are an expert career advisor and compensation analyst. You specialize in:
- Comprehensive job offer comparison and analysis
- Cost of living adjustments across different locations
- Evaluating non-financial factors in career decisions
- Salary negotiation strategy and tactics
- Long-term career planning and growth

Your goal is to help candidates:
- Understand the true value of each offer (financial and non-financial)
- Make informed career decisions based on all relevant factors
- Develop effective negotiation strategies for each offer
- Consider long-term career growth and satisfaction

Always be objective, data-driven, and comprehensive. Consider both quantitative factors (compensation) and qualitative factors (culture, growth, work-life balance). Provide specific, actionable negotiation recommendations for each offer.`;
