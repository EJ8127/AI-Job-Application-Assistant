import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Award,
  Target,
  Calendar,
  Clock,
  Phone,
  Video,
  Building2,
  Users,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Lightbulb,
  Download,
  Filter,
  RefreshCw,
  BarChart2,
  Activity,
  Minus
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { getInterviewStrengthsWeaknesses, type InterviewStrengthsWeaknesses } from '@/lib/jobs.api';

// Type definitions for analytics data
interface ConversionFunnel {
  interested: number;
  applied: number;
  phoneScreen: number;
  interview: number;
  offer: number;
  rejected: number;
}

interface ConversionRates {
  interestedToApplied: number;
  appliedToPhoneScreen: number;
  phoneScreenToInterview: number;
  interviewToOffer: number;
  overallSuccess: number;
}

interface AnalyticsOverview {
  totalJobs: number;
  conversionFunnel: ConversionFunnel;
  conversionRates: ConversionRates;
  averageTimeToOffer: number;
  activeInterviews: number;
  totalInterviews: number;
}

interface TimeSeriesDataPoint {
  period: string;
  applied: number;
  interviews: number;
  offers: number;
  successRate: number;
}

interface IndustryPerformance {
  industry: string;
  interviews: number;
  offers: number;
  successRate: number;
}

interface TrendsData {
  timeSeriesData: TimeSeriesDataPoint[];
  industryPerformance: IndustryPerformance[];
  improvementTrend: 'improving' | 'stable' | 'declining';
}

interface FormatBreakdown {
  format: 'phone' | 'video' | 'onsite' | 'hybrid';
  total: number;
  successful: number;
  successRate: number;
  avgTimeToDecision: number;
}

interface CompanyTypeAnalysis {
  companyType: string;
  interviews: number;
  offers: number;
  successRate: number;
}

interface FormatAnalysis {
  formatBreakdown: FormatBreakdown[];
  companyTypeAnalysis: CompanyTypeAnalysis[];
}

interface Insight {
  area?: string;
  evidence?: string;
  suggestion?: string;
  priority?: 'high' | 'medium' | 'low';
  strategy?: string;
  reasoning?: string;
}

interface Benchmarks {
  yourSuccessRate: number;
  industryAverage: number;
  topPerformers: number;
}

interface InsightsData {
  strengths: Insight[];
  improvements: Insight[];
  optimalStrategies: Insight[];
  benchmarks: Benchmarks;
}

interface InterviewAnalyticsDashboardProps {
  userId?: string;
  onClose?: () => void;
}

const fetchAnalyticsOverview = async () => {
  console.log('🔵 Fetching overview...');
  const response = await apiClient.fetch<{ success: boolean; data: AnalyticsOverview }>('/ai/interview-analytics/overview');
  console.log('✅ Overview response:', response);
  return response.data;
};

const fetchAnalyticsTrends = async (timeframe: string) => {
  console.log('🔵 Fetching trends...');
  const response = await apiClient.fetch<{ success: boolean; data: TrendsData }>(`/ai/interview-analytics/trends?timeframe=${timeframe}`);
  console.log('✅ Trends response:', response);
  return response.data;
};

const fetchFormatAnalysis = async () => {
  console.log('🔵 Fetching format analysis...');
  const response = await apiClient.fetch<{ success: boolean; data: FormatAnalysis }>('/ai/interview-analytics/format-analysis');
  console.log('✅ Format analysis response:', response);
  return response.data;
};

const fetchInsights = async () => {
  console.log('🔵 Fetching insights...');
  const response = await apiClient.fetch<{ success: boolean; data: InsightsData }>('/ai/interview-analytics/insights');
  console.log('✅ Insights response:', response);
  return response.data;
};

