import React, { useState } from 'react';
import { DollarSign, TrendingUp, MessageSquare, Calculator, Target, Scale } from 'lucide-react';
import TalkingPointsTab from './negotiationTab';
import OfferEvaluationTab from './offerEvaluationTab';
import CounterOfferTab from './counterOffer';
import CompareOffersTab from './compareOffersTab';
import { apiClient } from '@/lib/api';
import { researchMarketSalary } from '@/lib/salaryNegotiation.api';

const SalaryNegotiationDashboard = () => {
  const [activeTab, setActiveTab] = useState('market');
  const [marketData, setMarketData] = useState<any | null>(null);

  const MarketResearchTab = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [localMarketData, setLocalMarketData] = useState(marketData);
    const [expanded, setExpanded] = useState({ factors: true, comparable: true });
    
    const [form, setForm] = useState({
      roleTitle: '',
      location: '',
      yearsOfExperience: '',
      companySize: '',
      industry: '',
      skills: ''
    });

    const handleSubmit = async () => {
      if (!form.roleTitle || !form.location || !form.yearsOfExperience) {
        setError('Please fill in all required fields');
        return;
      }
      
      setLoading(true);
      setError('');
      
      try {

        const skillsArray = form.skills ? form.skills.split(',').map(s => s.trim()).filter(Boolean) : [];
        
        const data = await researchMarketSalary({
            roleTitle: form.roleTitle,
            location: form.location,
            yearsOfExperience: parseInt(form.yearsOfExperience),
            companySize: (form.companySize as any) || undefined,
            industry: form.industry || undefined,
            skills: skillsArray.length > 0 ? skillsArray : undefined
        });
                
        if (data.success) {
          setLocalMarketData(data.data);
          setMarketData(data.data);
        } else {
          setError(data.error || 'Failed to research market data');
        }
      } catch (err) {
        setError('An error occurred. Please try again.');
        console.error(err);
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

    const getImpactColor = (impact: string) => {
      switch (impact) {
        case 'high': return 'bg-red-100 text-red-800 border-red-200';
        case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        case 'low': return 'bg-green-100 text-green-800 border-green-200';
        default: return 'bg-gray-100 text-gray-800 border-gray-200';
      }
    };

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg border shadow-sm">
          <div className="p-6 border-b">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <TrendingUp size={24} className="text-blue-600" />
              Market Salary Research
            </h2>
            <p className="text-gray-600 mt-2">
              Get comprehensive salary data based on role, location, and experience level
            </p>
          </div>
          
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.roleTitle}
                  onChange={(e) => setForm({...form, roleTitle: e.target.value})}
                  placeholder="e.g., Senior Software Engineer"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Location <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({...form, location: e.target.value})}
                  placeholder="e.g., San Francisco, CA"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Years of Experience <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.yearsOfExperience}
                  onChange={(e) => setForm({...form, yearsOfExperience: e.target.value})}
                  placeholder="e.g., 5"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company Size
                </label>
                <select
                  value={form.companySize}
                  onChange={(e) => setForm({...form, companySize: e.target.value})}
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select size</option>
                  <option value="startup">Startup (1-50)</option>
                  <option value="small">Small (51-200)</option>
                  <option value="medium">Medium (201-1000)</option>
                  <option value="large">Large (1001-5000)</option>
                  <option value="enterprise">Enterprise (5000+)</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Industry
                </label>
                <input
                  type="text"
                  value={form.industry}
                  onChange={(e) => setForm({...form, industry: e.target.value})}
                  placeholder="e.g., Technology, Finance"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Key Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.skills}
                  onChange={(e) => setForm({...form, skills: e.target.value})}
                  placeholder="e.g., React, Node.js, AWS"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full md:w-auto px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {loading ? 'Researching...' : 'Research Market Data'}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {localMarketData && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg border shadow-sm p-6">
              <h3 className="text-xl font-bold mb-6">{localMarketData.roleTitle} in {localMarketData.location}</h3>
              
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <div className="text-sm text-gray-600 mb-1">25th Percentile</div>
                  <div className="text-xl font-bold text-gray-900">
                    {formatCurrency(localMarketData.marketData.percentile25)}
                  </div>
                </div>
                
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="text-sm text-blue-600 mb-1">Median (50th)</div>
                  <div className="text-xl font-bold text-blue-900">
                    {formatCurrency(localMarketData.marketData.percentile50)}
                  </div>
                </div>
                
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <div className="text-sm text-green-600 mb-1">75th Percentile</div>
                  <div className="text-xl font-bold text-green-900">
                    {formatCurrency(localMarketData.marketData.percentile75)}
                  </div>
                </div>
                
                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                  <div className="text-sm text-purple-600 mb-1">90th Percentile</div>
                  <div className="text-xl font-bold text-purple-900">
                    {formatCurrency(localMarketData.marketData.percentile90)}
                  </div>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <div className="text-sm text-gray-600 mb-1">Average</div>
                  <div className="text-xl font-bold text-gray-900">
                    {formatCurrency(localMarketData.marketData.average)}
                  </div>
                </div>
              </div>
              
              <div className="mt-4 text-sm text-gray-500">
                Based on {localMarketData.marketData.dataPoints.toLocaleString()} data points
              </div>
            </div>

            <div className="bg-white rounded-lg border shadow-sm">
              <div className="p-6">
                <h3 className="text-lg font-semibold mb-4">Compensation Factors</h3>
                <div className="space-y-3">
                  {localMarketData.factors.map((factor: any, idx: number) => (
                    <div key={idx} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-semibold">{factor.factor}</h4>
                        <span className={`px-2 py-1 text-xs font-medium rounded border ${getImpactColor(factor.impact)}`}>
                          {factor.impact.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{factor.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg border shadow-sm p-6">
              <h3 className="text-lg font-semibold mb-4">Comparable Roles</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {localMarketData.comparableRoles.map((role: any, idx: number) => (
                  <div key={idx} className="border rounded-lg p-4 bg-gray-50">
                    <h4 className="font-semibold mb-2">{role.title}</h4>
                    <p className="text-lg font-bold text-blue-600">{role.salaryRange}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const tabs = [
    { id: 'market', name: 'Market Research', icon: TrendingUp },
    { id: 'evaluation', name: 'Offer Evaluation', icon: Calculator },
    { id: 'compare', name: 'Compare Offers', icon: Scale },
    { id: 'talking', name: 'Talking Points', icon: MessageSquare },
  ];

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-4xl font-bold flex items-center gap-3 mb-2">
          <DollarSign size={36} className="text-green-600" />
          Salary Negotiation Toolkit
        </h1>
        <p className="text-gray-600 text-lg">
          AI-powered tools to research, prepare, and negotiate competitive compensation
        </p>
      </div>

      <div className="bg-white rounded-lg border shadow-sm mb-6">
        <div className="flex overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 font-medium whitespace-nowrap border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <Icon size={20} />
                {tab.name}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        {activeTab === 'market' && <MarketResearchTab />}
        {activeTab === 'talking' && (
          <div className="text-center py-12 text-gray-500">
            <TalkingPointsTab marketData={marketData} />
          </div>
        )}
        {activeTab === 'evaluation' && (
          <div className="text-center py-12 text-gray-500">
            <OfferEvaluationTab />
          </div>
        )}
        {activeTab === 'compare' && (
          <div className="text-center py-12 text-gray-500">
            <CompareOffersTab />
          </div>
        )}
        {activeTab === 'counter' && (
          <div className="text-center py-12 text-gray-500">
            <CounterOfferTab marketData={marketData}/>
          </div>
        )}
      </div>
    </div>
  );
};

export default SalaryNegotiationDashboard;