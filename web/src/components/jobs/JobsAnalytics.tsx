import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Briefcase, 
  TrendingUp, 
  Clock, 
  Calendar,
  Target,
  Award,
  BarChart3,
  PieChart
} from 'lucide-react';
import { ApplicationHistoryEntry, Job } from '@/types/jobs.types';
import { useAuth } from '@/contexts/AuthContext';
import { getJobOpportunitiesByUserId, getApplicationHistoryByJobId, getIndustryBenchmarks, IndustryBenchmark } from '@/lib/jobs.api';
import { Badge } from '@/components/ui/badge';

interface JobWithStats extends Job {
  currentStatus: string;
  appliedOnTime: boolean | null;
}

export default function JobStatisticsDashboard() {
  const [jobs, setJobs] = useState<JobWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('all');
  const [dateRange, setDateRange] = useState<{ start: string; end: string } | null>(null);
  const [benchmarks, setBenchmarks] = useState<IndustryBenchmark[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    const loadData = async () => {
      if (!user?.uid) {
        console.log("[JobsAnalytics] No user UID, skipping load");
        return;
      }
      console.log("[JobsAnalytics] Loading jobs for user:", user.uid);
      setLoading(true);
      try {
        const jobsData = await getJobOpportunitiesByUserId(user.uid) as Job[];
        console.log("[JobsAnalytics] Jobs data received, type:", typeof jobsData, "isArray:", Array.isArray(jobsData));

        // Ensure jobsData is an array before proceeding
        if (!Array.isArray(jobsData)) {
          console.error("[JobsAnalytics] Expected array but got:", typeof jobsData, jobsData);
          setJobs([]);
          setLoading(false);
          return;
        }

        const jobsWithHistory = await Promise.all(
          jobsData.map(async (job) => {
            const history = await getApplicationHistoryByJobId(job.id) as ApplicationHistoryEntry[];
            
            // Determine current status - prioritize database currentStatus over history
            // The database currentStatus is the source of truth, history is just for tracking changes
            const currentStatus = (job as any).currentStatus 
              || (history.length > 0 ? history[history.length - 1].status : 'saved');
            
            // Calculate if applied on time
            let appliedOnTime: boolean | null = null;
            if (job.deadline) {
              const appliedEntry = history.find(h => h.status === 'applied');
              if (appliedEntry) {
                appliedOnTime = new Date(appliedEntry.timestamp) <= new Date(job.deadline);
              }
            }
            
            return { 
              ...job, 
              applicationHistory: history,
              currentStatus,
              appliedOnTime
            } as JobWithStats;
          })
        );
        setJobs(jobsWithHistory);
        
        // Load industry benchmarks
        try {
          const userIndustry = (user as any)?.industry || 'Technology';
          const benchmarksData = await getIndustryBenchmarks(userIndustry);
          setBenchmarks(benchmarksData);
        } catch (err) {
          console.error("Failed to load benchmarks:", err);
        }
      } catch (error) {
        console.error("[JobsAnalytics] Failed to load jobs:", error);
        console.error("[JobsAnalytics] Error type:", typeof error);
        console.error("[JobsAnalytics] Error details:", JSON.stringify(error, null, 2));
        setJobs([]);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user]);

  const filteredJobs = useMemo(() => {
    if (dateRange) {
      const startDate = new Date(dateRange.start);
      const endDate = new Date(dateRange.end);
      endDate.setHours(23, 59, 59, 999); // Include entire end date
      return jobs.filter(job => {
        const jobDate = new Date(job.createdAt);
        return jobDate >= startDate && jobDate <= endDate;
      });
    }
    
    if (timeframe === 'all') return jobs;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(timeframe));
    
    return jobs.filter(job => new Date(job.createdAt) >= cutoffDate);
  }, [jobs, timeframe, dateRange]);

  // Calculate statistics
  const stats = useMemo(() => {
    const statusCounts: Record<string, number> = {};
    let totalApplied = 0;
    let totalResponses = 0;
    let totalDeadlines = 0;
    let metDeadlines = 0;
    let timeToOfferSum = 0;
    let offersReceived = 0;
    
    const stageTimes: Record<string, number[]> = {
      saved: [],
      applied: [],
      phone_screen: [],
      interview_scheduled: [],
      interviewed: [],
      offer_received: []
    };
    
    const monthlyApplications: Record<string, number> = {};

    filteredJobs.forEach(job => {
      const currentStatus = job.currentStatus;
      statusCounts[currentStatus] = (statusCounts[currentStatus] || 0) + 1;
      
      // Check if job was applied to - count any job that has reached 'applied' status or beyond
      // This handles cases where stages are skipped (e.g., going straight to 'offer')
      // Note: Using actual enum values from Prisma schema: interested, applied, phone_screen, interview, offer, rejected
      const hasApplied = ['applied', 'phone_screen', 'interview', 'offer', 'rejected'].includes(currentStatus);
      
      if (hasApplied) {
        totalApplied++;
        
        // Find the first stage that indicates an application was submitted
        // This could be 'applied' or any later stage if stages were skipped
        const appliedStage = job.applicationHistory.find(h => h.status === 'applied') 
          || job.applicationHistory.find(h => ['phone_screen', 'interview', 'offer'].includes(h.status))
          || job.applicationHistory[0]; // Fallback to first history entry
        
        // Check for responses - any stage past 'applied' indicates a response
        // Use currentStatus as source of truth if history is missing
        const responseStatuses = ['phone_screen', 'interview', 'offer', 'rejected'];
        const hasResponse = responseStatuses.includes(currentStatus) // Check currentStatus first (source of truth)
          || job.applicationHistory.some(h => responseStatuses.includes(h.status)); // Then check history
        
        if (hasResponse) totalResponses++;
        
        // Track monthly applications using the first relevant stage timestamp
        // If no history, use job creation date
        if (appliedStage && appliedStage.timestamp) {
          const month = new Date(appliedStage.timestamp).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
          monthlyApplications[month] = (monthlyApplications[month] || 0) + 1;
        } else if (job.createdAt) {
          // Fallback to job creation date if no history
          const month = new Date(job.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
          monthlyApplications[month] = (monthlyApplications[month] || 0) + 1;
        }
      }
      
      // Deadline tracking
      if (job.deadline) {
        totalDeadlines++;
        if (job.appliedOnTime) metDeadlines++;
      }
      
      // Time in each stage
      job.applicationHistory.forEach((entry, index) => {
        if (stageTimes[entry.status] !== undefined) {
          // Calculate days in this stage
          let daysInStage = 0;
          if (index < job.applicationHistory.length - 1) {
            const currentDate = new Date(entry.timestamp);
            const nextDate = new Date(job.applicationHistory[index + 1].timestamp);
            daysInStage = Math.floor((nextDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
          } else {
            // For the last stage, calculate from entry to now
            const currentDate = new Date(entry.timestamp);
            const now = new Date();
            daysInStage = Math.floor((now.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
          }
          stageTimes[entry.status].push(daysInStage);
        }
      });
      
      // Time to offer - calculate for jobs with offers
      if (currentStatus === 'offer') {
        // Find the starting point (first application-related entry or job creation)
        const firstEntry = job.applicationHistory.find(h => 
          ['applied', 'phone_screen', 'interview', 'offer'].includes(h.status)
        ) || job.applicationHistory[0];
        
        const startDate = firstEntry 
          ? new Date(firstEntry.timestamp)
          : new Date(job.createdAt);
        
        // Find offer date - check history first, then use current date if status is offer
        const offerEntry = job.applicationHistory.find(h => h.status === 'offer');
        const offerDate = offerEntry 
          ? new Date(offerEntry.timestamp)
          : (currentStatus === 'offer' 
              ? new Date() // If status is offer but no history entry, assume today
              : null);
        
        if (offerDate) {
          const days = Math.floor((offerDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
          timeToOfferSum += Math.max(0, days); // Ensure non-negative
          offersReceived++;
        }
      }
    });

    // Calculate averages
    const avgStageTimes: Record<string, number> = {};
    Object.keys(stageTimes).forEach(stage => {
      const times = stageTimes[stage];
      avgStageTimes[stage] = times.length > 0 
        ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) 
        : 0;
    });

    // Calculate time-to-response (time from applied to first response: phone_screen, interview, offer, or rejected)
    const timeToResponseArray: number[] = [];
    filteredJobs.forEach(job => {
      const appliedEntry = job.applicationHistory.find(h => h.status === 'applied');
      if (appliedEntry) {
        // Find first response after applied
        const responseEntry = job.applicationHistory.find(h => 
          ['phone_screen', 'interview', 'offer', 'rejected'].includes(h.status) &&
          new Date(h.timestamp) > new Date(appliedEntry.timestamp)
        );
        
        if (responseEntry) {
          const days = Math.floor(
            (new Date(responseEntry.timestamp).getTime() - new Date(appliedEntry.timestamp).getTime()) 
            / (1000 * 60 * 60 * 24)
          );
          timeToResponseArray.push(Math.max(0, days)); // Ensure non-negative (0 days is valid for same-day responses)
        }
      }
    });
    
    const averageResponseTime = timeToResponseArray.length > 0
      ? Math.round(timeToResponseArray.reduce((a, b) => a + b, 0) / timeToResponseArray.length)
      : 0;

    const responseRate = totalApplied > 0 ? Math.round((totalResponses / totalApplied) * 100) : 0;
    const deadlineAdherence = totalDeadlines > 0 ? Math.round((metDeadlines / totalDeadlines) * 100) : 0;
    const avgTimeToOffer = offersReceived > 0 ? Math.round(timeToOfferSum / offersReceived) : 0;

    return {
      statusCounts,
      totalJobs: filteredJobs.length,
      totalApplied,
      responseRate,
      deadlineAdherence,
      avgTimeToOffer,
      offersReceived,
      avgStageTimes,
      monthlyApplications,
      averageResponseTime,
      timeToResponseCount: timeToResponseArray.length // Count of jobs with response times
    };
  }, [filteredJobs]);

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      saved: 'bg-gray-100 text-gray-800',
      applied: 'bg-blue-100 text-blue-800',
      phone_screen: 'bg-purple-100 text-purple-800',
      interview: 'bg-orange-100 text-orange-800',
      offer_received: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const formatStatusLabel = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <Card>
          <CardContent className="p-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading statistics...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Job Search Statistics</h1>
          <p className="text-gray-600 mt-1">Track your progress and identify patterns</p>
        </div>
        <div>
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="h-10 px-4 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Time</option>
            <option value="30">Last 30 Days</option>
            <option value="60">Last 60 Days</option>
            <option value="90">Last 90 Days</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Jobs Tracked</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalJobs}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Briefcase className="text-blue-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Applications Sent</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalApplied}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Target className="text-green-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Response Rate</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.responseRate}%</p>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.totalApplied > 0 ? `${Object.values(stats.statusCounts).reduce((a, b) => a + b, 0) - (stats.statusCounts.saved || 0) - (stats.statusCounts.applied || 0)} responses` : 'No applications yet'}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <TrendingUp className="text-purple-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Avg. Time to Offer</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {stats.offersReceived > 0 
                    ? (stats.avgTimeToOffer === 0 ? '< 1d' : `${stats.avgTimeToOffer}d`)
                    : 'N/A'}
                </p>
                {stats.offersReceived > 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    {stats.offersReceived} {stats.offersReceived === 1 ? 'offer' : 'offers'}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <Clock className="text-orange-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Jobs by Status, Application Deadline Adherence, Monthly Application Volume - Horizontal Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Jobs by Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart size={20} />
              Jobs by Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(stats.statusCounts)
                .sort(([, a], [, b]) => b - a)
                .map(([status, count]) => (
                  <div key={status} className="text-center p-3 bg-gray-50 rounded-lg">
                    <div className={`inline-block px-2 py-1 rounded-full text-xs font-medium mb-1 ${getStatusColor(status)}`}>
                      {formatStatusLabel(status)}
                    </div>
                    <p className="text-xl font-bold text-gray-900">{count}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {Math.round((count / stats.totalJobs) * 100)}% of total
                    </p>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        {/* Application Deadline Adherence */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar size={20} />
              Application Deadline Adherence
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-4">
              <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white mb-3">
                <div className="text-center">
                  <p className="text-3xl font-bold">{stats.deadlineAdherence}%</p>
                  <p className="text-xs opacity-90">On Time</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 mt-3">
                Applied before deadline in {stats.deadlineAdherence}% of cases with deadlines
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Application Volume */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 size={20} />
              Monthly Application Volume
            </CardTitle>
          </CardHeader>
          <CardContent>
            {Object.keys(stats.monthlyApplications).length > 0 ? (
              <div className="space-y-2">
                {Object.entries(stats.monthlyApplications)
                  .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
                  .slice(-6) // Show last 6 months to fit better
                  .map(([month, count]) => {
                    const maxCount = Math.max(...Object.values(stats.monthlyApplications));
                    return (
                      <div key={month}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-gray-700">{month}</span>
                          <span className="text-xs font-bold text-gray-900">{count}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-green-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${(count / maxCount) * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-6 text-sm">No applications tracked yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Average Time in Each Stage */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock size={20} />
            Average Time in Each Stage
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(stats.avgStageTimes)
              .filter(([, days]) => days >= 0) // Include 0 days (same-day transitions)
              .map(([stage, days]) => {
                const maxDays = Math.max(...Object.values(stats.avgStageTimes).filter(d => d > 0), 1);
                return (
                  <div key={stage}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">
                        {formatStatusLabel(stage)}
                      </span>
                      <span className="text-sm font-bold text-gray-900">
                        {days === 0 ? '< 1 day' : `${days} ${days === 1 ? 'day' : 'days'}`}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${Math.min((Math.max(days, 0.1) / maxDays) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </CardContent>
      </Card>

      {/* Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award size={20} />
            Key Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.responseRate >= 20 && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm font-medium text-green-800">
                  🎉 Great response rate! Your {stats.responseRate}% response rate is above average.
                </p>
              </div>
            )}
            
            {stats.responseRate < 10 && stats.totalApplied >= 10 && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm font-medium text-yellow-800">
                  💡 Consider refining your application strategy. Your response rate could be improved.
                </p>
              </div>
            )}
            
            {stats.deadlineAdherence >= 90 && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm font-medium text-blue-800">
                  ⏰ Excellent time management! You're meeting {stats.deadlineAdherence}% of deadlines.
                </p>
              </div>
            )}
            
            {stats.avgTimeToOffer > 0 && stats.avgTimeToOffer <= 30 && (
              <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                <p className="text-sm font-medium text-purple-800">
                  🚀 Fast hiring process! Average time to offer is just {stats.avgTimeToOffer} days.
                </p>
              </div>
            )}
            
            {Object.keys(stats.monthlyApplications).length === 0 && (
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                <p className="text-sm font-medium text-gray-800">
                  📝 Start tracking your applications to see detailed statistics and insights.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Industry Benchmark Comparison */}
      {benchmarks.length > 0 && (() => {
        // Group benchmarks by metric type
        const groupedBenchmarks = benchmarks.reduce((acc, benchmark) => {
          const metricType = benchmark.metricType;
          if (!acc[metricType]) {
            acc[metricType] = [];
          }
          acc[metricType].push(benchmark);
          return acc;
        }, {} as Record<string, IndustryBenchmark[]>);

        const metricTypes = Object.keys(groupedBenchmarks);
        const metricLabels: Record<string, string> = {
          'response_rate': 'Response Rate',
          'interview_rate': 'Interview Rate',
          'offer_rate': 'Offer Rate',
          'time_to_response': 'Time to Response'
        };

        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="text-blue-600" size={20} />
                Industry Benchmark Comparison
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue={metricTypes[0]} className="w-full">
                <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${Math.min(metricTypes.length, 4)}, 1fr)` }}>
                  {metricTypes.map((metricType) => (
                    <TabsTrigger key={metricType} value={metricType}>
                      {metricLabels[metricType] || metricType.replace('_', ' ')}
                    </TabsTrigger>
                  ))}
                </TabsList>
                
                {metricTypes.map((metricType) => (
                  <TabsContent key={metricType} value={metricType} className="mt-4">
                    <div className="space-y-4">
                      {groupedBenchmarks[metricType].map((benchmark, index) => {
                        const userValue = benchmark.metricType === 'response_rate' ? stats.responseRate :
                                         benchmark.metricType === 'interview_rate' ? 
                                           (stats.totalApplied > 0 ? Math.round((stats.statusCounts.interview_scheduled || 0) / stats.totalApplied * 100) : 0) :
                                         benchmark.metricType === 'offer_rate' ?
                                           (stats.totalApplied > 0 ? Math.round((stats.statusCounts.offer_received || 0) / stats.totalApplied * 100) : 0) :
                                         benchmark.metricType === 'time_to_response' ?
                                           (stats.timeToResponseCount > 0 ? stats.averageResponseTime : 0) :
                                         0;
                        const benchmarkValue = Number(benchmark.benchmarkValue);
                        const difference = benchmark.metricType === 'time_to_response' 
                          ? benchmarkValue - userValue // For time, lower is better
                          : userValue - benchmarkValue; // For rates, higher is better
                        const isAboveBenchmark = benchmark.metricType === 'time_to_response' 
                          ? difference > 0 // For time, being below benchmark is good
                          : difference > 0; // For rates, being above benchmark is good

                        return (
                          <div key={index} className="p-4 border rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <div>
                                <p className="font-semibold text-gray-900">
                                  {benchmark.industry} {benchmark.roleLevel ? `(${benchmark.roleLevel})` : ''}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-lg font-bold text-gray-900">
                                  {benchmark.metricType === 'time_to_response' 
                                    ? (stats.timeToResponseCount > 0 ? `${userValue} days` : 'N/A')
                                    : `${userValue}%`}
                                </p>
                                <p className="text-sm text-gray-600">
                                  Benchmark: {benchmark.metricType === 'time_to_response' ? `${benchmarkValue} days` : `${benchmarkValue}%`}
                                  {benchmark.metricType === 'time_to_response' && stats.timeToResponseCount > 0 && (
                                    <span className="block text-xs text-gray-500 mt-1">
                                      Based on {stats.timeToResponseCount} {stats.timeToResponseCount === 1 ? 'response' : 'responses'}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-gray-200 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full ${isAboveBenchmark ? 'bg-green-500' : 'bg-red-500'}`}
                                  style={{ width: `${Math.min(benchmark.metricType === 'time_to_response' ? (100 - (userValue / benchmarkValue * 100)) : (userValue / 100 * 100), 100)}%` }}
                                />
                              </div>
                              <Badge variant={isAboveBenchmark ? "default" : "destructive"}>
                                {isAboveBenchmark ? '+' : ''}{difference.toFixed(1)}{benchmark.metricType === 'time_to_response' ? ' days' : '%'}
                              </Badge>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </CardContent>
          </Card>
        );
      })()}
    </div>
  );
}