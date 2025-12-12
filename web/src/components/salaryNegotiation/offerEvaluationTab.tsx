import React, { useState } from 'react';
import { Loader2, Calculator, ChevronDown, ChevronUp, Plus, X, Building2, TrendingUp } from 'lucide-react';
import { evaluateCompensation } from '@/lib/salaryNegotiation.api';

const OfferEvaluationTab = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [evaluation, setEvaluation] = useState<any | null>(null);
  const [expanded, setExpanded] = useState({ offers: true, analysis: true, comparison: true });
  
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
      notes: ''
    }
  ]);

  const handleRemoveOffer = (index: number) => {
    if (offers.length > 1) {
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
  const validOffers = offers.filter(o => o.company && o.baseSalary);

  if (validOffers.length === 0) {
    setError('Please add at least one complete offer (company and base salary required)');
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
            type: offer.equityType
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
      notes: offer.notes || undefined
    }));

    const data = await evaluateCompensation({
      offers: formattedOffers as any,
    });

    if (data.success) {
      setEvaluation(data.data);
    } else {
      setError(data.error || 'Failed to evaluate offer');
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

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border shadow-sm">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Calculator size={24} className="text-purple-600" />
            Offer Evaluation & Comparison
          </h2>
          <p className="text-gray-600 mt-2">
            Compare multiple job offers side-by-side with total compensation breakdown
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
                {offers.length > 1 && (
                  <button
                    onClick={() => handleRemoveOffer(idx)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-md"
                  >
                    <X size={20} />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                <div className="md:col-span-2">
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
            </div>
          ))}
          
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full md:w-auto px-6 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Evaluating...
              </>
            ) : (
              'Evaluate Offer'
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {evaluation && (
        <div className="space-y-6">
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
                  <p className="text-gray-700">{evaluation.analysis.recommendation}</p>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Key Considerations</h4>
                  <ul className="space-y-2">
                    {evaluation.analysis.considerations.map((consideration: any, idx: number) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-purple-600 mt-1">•</span>
                        <span className="text-gray-700">{consideration}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h4 className="font-semibold text-yellow-900 mb-2">Risk Assessment</h4>
                  <p className="text-gray-700">{evaluation.analysis.riskAssessment}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default OfferEvaluationTab;