import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  TrendingUp, 
  TrendingDown,
  ArrowDown,
  CheckCircle2,
  XCircle,
  Target,
  BarChart3,
  AlertCircle
} from 'lucide-react';
import { getApplicationSuccessRate, ApplicationSuccessRateData } from '@/lib/jobs.api';
import { apiClient } from '@/lib/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell
} from 'recharts';

export default function ApplicationSuccessRateAnalysis() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ApplicationSuccessRateData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState('all');
  const [dateRange, setDateRange] = useState<{ start: string; end: string } | null>(null);

  useEffect(() => {
    loadData();
  }, [timeframe, dateRange]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Build query params
      const params = new URLSearchParams();
      if (dateRange && dateRange.start && dateRange.end) {
        params.append('startDate', dateRange.start);
        params.append('endDate', dateRange.end);
      } else if (timeframe !== 'all') {
        params.append('days', timeframe);
      }
      
      const url = params.toString() 
        ? `/ai/application-success-rate?${params.toString()}`
        : '/ai/application-success-rate';
      
      const result = await apiClient.fetch<{ success: boolean; data: ApplicationSuccessRateData }>(url).then(res => res.data);
      setData(result);
    } catch (err: any) {
      console.error('Failed to load application success rate:', err);
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading application success rate analysis...</p>
          </div>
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

  const funnelStages = [
    { label: 'Interested', value: data.funnel.interested, color: '#3b82f6' },
    { label: 'Applied', value: data.funnel.applied, color: '#6366f1' },
    { label: 'Phone Screen', value: data.funnel.phoneScreen, color: '#8b5cf6' },
    { label: 'Interview', value: data.funnel.interview, color: '#a855f7' },
    { label: 'Offer', value: data.funnel.offer, color: '#10b981' },
  ];

  const maxValue = Math.max(...funnelStages.map(s => s.value), 1);

  // Use stagesReached (history-based) for conversion rate display if available, otherwise fall back to funnel (current state)
  const stagesReached = data.stagesReached || {
    interested: data.funnel.interested,
    applied: data.funnel.applied,
    phoneScreen: data.funnel.phoneScreen,
    interview: data.funnel.interview,
    offer: data.funnel.offer
  };

  const conversionData = [
    {
      stage: 'Interested → Applied',
      rate: data.conversionRates.interestedToApplied,
      value: stagesReached.applied,
      total: stagesReached.interested
    },
    {
      stage: 'Applied → Phone Screen',
      rate: data.conversionRates.appliedToPhoneScreen,
      value: stagesReached.phoneScreen,
      total: stagesReached.applied
    },
    {
      stage: 'Phone Screen → Interview',
      rate: data.conversionRates.phoneScreenToInterview,
      value: stagesReached.interview,
      total: stagesReached.phoneScreen
    },
    {
      stage: 'Interview → Offer',
      rate: data.conversionRates.interviewToOffer,
      value: stagesReached.offer,
      total: stagesReached.interview
    }
  ];

  const chartData = funnelStages.map(stage => ({
    name: stage.label,
    count: stage.value
  }));

  const COLORS = ['#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#10b981'];

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Application Success Rate Analysis</h1>
          <p className="text-gray-600 mt-1">Track conversion rates and identify bottlenecks in your application process</p>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Applications</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{data.totalApplications}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Target className="text-blue-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Offers</p>
                <p className="text-3xl font-bold text-green-600 mt-2">{data.totalOffers}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle2 className="text-green-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Overall Success Rate</p>
                <p className="text-3xl font-bold text-purple-600 mt-2">{data.overallSuccessRate}%</p>
                <p className="text-xs text-gray-500 mt-1">
                  {data.totalOffers} offers from {data.totalApplications} applications
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <TrendingUp className="text-purple-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Conversion Funnel Visualization */}
      <Card>
        <CardHeader>
          <CardTitle>Application Funnel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {funnelStages.map((stage, index) => {
              const widthPercent = maxValue > 0 ? (stage.value / maxValue) * 100 : 0;
              const prevStage = index > 0 ? funnelStages[index - 1] : null;
              
              // Get drop-off data from backend (only shows actual drop-offs, not in-progress jobs)
              const dropOffData = data.dropOffAnalysis.find(d => d.stage === stage.label);
              const dropOff = dropOffData?.dropOff || 0;
              const dropOffPercent = dropOffData?.dropOffPercent || 0;

              return (
                <div key={stage.label} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-gray-700 w-32">{stage.label}</span>
                      <div className="flex-1 relative">
                        <div className="w-full h-12 bg-gray-200 rounded-lg overflow-hidden">
                          <div
                            className="h-full flex items-center justify-end px-4 text-white text-sm font-medium transition-all duration-500 rounded-lg"
                            style={{ 
                              width: `${widthPercent}%`,
                              backgroundColor: stage.color
                            }}
                          >
                            {stage.value > 0 && stage.value}
                          </div>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-gray-900 w-16 text-right">{stage.value}</span>
                    </div>
                  </div>
                  {/* Only show drop-off if it's an actual drop-off (job reached stage and moved backward/rejected) */}
                  {dropOff > 0 && (
                    <div className="flex items-center gap-2 ml-36 text-xs text-red-600">
                      <ArrowDown size={12} />
                      <span>{dropOff} dropped ({dropOffPercent}%)</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Conversion Rates */}
      <Card>
        <CardHeader>
          <CardTitle>Stage-by-Stage Conversion Rates</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={conversionData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="stage" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip 
                formatter={(value: number) => [`${value}%`, 'Conversion Rate']}
              />
              <Legend />
              <Bar dataKey="rate" fill="#3b82f6" name="Conversion Rate (%)" />
            </BarChart>
          </ResponsiveContainer>

          <div className="mt-6 space-y-3">
            {conversionData.map((item, index) => {
              // Check if stage was skipped (denominator is 0 but numerator > 0 AND rate is 0)
              // If rate > 0 when total is 0, it means the backend calculated it (e.g., 100% for Interested → Applied)
              const isSkipped = item.total === 0 && item.value > 0 && item.rate === 0;
              const showRate = item.total > 0 || item.rate > 0; // Show rate if we have a denominator OR if backend calculated a rate
              
              return (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-gray-900">{item.stage}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-600">
                        {item.value} / {item.total || item.value}
                      </span>
                      <span className={`text-lg font-bold ${
                        isSkipped ? 'text-gray-500' :
                        item.rate >= 50 ? 'text-green-600' : 
                        item.rate >= 25 ? 'text-yellow-600' : 
                        'text-red-600'
                      }`}>
                        {isSkipped ? 'Skipped' : showRate ? `${item.rate}%` : 'N/A'}
                      </span>
                    </div>
                  </div>
                  {showRate && !isSkipped && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-300 ${
                          item.rate >= 50 ? 'bg-green-500' : 
                          item.rate >= 25 ? 'bg-yellow-500' : 
                          'bg-red-500'
                        }`}
                        style={{ width: `${Math.min(item.rate, 100)}%` }}
                      />
                    </div>
                  )}
                  {isSkipped && (
                    <p className="text-xs text-gray-500 italic">This stage was skipped - candidates progressed directly to the next stage</p>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Key Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {data.overallSuccessRate >= 20 && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                <CheckCircle2 className="text-green-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <p className="font-medium text-green-900">Strong Overall Performance</p>
                  <p className="text-sm text-green-700 mt-1">
                    Your {data.overallSuccessRate}% success rate is above the industry average of ~10-15%.
                  </p>
                </div>
              </div>
            )}

            {data.overallSuccessRate < 10 && data.totalApplications >= 10 && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
                <AlertCircle className="text-yellow-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <p className="font-medium text-yellow-900">Opportunity for Improvement</p>
                  <p className="text-sm text-yellow-700 mt-1">
                    Consider refining your application strategy. Your success rate could be improved.
                  </p>
                </div>
              </div>
            )}

            {data.conversionRates.interviewToOffer >= 50 && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-3">
                <TrendingUp className="text-blue-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <p className="font-medium text-blue-900">Excellent Interview Performance</p>
                  <p className="text-sm text-blue-700 mt-1">
                    {data.conversionRates.interviewToOffer}% of your interviews result in offers - great work!
                  </p>
                </div>
              </div>
            )}

            {data.conversionRates.appliedToPhoneScreen < 20 && data.funnel.applied >= 10 && (
              <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg flex items-start gap-3">
                <AlertCircle className="text-orange-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <p className="font-medium text-orange-900">Application Quality Focus</p>
                  <p className="text-sm text-orange-700 mt-1">
                    Only {data.conversionRates.appliedToPhoneScreen}% of applications reach phone screens. 
                    Consider tailoring your applications more closely to job requirements.
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Breakdowns by Category */}
      {data.breakdowns && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Industry Breakdown */}
          {data.breakdowns.byIndustry.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Success Rate by Industry</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.breakdowns.byIndustry.map((item, index) => (
                    <div key={index} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">{item.industry}</span>
                        <span className="text-sm font-bold text-blue-600">{item.successRate}%</span>
                      </div>
                      <div className="text-xs text-gray-600 mb-2">
                        {item.offers} offers / {item.applied} applied
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-500 h-2 rounded-full"
                          style={{ width: `${Math.min(item.successRate, 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Company Size Breakdown */}
          {data.breakdowns.byCompanySize.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Success Rate by Company Size</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.breakdowns.byCompanySize.map((item, index) => (
                    <div key={index} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">{item.size}</span>
                        <span className="text-sm font-bold text-green-600">{item.successRate}%</span>
                      </div>
                      <div className="text-xs text-gray-600 mb-2">
                        {item.offers} offers / {item.applied} applied
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-green-500 h-2 rounded-full"
                          style={{ width: `${Math.min(item.successRate, 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Application Source Breakdown */}
          {data.breakdowns.bySource.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Success Rate by Application Source</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.breakdowns.bySource.map((item, index) => (
                    <div key={index} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">{item.source}</span>
                        <span className="text-sm font-bold text-purple-600">{item.successRate}%</span>
                      </div>
                      <div className="text-xs text-gray-600 mb-2">
                        {item.offers} offers / {item.applied} applied
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-purple-500 h-2 rounded-full"
                          style={{ width: `${Math.min(item.successRate, 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Application Method Breakdown */}
          {data.breakdowns.byMethod.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Success Rate by Application Method</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.breakdowns.byMethod.map((item, index) => (
                    <div key={index} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">{item.method}</span>
                        <span className="text-sm font-bold text-orange-600">{item.successRate}%</span>
                      </div>
                      <div className="text-xs text-gray-600 mb-2">
                        {item.offers} offers / {item.applied} applied
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-orange-500 h-2 rounded-full"
                          style={{ width: `${Math.min(item.successRate, 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Timing Patterns */}
      {data.timingPatterns && (
        <Card>
          <CardHeader>
            <CardTitle>Optimal Application Timing</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Best Day to Apply</h3>
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600">{data.timingPatterns.optimalDay.day}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    {data.timingPatterns.optimalDay.successRate}% success rate
                  </p>
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Best Hour to Apply</h3>
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-600">
                    {data.timingPatterns.optimalHour.hour}:00
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    {data.timingPatterns.optimalHour.successRate}% success rate
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Customization Impact */}
      {data.customizationImpact && (
        <Card>
          <CardHeader>
            <CardTitle>Customization Impact Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">With Customization</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Applications:</span>
                    <span className="font-semibold">{data.customizationImpact.withCustomization.applied}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Response Rate:</span>
                    <span className="font-semibold text-blue-600">
                      {data.customizationImpact.withCustomization.responseRate}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Success Rate:</span>
                    <span className="font-semibold text-green-600">
                      {data.customizationImpact.withCustomization.successRate}%
                    </span>
                  </div>
                </div>
              </div>
              <div className="p-4 border rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Without Customization</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Applications:</span>
                    <span className="font-semibold">{data.customizationImpact.withoutCustomization.applied}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Response Rate:</span>
                    <span className="font-semibold text-blue-600">
                      {data.customizationImpact.withoutCustomization.responseRate}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Success Rate:</span>
                    <span className="font-semibold text-green-600">
                      {data.customizationImpact.withoutCustomization.successRate}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
            {data.customizationImpact.withCustomization.applied > 0 && 
             data.customizationImpact.withoutCustomization.applied > 0 && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-700">
                  <strong>Impact:</strong> Customized applications show a{' '}
                  {data.customizationImpact.withCustomization.successRate - 
                   data.customizationImpact.withoutCustomization.successRate > 0 ? '+' : ''}
                  {data.customizationImpact.withCustomization.successRate - 
                   data.customizationImpact.withoutCustomization.successRate}% 
                  {' '}difference in success rate
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

