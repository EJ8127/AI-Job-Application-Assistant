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

export default function InterviewAnalyticsDashboard({ userId, onClose }: InterviewAnalyticsDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState<'3m' | '6m' | '1y' | 'all'>('6m');
  
  // Mock data for demonstration
  const [overview, setOverview] = useState<AnalyticsOverview>({
    totalJobs: 25,
    conversionFunnel: {
      interested: 25,
      applied: 20,
      phoneScreen: 12,
      interview: 8,
      offer: 3,
      rejected: 5
    },
    conversionRates: {
      interestedToApplied: 80,
      appliedToPhoneScreen: 60,
      phoneScreenToInterview: 66.7,
      interviewToOffer: 37.5,
      overallSuccess: 12
    },
    averageTimeToOffer: 28,
    activeInterviews: 3
  });

  const [trends, setTrends] = useState<TrendsData>({
    timeSeriesData: [
      { period: '2024-07', applied: 3, interviews: 1, offers: 0, successRate: 0 },
      { period: '2024-08', applied: 5, interviews: 2, offers: 1, successRate: 50 },
      { period: '2024-09', applied: 4, interviews: 2, offers: 0, successRate: 0 },
      { period: '2024-10', applied: 4, interviews: 2, offers: 1, successRate: 50 },
      { period: '2024-11', applied: 4, interviews: 1, offers: 1, successRate: 100 }
    ],
    industryPerformance: [
      { industry: 'Technology', interviews: 5, offers: 2, successRate: 40 },
      { industry: 'Finance', interviews: 2, offers: 1, successRate: 50 },
      { industry: 'Healthcare', interviews: 1, offers: 0, successRate: 0 }
    ],
    improvementTrend: 'improving'
  });

  const [formatAnalysis, setFormatAnalysis] = useState<FormatAnalysis>({
    formatBreakdown: [
      { format: 'phone', total: 4, successful: 2, successRate: 50, avgTimeToDecision: 7 },
      { format: 'video', total: 3, successful: 1, successRate: 33.3, avgTimeToDecision: 10 },
      { format: 'onsite', total: 1, successful: 0, successRate: 0, avgTimeToDecision: 14 }
    ],
    companyTypeAnalysis: [
      { companyType: 'Startup', interviews: 3, offers: 2, successRate: 66.7 },
      { companyType: 'Mid-size', interviews: 3, offers: 1, successRate: 33.3 },
      { companyType: 'Enterprise', interviews: 2, offers: 0, successRate: 0 }
    ]
  });

  const [insights, setInsights] = useState<InsightsData>({
    strengths: [
      { area: 'Phone Interviews', evidence: 'You have a 50% success rate in phone interviews, which is above the industry average of 35%.' },
      { area: 'Application Quality', evidence: 'Your application-to-interview conversion rate of 40% is strong.' }
    ],
    improvements: [
      { area: 'Onsite Interview Preparation', suggestion: 'Consider practicing more technical deep-dives and whiteboard exercises for onsite rounds.', priority: 'high' },
      { area: 'Follow-up Strategy', suggestion: 'Send thank-you notes within 24 hours - data shows this improves offer rates by 15%.', priority: 'medium' }
    ],
    optimalStrategies: [
      { strategy: 'Focus on startups and mid-size companies', reasoning: 'Your success rate is significantly higher with these company sizes (67% vs 0% for enterprise).' },
      { strategy: 'Prioritize phone-first interview processes', reasoning: 'You perform best in phone interviews with a 50% success rate.' }
    ],
    benchmarks: {
      yourSuccessRate: 37.5,
      industryAverage: 25,
      topPerformers: 60
    }
  });

  useEffect(() => {
    // Simulate loading data
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  }, [timeframe]);

  const handleRefresh = () => {
    setLoading(true);
    // Simulate refresh
    setTimeout(() => {
      setLoading(false);
    }, 1000);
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart2 size={28} className="text-[#3bafba]" />
            Interview Analytics
          </h2>
          <p className="text-gray-600 mt-1">Track your interview performance and identify improvement opportunities</p>
        </div>
        <div className="flex items-center gap-2">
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
                    <p className="text-3xl font-bold text-gray-900">{overview.conversionFunnel.interview}</p>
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
                    <p className="text-3xl font-bold text-green-600">{overview.conversionRates.interviewToOffer}%</p>
                  </div>
                  <Award className="text-green-600" size={32} />
                </div>
                <div className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                  {overview.conversionFunnel.offer} offers received
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Avg. Time to Offer</p>
                    <p className="text-3xl font-bold text-purple-600">{overview.averageTimeToOffer}</p>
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
                    <p className="text-3xl font-bold text-orange-600">{overview.activeInterviews}</p>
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
                  { label: 'Interested', value: overview.conversionFunnel.interested, color: 'bg-blue-500', rate: null },
                  { label: 'Applied', value: overview.conversionFunnel.applied, color: 'bg-blue-600', rate: overview.conversionRates.interestedToApplied },
                  { label: 'Phone Screen', value: overview.conversionFunnel.phoneScreen, color: 'bg-purple-500', rate: overview.conversionRates.appliedToPhoneScreen },
                  { label: 'Interview', value: overview.conversionFunnel.interview, color: 'bg-purple-600', rate: overview.conversionRates.phoneScreenToInterview },
                  { label: 'Offer', value: overview.conversionFunnel.offer, color: 'bg-green-500', rate: overview.conversionRates.interviewToOffer }
                ].map((stage, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-gray-700 w-28">{stage.label}</span>
                        <div className="flex-1 h-8 bg-gray-200 rounded-full overflow-hidden" style={{ width: '400px' }}>
                          <div 
                            className={`h-full ${stage.color} flex items-center justify-end px-3 text-white text-sm font-medium transition-all duration-500`}
                            style={{ width: `${(stage.value / overview.conversionFunnel.interested) * 100}%` }}
                          >
                            {stage.value}
                          </div>
                        </div>
                      </div>
                      {stage.rate !== null && (
                        <Badge className={stage.rate >= 50 ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'}>
                          {stage.rate}% conversion
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-6 border-t">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <CheckCircle2 className="mx-auto mb-2 text-green-600" size={24} />
                    <p className="text-sm text-gray-600">Overall Success Rate</p>
                    <p className="text-2xl font-bold text-green-600">{overview.conversionRates.overallSuccess}%</p>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <XCircle className="mx-auto mb-2 text-red-600" size={24} />
                    <p className="text-sm text-gray-600">Rejected</p>
                    <p className="text-2xl font-bold text-red-600">{overview.conversionFunnel.rejected}</p>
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
                {getTrendIcon(trends.improvementTrend)}
                <div>
                  <p className="text-sm text-gray-600">Performance Trend</p>
                  <p className="text-lg font-semibold capitalize">{trends.improvementTrend}</p>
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
                <LineChart data={trends.timeSeriesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="applied" stroke={COLORS.blue} name="Applied" />
                  <Line type="monotone" dataKey="interviews" stroke={COLORS.purple} name="Interviews" />
                  <Line type="monotone" dataKey="offers" stroke={COLORS.success} name="Offers" />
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
                <AreaChart data={trends.timeSeriesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="successRate" stroke={COLORS.success} fill={COLORS.success} fillOpacity={0.3} name="Success Rate %" />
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
                <BarChart data={trends.industryPerformance}>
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
                {trends.industryPerformance.map((industry, index) => (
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
                <BarChart data={formatAnalysis.formatBreakdown}>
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
                {formatAnalysis.formatBreakdown.map((format, index) => (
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
                <BarChart data={formatAnalysis.companyTypeAnalysis}>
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
                {formatAnalysis.companyTypeAnalysis.map((company, index) => (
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
                    <span className="text-lg font-bold text-[#3bafba]">{insights.benchmarks.yourSuccessRate}%</span>
                  </div>
                  <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[#3bafba]"
                      style={{ width: `${insights.benchmarks.yourSuccessRate}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Industry Average</span>
                    <span className="text-lg font-bold text-gray-600">{insights.benchmarks.industryAverage}%</span>
                  </div>
                  <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gray-400"
                      style={{ width: `${insights.benchmarks.industryAverage}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Top Performers</span>
                    <span className="text-lg font-bold text-green-600">{insights.benchmarks.topPerformers}%</span>
                  </div>
                  <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500"
                      style={{ width: `${insights.benchmarks.topPerformers}%` }}
                    />
                  </div>
                </div>
              </div>

              {insights.benchmarks.yourSuccessRate > insights.benchmarks.industryAverage && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                  <CheckCircle2 className="text-green-600 shrink-0 mt-0.5" size={20} />
                  <div>
                    <p className="font-medium text-green-900">Above Industry Average!</p>
                    <p className="text-sm text-green-700 mt-1">
                      You're performing {(insights.benchmarks.yourSuccessRate - insights.benchmarks.industryAverage).toFixed(1)}% better than the average candidate.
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
                {insights.strengths.map((strength, index) => (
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
                {insights.improvements.map((improvement, index) => (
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
                {insights.optimalStrategies.map((strategy, index) => (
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