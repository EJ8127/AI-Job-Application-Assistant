import React, { useState } from 'react';
import { Loader2, Scale, ChevronDown, ChevronUp, Plus, X, Building2, MapPin, Home, TrendingUp, Heart, Users } from 'lucide-react';
import { compareOffers } from '@/lib/salaryNegotiation.api';
import { OfferComparisonResult } from '@/types/salaryNegotiation.types';

const CompareOffersTab = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [comparison, setComparison] = useState<OfferComparisonResult | null>(null);
  const [expanded, setExpanded] = useState({ analysis: true, offers: true });

  const [offers, setOffers] = useState([
    {
      company: '',
      baseSalary: '',
      signingBonus: '',
      equityValue: '',
      equityVesting: '4 years',
      equityType: 'RSUs',
      bonusTarget: '',
      bonusAmount: '',
      pto: '',
      health: '',
      retirement401k: '',
      locationCity: '',
      locationState: '',
      remotePolicy: '',
      cultureFit: '5',
      growthOpportunities: '5',
      workLifeBalance: '5',
      notes: ''
    },
    {
      company: '',
      baseSalary: '',
      signingBonus: '',
      equityValue: '',
      equityVesting: '4 years',
      equityType: 'RSUs',
      bonusTarget: '',
      bonusAmount: '',
      pto: '',
      health: '',
      retirement401k: '',
      locationCity: '',
      locationState: '',
      remotePolicy: '',
      cultureFit: '5',
      growthOpportunities: '5',
      workLifeBalance: '5',
      notes: ''
    }
  ]);

  const handleAddOffer = () => {
    setOffers([...offers, {
      company: '',
      baseSalary: '',
      signingBonus: '',
      equityValue: '',
      equityVesting: '4 years',
      equityType: 'RSUs',
      bonusTarget: '',
      bonusAmount: '',
      pto: '',
      health: '',
      retirement401k: '',
      locationCity: '',
      locationState: '',
      remotePolicy: '',
      cultureFit: '5',
      growthOpportunities: '5',
      workLifeBalance: '5',
      notes: ''
    }]);
  };

  const handleRemoveOffer = (index: number) => {
    if (offers.length > 2) {
      setOffers(offers.filter((_, i) => i !== index));
    }
  };

  const handleUpdateOffer = (index: number, field: string, value: any) => {
    const newOffers = [...offers];
    newOffers[index] = {
      ...newOffers[index],
      [field]: value
    };
    setOffers(newOffers);
  };

  const handleSubmit = async () => {
    const validOffers = offers.filter(o =>
      o.company &&
      o.baseSalary &&
      o.locationCity &&
      o.locationState &&
      o.remotePolicy
    );

    if (validOffers.length < 2) {
      setError('Please add at least 2 complete offers (company, base salary, location, and remote policy required)');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formattedOffers = validOffers.map(offer => ({
        company: offer.company,
        baseSalary: parseFloat(offer.baseSalary),
        signingBonus: offer.signingBonus ? parseFloat(offer.signingBonus) : undefined,
        equity: offer.equityValue
          ? {
              value: parseFloat(offer.equityValue),
              vesting: offer.equityVesting,
              type: offer.equityType as 'RSUs' | 'Stock Options' | 'ISO' | 'NSO'
            }
          : undefined,
        bonus:
          offer.bonusTarget && offer.bonusAmount
            ? {
                target: parseFloat(offer.bonusTarget),
                amount: parseFloat(offer.bonusAmount)
              }
            : undefined,
        benefits: {
          pto: offer.pto ? parseInt(offer.pto) : undefined,
          health: offer.health || undefined,
          retirement401k: offer.retirement401k || undefined
        },
        location: {
          city: offer.locationCity,
          state: offer.locationState
        },
        remotePolicy: offer.remotePolicy,
        nonFinancialFactors: {
          cultureFit: parseInt(offer.cultureFit),
          growthOpportunities: parseInt(offer.growthOpportunities),
          workLifeBalance: parseInt(offer.workLifeBalance)
        },
        notes: offer.notes || undefined
      }));

      const data = await compareOffers({
        offers: formattedOffers as any,
      });

      if (data.success) {
        setComparison(data.data);
      } else {
        setError(data.error || 'Failed to compare offers');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(num);
  };

  const US_STATES = [
    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
    'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
    'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
    'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
    'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border shadow-sm">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Scale size={24} className="text-purple-600" />
            Compare Job Offers
          </h2>
          <p className="text-gray-600 mt-2">
            Compare multiple job offers with cost of living adjustments and non-financial factors
          </p>
        </div>

        <div className="p-6 space-y-6">
          {offers.map((offer, idx) => (
            <div key={idx} className="border rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Building2 size={18} />
                  Offer {idx + 1}
                </h3>
                {offers.length > 2 && (
                  <button
                    onClick={() => handleRemoveOffer(idx)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-md"
                  >
                    <X size={20} />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Basic Info */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={offer.company}
                    onChange={(e) => handleUpdateOffer(idx, 'company', e.target.value)}
                    placeholder="e.g., Tech Corp"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Base Salary ($) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={offer.baseSalary}
                    onChange={(e) => handleUpdateOffer(idx, 'baseSalary', e.target.value)}
                    placeholder="e.g., 150000"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>

                {/* Location */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <MapPin size={14} className="inline mr-1" />
                    City <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={offer.locationCity}
                    onChange={(e) => handleUpdateOffer(idx, 'locationCity', e.target.value)}
                    placeholder="e.g., San Francisco"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={offer.locationState}
                    onChange={(e) => handleUpdateOffer(idx, 'locationState', e.target.value)}
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="">Select state</option>
                    {US_STATES.map(state => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Home size={14} className="inline mr-1" />
                    Remote Policy <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={offer.remotePolicy}
                    onChange={(e) => handleUpdateOffer(idx, 'remotePolicy', e.target.value)}
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="">Select policy</option>
                    <option value="Full Remote">Full Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="On-site">On-site</option>
                    <option value="Flexible">Flexible</option>
                  </select>
                </div>

                {/* Compensation Details */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Signing Bonus ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={offer.signingBonus}
                    onChange={(e) => handleUpdateOffer(idx, 'signingBonus', e.target.value)}
                    placeholder="e.g., 25000"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Equity Value ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={offer.equityValue}
                    onChange={(e) => handleUpdateOffer(idx, 'equityValue', e.target.value)}
                    placeholder="e.g., 200000"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Equity Type
                  </label>
                  <select
                    value={offer.equityType}
                    onChange={(e) => handleUpdateOffer(idx, 'equityType', e.target.value)}
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="RSUs">RSUs</option>
                    <option value="Stock Options">Stock Options</option>
                    <option value="ISO">ISO</option>
                    <option value="NSO">NSO</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Equity Vesting
                  </label>
                  <input
                    type="text"
                    value={offer.equityVesting}
                    onChange={(e) => handleUpdateOffer(idx, 'equityVesting', e.target.value)}
                    placeholder="e.g., 4 years"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Annual Bonus Target (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={offer.bonusTarget}
                    onChange={(e) => handleUpdateOffer(idx, 'bonusTarget', e.target.value)}
                    placeholder="e.g., 20"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Annual Bonus Amount ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={offer.bonusAmount}
                    onChange={(e) => handleUpdateOffer(idx, 'bonusAmount', e.target.value)}
                    placeholder="e.g., 30000"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    PTO Days
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={offer.pto}
                    onChange={(e) => handleUpdateOffer(idx, 'pto', e.target.value)}
                    placeholder="e.g., 20"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Health Insurance Quality
                  </label>
                  <select
                    value={offer.health}
                    onChange={(e) => handleUpdateOffer(idx, 'health', e.target.value)}
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="">Select quality</option>
                    <option value="Excellent">Excellent</option>
                    <option value="Good">Good</option>
                    <option value="Average">Average</option>
                    <option value="Basic">Basic</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    401k Match
                  </label>
                  <input
                    type="text"
                    value={offer.retirement401k}
                    onChange={(e) => handleUpdateOffer(idx, 'retirement401k', e.target.value)}
                    placeholder="e.g., 6% match"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Non-Financial Factors */}
              <div className="mt-6">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Heart size={16} className="text-purple-600" />
                  Non-Financial Factors (1-10)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                      <Users size={14} />
                      Culture Fit
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={offer.cultureFit}
                      onChange={(e) => handleUpdateOffer(idx, 'cultureFit', e.target.value)}
                      className="w-full"
                    />
                    <div className="text-center text-sm font-semibold text-purple-600 mt-1">
                      {offer.cultureFit}/10
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                      <TrendingUp size={14} />
                      Growth Opportunities
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={offer.growthOpportunities}
                      onChange={(e) => handleUpdateOffer(idx, 'growthOpportunities', e.target.value)}
                      className="w-full"
                    />
                    <div className="text-center text-sm font-semibold text-purple-600 mt-1">
                      {offer.growthOpportunities}/10
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                      <Heart size={14} />
                      Work-Life Balance
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={offer.workLifeBalance}
                      onChange={(e) => handleUpdateOffer(idx, 'workLifeBalance', e.target.value)}
                      className="w-full"
                    />
                    <div className="text-center text-sm font-semibold text-purple-600 mt-1">
                      {offer.workLifeBalance}/10
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes
                </label>
                <textarea
                  value={offer.notes}
                  onChange={(e) => handleUpdateOffer(idx, 'notes', e.target.value)}
                  placeholder="Any additional considerations..."
                  rows={2}
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>
            </div>
          ))}

          <div className="flex gap-3">
            <button
              onClick={handleAddOffer}
              className="px-4 py-2 border border-purple-600 text-purple-600 rounded-md hover:bg-purple-50 flex items-center gap-2"
            >
              <Plus size={18} />
              Add Another Offer
            </button>

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 md:flex-initial px-6 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Comparing Offers...
                </>
              ) : (
                <>
                  <Scale size={18} />
                  Compare Offers
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {comparison && (
        <div className="space-y-6">
          {/* AI Analysis */}
          <div className="bg-white rounded-lg border shadow-sm">
            <button
              onClick={() => setExpanded({...expanded, analysis: !expanded.analysis})}
              className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <h3 className="text-lg font-semibold">AI Analysis & Recommendation</h3>
              {expanded.analysis ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>

            {expanded.analysis && (
              <div className="px-6 pb-6 space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-900 mb-2">Recommendation</h4>
                  <p className="text-gray-700 whitespace-pre-line">{comparison.analysis.recommendation}</p>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Key Considerations</h4>
                  <ul className="space-y-2">
                    {comparison.analysis.considerations.map((consideration: any, idx: number) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-purple-600 mt-1">•</span>
                        <span className="text-gray-700">{consideration}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h4 className="font-semibold text-yellow-900 mb-2">Risk Assessment</h4>
                  <p className="text-gray-700 whitespace-pre-line">{comparison.analysis.riskAssessment}</p>
                </div>
              </div>
            )}
          </div>

          {/* Comparison Highlights */}
          <div className="bg-white rounded-lg border shadow-sm p-6">
            <h3 className="text-lg font-semibold mb-4">Comparison Highlights</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="text-xs text-green-700 font-medium">Best Base Salary</div>
                <div className="text-sm font-bold text-green-900 mt-1">{comparison.comparison.bestBaseSalary}</div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="text-xs text-blue-700 font-medium">Best Total Comp</div>
                <div className="text-sm font-bold text-blue-900 mt-1">{comparison.comparison.bestTotalComp}</div>
              </div>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                <div className="text-xs text-purple-700 font-medium">Best Adjusted Comp (COL)</div>
                <div className="text-sm font-bold text-purple-900 mt-1">{comparison.comparison.bestAdjustedComp}</div>
              </div>
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                <div className="text-xs text-orange-700 font-medium">Best Equity</div>
                <div className="text-sm font-bold text-orange-900 mt-1">{comparison.comparison.bestEquity}</div>
              </div>
              <div className="bg-pink-50 border border-pink-200 rounded-lg p-3">
                <div className="text-xs text-pink-700 font-medium">Best Work-Life Balance</div>
                <div className="text-sm font-bold text-pink-900 mt-1">{comparison.comparison.bestWorkLifeBalance}</div>
              </div>
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
                <div className="text-xs text-indigo-700 font-medium">Best Growth</div>
                <div className="text-sm font-bold text-indigo-900 mt-1">{comparison.comparison.bestGrowth}</div>
              </div>
              <div className="bg-teal-50 border border-teal-200 rounded-lg p-3">
                <div className="text-xs text-teal-700 font-medium">Best Culture Fit</div>
                <div className="text-sm font-bold text-teal-900 mt-1">{comparison.comparison.bestCulture}</div>
              </div>
              <div className="bg-cyan-50 border border-cyan-200 rounded-lg p-3">
                <div className="text-xs text-cyan-700 font-medium">Best Benefits</div>
                <div className="text-sm font-bold text-cyan-900 mt-1">{comparison.comparison.bestBenefits}</div>
              </div>
            </div>
          </div>

          {/* Individual Offers */}
          <div className="bg-white rounded-lg border shadow-sm">
            <button
              onClick={() => setExpanded({...expanded, offers: !expanded.offers})}
              className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <h3 className="text-lg font-semibold">Detailed Offer Breakdown</h3>
              {expanded.offers ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>

            {expanded.offers && (
              <div className="px-6 pb-6 space-y-6">
                {comparison.offers.map((offer, idx) => (
                  <div key={offer.id} className="border rounded-lg p-5 bg-gray-50">
                    <h4 className="font-bold text-xl mb-4 flex items-center gap-2">
                      <Building2 size={20} className="text-purple-600" />
                      {offer.company}
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <div className="text-sm text-gray-600">Base Salary</div>
                        <div className="text-lg font-semibold">{formatCurrency(offer.baseSalary)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">Total Comp (Year 1)</div>
                        <div className="text-lg font-semibold text-blue-600">{formatCurrency(offer.yearOneComp)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">Total Comp (Year 4)</div>
                        <div className="text-lg font-semibold">{formatCurrency(offer.yearFourComp)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">COL Adjusted Comp</div>
                        <div className="text-lg font-semibold text-purple-600">{formatCurrency(offer.costOfLivingAdjustedComp)}</div>
                      </div>
                    </div>

                    <div className="mb-4">
                      <div className="text-sm text-gray-600 mb-1">Location & Remote Policy</div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="flex items-center gap-1">
                          <MapPin size={14} />
                          {offer.location.city}, {offer.location.state}
                        </span>
                        <span className="flex items-center gap-1">
                          <Home size={14} />
                          {offer.remotePolicy}
                        </span>
                      </div>
                    </div>

                    <div className="mb-4">
                      <div className="text-sm text-gray-600 mb-2">Non-Financial Factors</div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-white rounded p-2 text-center border">
                          <div className="text-xs text-gray-600">Culture Fit</div>
                          <div className="text-lg font-bold text-purple-600">{offer.nonFinancialFactors.cultureFit}/10</div>
                        </div>
                        <div className="bg-white rounded p-2 text-center border">
                          <div className="text-xs text-gray-600">Growth</div>
                          <div className="text-lg font-bold text-purple-600">{offer.nonFinancialFactors.growthOpportunities}/10</div>
                        </div>
                        <div className="bg-white rounded p-2 text-center border">
                          <div className="text-xs text-gray-600">Work-Life</div>
                          <div className="text-lg font-bold text-purple-600">{offer.nonFinancialFactors.workLifeBalance}/10</div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-4">
                      <h5 className="font-semibold text-purple-900 mb-2">Negotiation Recommendation</h5>
                      <p className="text-gray-700 text-sm whitespace-pre-line">{offer.negotiationRecommendation}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CompareOffersTab;