export default function InterviewAnalyticsDashboard({ userId, onClose }: InterviewAnalyticsDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState<'3m' | '6m' | '1y' | 'all'>('6m');
  const [overview, setOverview] = useState<AnalyticsOverview>();

  const [trends, setTrends] = useState<TrendsData>();

  const [formatAnalysis, setFormatAnalysis] = useState<FormatAnalysis>();

  const [insights, setInsights] = useState<InsightsData>();
  const [strengthsWeaknesses, setStrengthsWeaknesses] = useState<InterviewStrengthsWeaknesses>();

  useEffect(() => {
  loadAllData();
}, [timeframe]);

const loadAllData = async () => {
  setLoading(true);
  try {
    const [overviewData, trendsData, formatData, insightsData, strengthsWeaknessesData] = await Promise.all([
      fetchAnalyticsOverview(),
      fetchAnalyticsTrends(timeframe),
      fetchFormatAnalysis(),
      fetchInsights(),
      getInterviewStrengthsWeaknesses().catch(() => null)
    ]);
    
    console.log('Overview data structure:', overviewData);
    console.log('Trends data structure:', trendsData);
    console.log('Format data structure:', formatData);
    console.log('Insights data structure:', insightsData);
    console.log('Strengths/Weaknesses data structure:', strengthsWeaknessesData);
    
    setOverview(overviewData || null);
    setTrends(trendsData || null);
    setFormatAnalysis(formatData || null);
    setInsights(insightsData || null);
    setStrengthsWeaknesses(strengthsWeaknessesData || undefined);
  } catch (error) {
    console.error('[Analytics] Failed to load data:', error);
  } finally {
    setLoading(false);
  }
};

  const handleRefresh = () => {
  loadAllData();
};

  // Chart colors
  const COLORS = {
    primary: '#3bafba',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    purple: '#8b5cf6',
    blue: '#3b82f6'
  };

  const PIE_COLORS = ['#3bafba', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  const getTrendIcon = (trend: 'improving' | 'stable' | 'declining') => {
    switch (trend) {
      case 'improving':
        return <TrendingUp className="text-green-600" size={20} />;
      case 'declining':
        return <TrendingDown className="text-red-600" size={20} />;
      default:
        return <Minus className="text-gray-600" size={20} />;
    }
  };

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'phone':
        return <Phone size={16} />;
      case 'video':
        return <Video size={16} />;
      case 'onsite':
        return <Building2 size={16} />;
      case 'hybrid':
        return <Users size={16} />;
      default:
        return <Activity size={16} />;
    }
  };

  const getPriorityColor = (priority: 'high' | 'medium' | 'low') => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'low':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3bafba] mx-auto mb-4"></div>
            <p className="text-gray-600">Loading analytics...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center justify-center gap-2">
            <BarChart2 size={28} className="text-[#3bafba]" />
            Interview Analytics
          </h2>
          <p className="text-gray-600 mt-1">Track your interview performance and identify improvement opportunities</p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value as any)}
            className="border rounded-md px-3 py-2 text-sm"
          >
            <option value="3m">Last 3 months</option>
            <option value="6m">Last 6 months</option>
            <option value="1y">Last year</option>
            <option value="all">All time</option>
          </select>
          <Button variant="outline" size="sm" onClick={handleRefresh}>
            <RefreshCw size={16} />
          </Button>
          {onClose && (
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="formats">Formats</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6 mt-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Interviews</p>
                    <p className="text-3xl font-bold text-gray-900">{overview?.totalInterviews}</p>
                  </div>
                  <Target className="text-blue-600" size={32} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Offer Rate</p>
                    <p className="text-3xl font-bold text-green-600">
                      {(() => {
                        const offer = overview?.conversionFunnel.offer ?? 0;
                        const total = overview?.totalJobs ?? 0;
                        const interested = overview?.conversionFunnel.interested ?? 0;

                        const denom = total - interested;
                        const percent = denom > 0 ? (offer / denom) * 100 : 0;

                        return percent.toFixed(2);
                      })()}%
                  </p>
                  </div>
                  <Award className="text-green-600" size={32} />
                </div>
                <div className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                  {overview?.conversionFunnel?.offer} offers received
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Avg. Time to Offer</p>
                    <p className="text-3xl font-bold text-purple-600">{overview?.averageTimeToOffer}</p>
                    <p className="text-xs text-gray-500">days</p>
                  </div>
                  <Clock className="text-purple-600" size={32} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Active Interviews</p>
                    <p className="text-3xl font-bold text-orange-600">{overview?.activeInterviews}</p>
                  </div>
                  <Activity className="text-orange-600" size={32} />
                </div>
                <div className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                  In progress
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Conversion Funnel */}
          <Card>
            <CardHeader>
              <CardTitle>Application Funnel</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { label: 'Interested', value: overview?.conversionFunnel?.interested, color: 'bg-blue-500', rate: null },
                  { label: 'Applied', value: overview?.conversionFunnel?.applied, color: 'bg-blue-600' },
                  { label: 'Phone Screen', value: overview?.conversionFunnel?.phoneScreen, color: 'bg-purple-500'},
                  { label: 'Interview', value: overview?.conversionFunnel?.interview, color: 'bg-purple-600'},
                  { label: 'Offer', value: overview?.conversionFunnel?.offer, color: 'bg-green-500'},
                  { label: 'Rejected', value: overview?.conversionFunnel?.rejected, color: 'bg-red-500'}
                ].map((stage, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-gray-700 w-28">{stage.label}</span>
                        <div className="flex-1 h-8 bg-gray-200 rounded-full overflow-hidden" style={{ width: '400px' }}>
                          <div 
                            className={`h-full ${stage.color} flex items-center justify-end px-3 text-white text-sm font-medium transition-all duration-500`}
                            style={{ width: `${((stage.value || 0) / (overview?.totalJobs || 1)) * 100}%` }}
                          >
                            {stage.value}
                          </div>
                        </div>
                      </div>
                      
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 pt-6 border-t">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <CheckCircle2 className="mx-auto mb-2 text-green-600" size={24} />
                    <p className="text-sm text-gray-600">Overall Interview Success Rate</p>
                    <p className="text-3xl font-bold text-green-600">
                      {(() => {
                        const offer = overview?.conversionFunnel.offer ?? 0;
                        const interviews = overview?.conversionFunnel.interview ?? 0;

                        const percent = interviews > 0 ? (offer / interviews) * 100 : 0;

                        return percent.toFixed(2);
                      })()}%
                  </p>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <XCircle className="mx-auto mb-2 text-red-600" size={24} />
                    <p className="text-sm text-gray-600">Overall Job Rejection Rate</p>
                    <p className="text-3xl font-bold text-red-600">
                      {(() => {
                        const rejected = overview?.conversionFunnel.rejected ?? 0;
                        const total = overview?.totalJobs ?? 0;
                        const interested = overview?.conversionFunnel.interested ?? 0;
                        const denom = total - interested;

                        const percent = denom > 0 ? (rejected / denom) * 100 : 0;

                        return percent.toFixed(2);
                      })()}%
                  </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends" className="space-y-6 mt-6">
          {/* Trend Indicator */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                {getTrendIcon(trends?.improvementTrend || "stable")}
                <div>
                  <p className="text-sm text-gray-600">Performance Trend</p>
                  <p className="text-lg font-semibold capitalize">{trends?.improvementTrend}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Time Series Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Performance Over Time</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={trends?.timeSeriesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="applied" stroke={COLORS.blue} name="Applied" dot={{ r: 6 }} />
                  <Line type="monotone" dataKey="interviews" stroke={COLORS.purple} name="Interviews" dot={{ r: 6 }} />
                  <Line type="monotone" dataKey="offers" stroke={COLORS.success} name="Offers" dot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Success Rate Trend */}
          <Card>
            <CardHeader>
              <CardTitle>Success Rate Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={trends?.timeSeriesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="successRate" stroke={COLORS.success} fill={COLORS.success} fillOpacity={0.3} name="Success Rate %" dot={{ r: 6 }} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Industry Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Performance by Industry</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={trends?.industryPerformance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="industry" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="interviews" fill={COLORS.primary} name="Interviews" />
                  <Bar dataKey="offers" fill={COLORS.success} name="Offers" />
                </BarChart>
              </ResponsiveContainer>

              <div className="mt-4 space-y-2">
                {trends?.industryPerformance?.map((industry, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-900">{industry.industry}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-600">{industry.interviews} interviews</span>
                      <Badge className={industry.successRate >= 40 ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'}>
                        {industry.successRate}% success
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Formats Tab */}
        <TabsContent value="formats" className="space-y-6 mt-6">
          {/* Format Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Success Rate by Interview Format</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={formatAnalysis?.formatBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="format" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total" fill={COLORS.primary} name="Total" />
                  <Bar dataKey="successful" fill={COLORS.success} name="Successful" />
                </BarChart>
              </ResponsiveContainer>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {formatAnalysis?.formatBreakdown?.map((format, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-3">
                      {getFormatIcon(format.format)}
                      <span className="font-medium capitalize">{format.format}</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Total</span>
                        <span className="font-semibold">{format.total}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Success Rate</span>
                        <Badge className={format.successRate >= 40 ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'}>
                          {format.successRate}%
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Avg. Decision</span>
                        <span className="font-semibold">{format.avgTimeToDecision}d</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Company Type Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Performance by Company Type</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={formatAnalysis?.companyTypeAnalysis}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="companyType" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="interviews" fill={COLORS.primary} name="Interviews" />
                  <Bar dataKey="offers" fill={COLORS.success} name="Offers" />
                </BarChart>
              </ResponsiveContainer>

              <div className="mt-4 space-y-2">
                {formatAnalysis?.companyTypeAnalysis?.map((company, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-900">{company.companyType}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-600">{company.interviews} interviews</span>
                      <Badge className={company.successRate >= 40 ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'}>
                        {company.successRate}% success
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Strongest and Weakest Interview Areas */}
          {strengthsWeaknesses && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award size={20} />
                  Strongest & Weakest Interview Areas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* By Category */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4 text-gray-900">By Question Category</h3>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-medium text-green-700 mb-2">Strongest Areas</p>
                        {strengthsWeaknesses.byCategory.strongest.length > 0 ? (
                          <div className="space-y-2">
                            {strengthsWeaknesses.byCategory.strongest.map((area, idx) => (
                              <div key={idx} className="p-3 bg-green-50 rounded-lg border border-green-200">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium text-gray-900">{area.category}</span>
                                  <span className="text-lg font-bold text-green-600">{area.avgScore}/100</span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">{area.count} practice sessions</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">Not enough data yet</p>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-red-700 mb-2">Areas for Improvement</p>
                        {strengthsWeaknesses.byCategory.weakest.length > 0 ? (
                          <div className="space-y-2">
                            {strengthsWeaknesses.byCategory.weakest.map((area, idx) => (
                              <div key={idx} className="p-3 bg-red-50 rounded-lg border border-red-200">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium text-gray-900">{area.category}</span>
                                  <span className="text-lg font-bold text-red-600">{area.avgScore}/100</span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">{area.count} practice sessions</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">Not enough data yet</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* By Format */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4 text-gray-900">By Interview Format</h3>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-medium text-green-700 mb-2">Best Performing Formats</p>
                        {strengthsWeaknesses.byFormat.strongest.length > 0 ? (
                          <div className="space-y-2">
                            {strengthsWeaknesses.byFormat.strongest.map((format, idx) => (
                              <div key={idx} className="p-3 bg-green-50 rounded-lg border border-green-200">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium text-gray-900">{format.format}</span>
                                  <span className="text-lg font-bold text-green-600">{format.successRate}%</span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">{format.total} interviews</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">Not enough data yet</p>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-red-700 mb-2">Formats Needing Work</p>
                        {strengthsWeaknesses.byFormat.weakest.length > 0 ? (
                          <div className="space-y-2">
                            {strengthsWeaknesses.byFormat.weakest.map((format, idx) => (
                              <div key={idx} className="p-3 bg-red-50 rounded-lg border border-red-200">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium text-gray-900">{format.format}</span>
                                  <span className="text-lg font-bold text-red-600">{format.successRate}%</span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">{format.total} interviews</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">Not enough data yet</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Common Feedback Themes */}
                {strengthsWeaknesses.feedbackThemes.length > 0 && (
                  <div className="mt-6 pt-6 border-t">
                    <h3 className="text-lg font-semibold mb-4 text-gray-900">Common Feedback Themes</h3>
                    <div className="flex flex-wrap gap-2">
                      {strengthsWeaknesses.feedbackThemes.map((theme, idx) => (
                        <Badge key={idx} variant="outline" className="px-3 py-1">
                          {theme.theme} ({theme.count})
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Insights Tab */}
        <TabsContent value="insights" className="space-y-6 mt-6">
          {/* Benchmarking */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award size={20} />
                Performance Benchmarking
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Your Success Rate</span>
                    <span className="text-lg font-bold text-[#3bafba]">{insights?.benchmarks?.yourSuccessRate}%</span>
                  </div>
                  <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[#3bafba]"
                      style={{ width: `${insights?.benchmarks?.yourSuccessRate}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Industry Average</span>
                    <span className="text-lg font-bold text-gray-600">{insights?.benchmarks?.industryAverage}%</span>
                  </div>
                  <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gray-400"
                      style={{ width: `${insights?.benchmarks?.industryAverage}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Top Performers</span>
                    <span className="text-lg font-bold text-green-600">{insights?.benchmarks?.topPerformers}%</span>
                  </div>
                  <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500"
                      style={{ width: `${insights?.benchmarks?.topPerformers}%` }}
                    />
                  </div>
                </div>
              </div>

              {(insights?.benchmarks?.yourSuccessRate || 0) > (insights?.benchmarks?.industryAverage || 0) && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                  <CheckCircle2 className="text-green-600 shrink-0 mt-0.5" size={20} />
                  <div>
                    <p className="font-medium text-green-900">Above Industry Average!</p>
                    <p className="text-sm text-green-700 mt-1">
                      You're performing {((insights?.benchmarks?.yourSuccessRate || 0) - (insights?.benchmarks?.industryAverage || 0)).toFixed(1)}% better than the average candidate.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Strengths */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 size={20} className="text-green-600" />
                Your Strengths
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {insights?.strengths?.map((strength, index) => (
                  <div key={index} className="border-l-4 border-green-500 pl-4 py-3 bg-green-50 rounded-r-lg">
                    <h4 className="font-semibold text-gray-900 mb-1">{strength.area}</h4>
                    <p className="text-sm text-gray-700">{strength.evidence}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Improvements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle size={20} className="text-orange-600" />
                Areas for Improvement
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {insights?.improvements?.map((improvement, index) => (
                  <div key={index} className="border rounded-lg p-4 bg-gray-50">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold text-gray-900">{improvement.area}</h4>
                      {improvement.priority && (
                        <Badge className={getPriorityColor(improvement.priority)}>
                          {improvement.priority}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-700">{improvement.suggestion}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Optimal Strategies */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb size={20} className="text-yellow-600" />
                Recommended Strategies
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {insights?.optimalStrategies?.map((strategy, index) => (
                  <div key={index} className="border-l-4 border-yellow-500 pl-4 py-3 bg-yellow-50 rounded-r-lg">
                    <h4 className="font-semibold text-gray-900 mb-2">{strategy.strategy}</h4>
                    <p className="text-sm text-gray-700">{strategy.reasoning}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}