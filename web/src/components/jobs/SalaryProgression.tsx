import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  DollarSign, 
  TrendingUp,
  TrendingDown,
  Award,
  BarChart3,
  Loader2,
  AlertCircle,
  Lightbulb,
  Clock,
  Target,
  Briefcase
} from 'lucide-react';
import { getSalaryProgression, SalaryProgressionData } from '@/lib/jobs.api';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { Badge } from '@/components/ui/badge';

export default function SalaryProgression() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<SalaryProgressionData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getSalaryProgression(365);
      setData(result);
    } catch (err: any) {
      console.error('Failed to load salary progression:', err);
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <AlertCircle className="mx-auto mb-4 text-red-500" size={48} />
          <p className="text-red-600">{error || 'Failed to load data'}</p>
          <button
            onClick={loadData}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Retry
          </button>
        </CardContent>
      </Card>
    );
  }

  if (data.offers.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <DollarSign className="mx-auto mb-4 text-gray-400" size={48} />
          <p className="text-gray-600">No salary offers recorded yet</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full">
      <Card>
        <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="text-blue-600" size={20} />
          Salary Progression & Market Positioning
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Average Base Salary</p>
            <p className="text-2xl font-bold text-blue-600">
              ${data.stats.averageBaseSalary.toLocaleString()}
            </p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Average Total Comp</p>
            <p className="text-2xl font-bold text-green-600">
              ${data.stats.averageTotalComp.toLocaleString()}
            </p>
          </div>
          <div className="p-4 bg-purple-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Highest Offer</p>
            <p className="text-2xl font-bold text-purple-600">
              ${data.stats.highestOffer.toLocaleString()}
            </p>
          </div>
          <div className="p-4 bg-orange-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Negotiation Success</p>
            <p className="text-2xl font-bold text-orange-600">
              {data.stats.negotiationSuccessRate.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Progression Chart */}
        {data.progression.length > 1 && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <BarChart3 className="text-blue-600" size={18} />
              Salary Progression Over Time
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.progression}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="baseSalary" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  name="Base Salary"
                />
                <Line 
                  type="monotone" 
                  dataKey="totalCompensation" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  name="Total Compensation"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Market Position */}
        {data.marketPosition && (
          <div className="p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Award className="text-blue-600" size={18} />
              Market Position
            </h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Your Percentile</span>
                <Badge variant="outline" className="text-lg">
                  {data.marketPosition.percentile}th percentile
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-4 mt-4">
                <div>
                  <p className="text-xs text-gray-500">25th Percentile</p>
                  <p className="font-semibold">${data.marketPosition.benchmark.percentile25.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">50th Percentile (Median)</p>
                  <p className="font-semibold">${data.marketPosition.benchmark.percentile50.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">75th Percentile</p>
                  <p className="font-semibold">${data.marketPosition.benchmark.percentile75.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Benefits Trends */}
        {data.benefitsTrends.averageBenefitsValue > 0 && (
          <div className="p-4 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Award className="text-blue-600" size={18} />
              Benefits Trends Analysis
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-500">Average Benefits Value</p>
                <p className="font-semibold text-lg">${Math.round(data.benefitsTrends.averageBenefitsValue).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Benefits Growth Rate</p>
                <p className={`font-semibold text-lg flex items-center gap-1 ${
                  data.benefitsTrends.benefitsGrowthRate > 0 ? 'text-green-600' : 
                  data.benefitsTrends.benefitsGrowthRate < 0 ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {data.benefitsTrends.benefitsGrowthRate > 0 ? <TrendingUp size={16} /> : 
                   data.benefitsTrends.benefitsGrowthRate < 0 ? <TrendingDown size={16} /> : null}
                  {data.benefitsTrends.benefitsGrowthRate.toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">% of Total Comp</p>
                <p className="font-semibold text-lg">{data.benefitsTrends.benefitsAsPercentOfTotal.toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Trend</p>
                <Badge variant={
                  data.benefitsTrends.trend === 'increasing' ? 'default' : 
                  data.benefitsTrends.trend === 'decreasing' ? 'destructive' : 'outline'
                }>
                  {data.benefitsTrends.trend === 'increasing' ? '📈 Increasing' : 
                   data.benefitsTrends.trend === 'decreasing' ? '📉 Decreasing' : '➡️ Stable'}
                </Badge>
              </div>
            </div>
          </div>
        )}

        {/* Career Progression Impact */}
        {data.careerProgression.roleLevelProgression.length > 0 && (
          <div className="p-4 bg-purple-50 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Briefcase className="text-purple-600" size={18} />
              Career Progression Impact
            </h3>
            <div className="space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <p className="text-xs text-gray-500">Avg Increase Per Level</p>
                  <p className="font-semibold text-lg text-purple-600">
                    +${data.careerProgression.averageIncreasePerLevel.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Level Increases</p>
                  <p className="font-semibold text-lg">{data.careerProgression.levelIncreaseCount}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Total Impact</p>
                  <p className="font-semibold text-lg text-purple-600">
                    +${data.careerProgression.progressionImpact.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Role Levels Tracked</p>
                  <p className="font-semibold text-lg">{data.careerProgression.roleLevelProgression.length}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Salary by Role Level</p>
                <div className="space-y-2">
                  {data.careerProgression.roleLevelProgression.map((level, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-white rounded">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">{level.roleLevel}</Badge>
                        <span className="text-xs text-gray-500">({level.offerCount} offer{level.offerCount !== 1 ? 's' : ''})</span>
                      </div>
                      <span className="font-semibold">${level.averageSalary.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Strategy Recommendations */}
        {data.recommendations.length > 0 && (
          <div className="p-4 bg-yellow-50 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Lightbulb className="text-yellow-600" size={18} />
              Salary Advancement Strategy Recommendations
            </h3>
            <ul className="space-y-2">
              {data.recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="text-yellow-600 mt-1">•</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Optimal Timing Insights */}
        {data.timingInsights.bestTimeToMove && (
          <div className="p-4 bg-green-50 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Clock className="text-green-600" size={18} />
              Optimal Career Move Timing
            </h3>
            <div className="space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <p className="text-xs text-gray-500">Salary Growth Rate</p>
                  <p className={`font-semibold text-lg flex items-center gap-1 ${
                    data.timingInsights.salaryGrowthRate > 10 ? 'text-green-600' : 
                    data.timingInsights.salaryGrowthRate > 5 ? 'text-yellow-600' : 'text-gray-600'
                  }`}>
                    {data.timingInsights.salaryGrowthRate > 0 ? <TrendingUp size={16} /> : null}
                    {data.timingInsights.salaryGrowthRate.toFixed(1)}%/yr
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Avg Time Between Offers</p>
                  <p className="font-semibold text-lg">
                    {data.timingInsights.averageTimeBetweenOffers > 0 
                      ? `${Math.round(data.timingInsights.averageTimeBetweenOffers / 30)} months`
                      : 'N/A'}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="p-3 bg-white rounded">
                  <p className="text-xs text-gray-500 mb-1">Best Time to Move</p>
                  <p className="text-sm font-medium text-gray-900">{data.timingInsights.bestTimeToMove}</p>
                </div>
                {data.timingInsights.recommendedNextMove && (
                  <div className="p-3 bg-white rounded">
                    <p className="text-xs text-gray-500 mb-1">Recommended Next Move</p>
                    <p className="text-sm font-medium text-gray-900">{data.timingInsights.recommendedNextMove}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Compensation Trends Chart */}
        {data.progression.length > 1 && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <BarChart3 className="text-blue-600" size={18} />
              Compensation Trends & Negotiation Outcomes
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={data.progression}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip 
                  formatter={(value: number, name: string) => {
                    if (name === 'negotiationIncrease') {
                      return `${value.toFixed(1)}%`;
                    }
                    return `$${value.toLocaleString()}`;
                  }}
                />
                <Legend />
                <Area 
                  type="monotone" 
                  dataKey="baseSalary" 
                  stackId="1"
                  stroke="#3b82f6" 
                  fill="#3b82f6"
                  fillOpacity={0.6}
                  name="Base Salary"
                />
                <Area 
                  type="monotone" 
                  dataKey="totalCompensation" 
                  stackId="2"
                  stroke="#10b981" 
                  fill="#10b981"
                  fillOpacity={0.6}
                  name="Total Compensation"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Recent Offers */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3">Recent Offers</h3>
          <div className="space-y-2">
            {data.offers.slice(0, 5).map((offer) => (
              <div key={offer.id} className="p-4 border rounded-lg">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {offer.job && (
                      <div className="mb-2">
                        <p className="font-medium text-gray-900">{offer.job.title}</p>
                        <p className="text-sm text-gray-600">{offer.job.company}</p>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <span className="text-gray-600">
                        Base: <span className="font-semibold">${offer.baseSalary.toLocaleString()}</span>
                      </span>
                      <span className="text-gray-600">
                        Total: <span className="font-semibold">${offer.totalCompensation.toLocaleString()}</span>
                      </span>
                      {offer.benefitsValue && (
                        <span className="text-gray-600">
                          Benefits: <span className="font-semibold">${Math.round(offer.benefitsValue).toLocaleString()}</span>
                        </span>
                      )}
                      {offer.negotiationAttempted && (
                        <Badge variant={offer.negotiationSuccessful ? "default" : "outline"}>
                          {offer.negotiationSuccessful 
                            ? `Negotiated${offer.negotiationIncreasePercentage ? ` (+${offer.negotiationIncreasePercentage.toFixed(1)}%)` : ''}`
                            : 'Negotiation Failed'}
                        </Badge>
                      )}
                      {offer.roleLevel && (
                        <Badge variant="outline" className="capitalize">{offer.roleLevel}</Badge>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">
                      {new Date(offer.offerDate).toLocaleDateString()}
                    </p>
                    {offer.offerAccepted && (
                      <Badge className="mt-1 bg-green-600">Accepted</Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
    </div>
  );
}

