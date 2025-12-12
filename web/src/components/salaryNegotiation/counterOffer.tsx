import React, { useState } from 'react';
import { Loader2, Target, ChevronDown, ChevronUp, Plus, X, DollarSign, AlertCircle } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { generateCounterOffer } from '@/lib/salaryNegotiation.api';

const CounterOfferTab = ({ marketData }: any) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [strategy, setStrategy] = useState<any | null>(null);
  const [expanded, setExpanded] = useState({ counter: true, alternatives: true, script: true });
  
  const [form, setForm] = useState({
    baseSalary: '',
    signingBonus: '',
    equity: '',
    bonus: '',
    targetSalary: '',
    justification: ['']
  });

  const handleAddJustification = () => {
    setForm({
      ...form,
      justification: [...form.justification, '']
    });
  };

  const handleRemoveJustification = (index: number) => {
    const newArray = form.justification.filter((_, i) => i !== index);
    setForm({
      ...form,
      justification: newArray.length > 0 ? newArray : ['']
    });
  };

  const handleUpdateJustification = (index: number, value: string) => {
    const newArray = [...form.justification];
    newArray[index] = value;
    setForm({
      ...form,
      justification: newArray
    });
  };

  const handleSubmit = async () => {
  if (!form.baseSalary || !form.targetSalary) {
    setError('Current base salary and target salary are required');
    return;
  }

  if (!marketData) {
    setError('Please run market research first to generate counteroffer strategy');
    return;
  }

  const justifications = form.justification.filter(j => j.trim());
  if (justifications.length === 0) {
    setError('Please add at least one justification point');
    return;
  }

  setLoading(true);
  setError('');

  try {
    const data = await generateCounterOffer({
      currentOffer: {
        baseSalary: parseInt(form.baseSalary),
        signingBonus: form.signingBonus ? parseInt(form.signingBonus) : undefined,
        equity: form.equity ? parseInt(form.equity) : undefined,
        bonus: form.bonus ? parseInt(form.bonus) : undefined
      },
      targetSalary: parseInt(form.targetSalary),
      justification: justifications,
      marketData: marketData
    });

    if (data.success) {
      setStrategy(data.data);
    } else {
      setError(data.error || 'Failed to generate counteroffer strategy');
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

  const calculateCurrentTotal = () => {
    const base = parseFloat(form.baseSalary) || 0;
    const signing = parseFloat(form.signingBonus) || 0;
    const eq = parseFloat(form.equity) || 0;
    const bon = parseFloat(form.bonus) || 0;
    return base + signing + eq + bon;
  };

  const calculateIncrease = () => {
    const current = calculateCurrentTotal();
    const target = parseFloat(form.targetSalary) || 0;
    if (current === 0) return 0;
    return ((target - current) / current * 100).toFixed(1);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border shadow-sm">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Target size={24} className="text-orange-600" />
            Counteroffer Strategy
          </h2>
          <p className="text-gray-600 mt-2">
            Generate a data-driven counteroffer with justification and alternatives
          </p>
        </div>
        
        <div className="p-6 space-y-6">
          {!marketData && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle size={20} className="text-yellow-600 mt-0.5" />
              <div>
                <p className="font-semibold text-yellow-900">Market Data Recommended</p>
                <p className="text-sm text-yellow-700 mt-1">
                  For best results, run market research first to get data-backed recommendations.
                </p>
              </div>
            </div>
          )}

          <div>
            <h3 className="font-semibold text-lg mb-4">Current Offer Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Current Base Salary ($) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.baseSalary}
                  onChange={(e) => setForm({...form, baseSalary: e.target.value})}
                  placeholder="e.g., 150000"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Signing Bonus ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.signingBonus}
                  onChange={(e) => setForm({...form, signingBonus: e.target.value})}
                  placeholder="e.g., 25000"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Equity Value ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.equity}
                  onChange={(e) => setForm({...form, equity: e.target.value})}
                  placeholder="e.g., 200000"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Annual Bonus ($)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.bonus}
                  onChange={(e) => setForm({...form, bonus: e.target.value})}
                  placeholder="e.g., 30000"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
            </div>

            {form.baseSalary && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
                <div className="text-sm text-gray-600">Current Total Value</div>
                <div className="text-2xl font-bold text-gray-900">
                  {formatCurrency(calculateCurrentTotal())}
                </div>
              </div>
            )}
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-4">Target Compensation</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Target Salary ($) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.targetSalary}
                  onChange={(e) => setForm({...form, targetSalary: e.target.value})}
                  placeholder="e.g., 180000"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>

              {form.baseSalary && form.targetSalary && (
                <div className="flex items-end">
                  <div className="w-full p-4 bg-orange-50 rounded-lg border border-orange-200">
                    <div className="text-sm text-orange-600">Increase Requested</div>
                    <div className="text-2xl font-bold text-orange-900">
                      {calculateIncrease()}%
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Justification Points <span className="text-red-500">*</span>
            </label>
            <p className="text-sm text-gray-600 mb-3">
              Provide specific reasons why you deserve the target salary
            </p>
            <div className="space-y-2">
              {form.justification.map((just, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={just}
                    onChange={(e) => handleUpdateJustification(idx, e.target.value)}
                    placeholder="e.g., 8 years experience in similar roles, market data shows 75th percentile at $180k"
                    className="flex-1 px-3 py-2 border rounded-md focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  />
                  {form.justification.length > 1 && (
                    <button
                      onClick={() => handleRemoveJustification(idx)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-md"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={handleAddJustification}
                className="flex items-center gap-2 text-sm text-orange-600 hover:text-orange-700"
              >
                <Plus size={16} />
                Add Justification Point
              </button>
            </div>
          </div>
          
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full md:w-auto px-6 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Generating Strategy...
              </>
            ) : (
              'Generate Counteroffer Strategy'
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {strategy && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg border shadow-sm">
            <button
              onClick={() => setExpanded({...expanded, counter: !expanded.counter})}
              className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <DollarSign size={20} className="text-orange-600" />
                <h3 className="text-lg font-semibold">Recommended Counteroffer</h3>
              </div>
              {expanded.counter ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
            
            {expanded.counter && (
              <div className="px-6 pb-6 space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <div className="text-sm text-blue-600 mb-1">Base Salary</div>
                    <div className="text-xl font-bold text-blue-900">
                      {formatCurrency(strategy.counterOffer.baseSalary)}
                    </div>
                  </div>
                  
                  {strategy.counterOffer.signingBonus && (
                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                      <div className="text-sm text-green-600 mb-1">Signing Bonus</div>
                      <div className="text-xl font-bold text-green-900">
                        {formatCurrency(strategy.counterOffer.signingBonus)}
                      </div>
                    </div>
                  )}
                  
                  {strategy.counterOffer.equity && (
                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                      <div className="text-sm text-purple-600 mb-1">Equity</div>
                      <div className="text-xl font-bold text-purple-900">
                        {formatCurrency(strategy.counterOffer.equity)}
                      </div>
                    </div>
                  )}
                  
                  {strategy.counterOffer.bonus && (
                    <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                      <div className="text-sm text-yellow-600 mb-1">Annual Bonus</div>
                      <div className="text-xl font-bold text-yellow-900">
                        {formatCurrency(strategy.counterOffer.bonus)}
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-gradient-to-r from-orange-50 to-red-50 p-6 rounded-lg border border-orange-200">
                  <div className="text-sm text-orange-600 mb-2">Total Package Value</div>
                  <div className="text-3xl font-bold text-orange-900">
                    {formatCurrency(strategy.counterOffer.totalValue)}
                  </div>
                </div>

                <div className="bg-gray-50 border rounded-lg p-4">
                  <h4 className="font-semibold mb-2">Justification</h4>
                  <p className="text-gray-700">{strategy.justification}</p>
                </div>

                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <h4 className="font-semibold text-red-900 mb-2">Walk-Away Point</h4>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-700">Minimum acceptable offer:</span>
                    <span className="text-2xl font-bold text-red-900">
                      {formatCurrency(strategy.walkAwayPoint)}
                    </span>
                  </div>
                  <p className="text-sm text-red-700 mt-2">
                    Below this amount, consider declining the offer or continuing your job search.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg border shadow-sm">
            <button
              onClick={() => setExpanded({...expanded, alternatives: !expanded.alternatives})}
              className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <h3 className="text-lg font-semibold">Alternative Requests</h3>
              {expanded.alternatives ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
            
            {expanded.alternatives && (
              <div className="px-6 pb-6">
                <p className="text-sm text-gray-600 mb-4">
                  If they can't meet your full counteroffer, consider negotiating these alternatives:
                </p>
                <div className="space-y-3">
                  {strategy.alternativeRequests.map((request: any, idx: number) => (
                    <div key={idx} className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <span className="text-blue-600 font-bold mt-0.5">{idx + 1}.</span>
                      <span className="text-gray-700">{request}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg border shadow-sm">
            <button
              onClick={() => setExpanded({...expanded, script: !expanded.script})}
              className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <h3 className="text-lg font-semibold">Negotiation Script</h3>
              {expanded.script ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
            
            {expanded.script && (
              <div className="px-6 pb-6">
                <div className="bg-gradient-to-br from-orange-50 to-yellow-50 border border-orange-200 rounded-lg p-6">
                  <p className="text-gray-800 italic leading-relaxed">
                    "{strategy.script}"
                  </p>
                </div>
                <div className="mt-4 text-sm text-gray-600">
                  <strong>Tips for delivery:</strong>
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>Remain confident and professional throughout</li>
                    <li>Focus on value you bring, not just salary numbers</li>
                    <li>Be prepared to discuss alternatives if needed</li>
                    <li>Give them time to consider and respond</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CounterOfferTab;