"use client";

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
  Cell
} from 'recharts';
import {
  Clock,
  TrendingUp,
  Target,
  Calendar,
  Briefcase,
  Loader2,
  Plus,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Minus,
  Lightbulb
} from 'lucide-react';
import { getTimeManagementAnalytics, saveJobSearchActivity, type TimeManagementAnalytics, type JobSearchActivityInput } from '@/lib/jobs.api';
import { getJobOpportunitiesByUserId } from '@/lib/jobs.api';
import { useAuth } from '@/contexts/AuthContext';

const COLORS = {
  primary: '#3bafba',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  purple: '#8b5cf6',
  blue: '#3b82f6'
};

const PIE_COLORS = ['#3bafba', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#8b5cf6', '#ec4899', '#06b6d4'];

const ACTIVITY_TYPES = [
  { value: 'application', label: 'Application' },
  { value: 'interview_prep', label: 'Interview Prep' },
  { value: 'research', label: 'Research' },
  { value: 'resume_writing', label: 'Resume Writing' },
  { value: 'cover_letter', label: 'Cover Letter' },
  { value: 'networking', label: 'Networking' },
  { value: 'skills_learning', label: 'Skills Learning' },
  { value: 'company_research', label: 'Company Research' },
  { value: 'interview_practice', label: 'Interview Practice' },
  { value: 'follow_up', label: 'Follow Up' },
  { value: 'other', label: 'Other' }
];

const OUTCOMES = [
  { value: 'positive', label: 'Positive', color: 'text-green-600' },
  { value: 'neutral', label: 'Neutral', color: 'text-gray-600' },
  { value: 'negative', label: 'Negative', color: 'text-red-600' },
  { value: 'pending', label: 'Pending', color: 'text-yellow-600' }
];

export default function TimeManagementAnalyticsComponent() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TimeManagementAnalytics | null>(null);
  const [timeframe, setTimeframe] = useState(30);
  const [showAddForm, setShowAddForm] = useState(false);
  const [jobs, setJobs] = useState<Array<{ id: string; title: string; company: string }>>([]);
  
  // Form state
  const [formData, setFormData] = useState<JobSearchActivityInput>({
    activityType: 'application',
    activityDate: new Date().toISOString().split('T')[0],
    timeSpentMinutes: 30,
    jobId: '',
    description: '',
    outcome: undefined
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
    loadJobs();
  }, [timeframe]);

  const loadData = async () => {
    setLoading(true);
    try {
      const analyticsData = await getTimeManagementAnalytics(timeframe);
      setData(analyticsData);
    } catch (error) {
      console.error('[Time Management Analytics] Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadJobs = async () => {
    if (!user?.uid) return;
    try {
      const jobsData: any = await getJobOpportunitiesByUserId(user.uid);
      setJobs(jobsData.map((job: any) => ({
        id: job.id,
        title: job.title,
        company: job.company
      })));
    } catch (error) {
      console.error('[Time Management Analytics] Failed to load jobs:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveJobSearchActivity({
        ...formData,
        jobId: formData.jobId || undefined,
        description: formData.description || undefined,
        outcome: formData.outcome || undefined
      });
      setShowAddForm(false);
      setFormData({
        activityType: 'application',
        activityDate: new Date().toISOString().split('T')[0],
        timeSpentMinutes: 30,
        jobId: '',
        description: '',
        outcome: undefined
      });
      loadData();
    } catch (error) {
      console.error('[Time Management Analytics] Failed to save activity:', error);
      alert('Failed to save activity. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const formatActivityType = (type: string) => {
    return ACTIVITY_TYPES.find(t => t.value === type)?.label || type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3bafba] mx-auto mb-4"></div>
            <p className="text-gray-600">Loading time management analytics...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <Clock className="mx-auto mb-4 text-gray-400" size={48} />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Time Tracking Data</h3>
          <p className="text-gray-600 mb-4">
            Start tracking your time to see analytics and optimize your schedule.
          </p>
          <Button onClick={() => setShowAddForm(true)}>
            <Plus size={16} className="mr-2" />
            Log Your First Activity
          </Button>
        </CardContent>
      </Card>
    );
  }

  const chartData = data.byActivityType.map(item => ({
    name: formatActivityType(item.type),
    hours: item.totalHours,
    count: item.count,
    percentage: item.percentage
  }));

  const dailyData = data.byDate.map(day => ({
    date: new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    hours: day.totalHours,
    activities: day.activityCount
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Clock size={28} className="text-[#3bafba]" />
            Time Management Analytics
          </h2>
          <p className="text-gray-600 mt-1">
            Track your time spent on job search activities and optimize your schedule
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(Number(e.target.value))}
            className="h-10 px-4 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={60}>Last 60 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <Button onClick={() => setShowAddForm(true)}>
            <Plus size={16} className="mr-2" />
            Log Activity
          </Button>
        </div>
      </div>

      {/* Add Activity Form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle>Log Job Search Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Activity Type *
                  </label>
                  <select
                    value={formData.activityType}
                    onChange={(e) => setFormData({ ...formData, activityType: e.target.value })}
                    className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    {ACTIVITY_TYPES.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={formData.activityDate}
                    onChange={(e) => setFormData({ ...formData, activityDate: e.target.value })}
                    className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Time Spent (minutes) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.timeSpentMinutes}
                    onChange={(e) => setFormData({ ...formData, timeSpentMinutes: parseInt(e.target.value) || 0 })}
                    className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Related Job (optional)
                  </label>
                  <select
                    value={formData.jobId}
                    onChange={(e) => setFormData({ ...formData, jobId: e.target.value })}
                    className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">None</option>
                    {jobs.map(job => (
                      <option key={job.id} value={job.id}>
                        {job.title} - {job.company}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Outcome (optional)
                  </label>
                  <select
                    value={formData.outcome || ''}
                    onChange={(e) => setFormData({ ...formData, outcome: e.target.value as any || undefined })}
                    className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">None</option>
                    {OUTCOMES.map(outcome => (
                      <option key={outcome.value} value={outcome.value}>{outcome.label}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description (optional)
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="What did you work on?"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                  Save Activity
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Time</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{data.summary.totalTimeHours.toFixed(1)}h</p>
                <p className="text-xs text-gray-500 mt-1">{formatTime(data.summary.totalTimeMinutes)}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Clock className="text-blue-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Activities</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{data.summary.totalActivities}</p>
                <p className="text-xs text-gray-500 mt-1">Logged</p>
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
                <p className="text-sm font-medium text-gray-600">Daily Average</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{data.summary.avgDailyHours.toFixed(1)}h</p>
                <p className="text-xs text-gray-500 mt-1">Per day</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <Calendar className="text-purple-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Positive Outcomes</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{data.summary.positiveOutcomes}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {data.summary.avgTimePerPositiveOutcome > 0 
                    ? `${formatTime(data.summary.avgTimePerPositiveOutcome)} avg`
                    : 'No data'}
                </p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <TrendingUp className="text-orange-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Tabs defaultValue="breakdown" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="breakdown">Time Breakdown</TabsTrigger>
          <TabsTrigger value="trends">Daily Trends</TabsTrigger>
          <TabsTrigger value="jobs">By Job</TabsTrigger>
        </TabsList>

        <TabsContent value="breakdown" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Time by Activity Type</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={120} />
                    <Tooltip formatter={(value: number) => `${value.toFixed(1)}h`} />
                    <Bar dataKey="hours" fill={COLORS.primary} name="Hours" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Activity Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={data.byActivityType.slice(0, 8)}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percentage }) => `${name}: ${percentage}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="percentage"
                    >
                      {data.byActivityType.slice(0, 8).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => `${value}%`} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Activity Type Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data.byActivityType.map((item, idx) => (
                  <div key={idx} className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-gray-900">{formatActivityType(item.type)}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-600">{item.count} activities</span>
                        <span className="text-lg font-bold text-gray-900">{item.totalHours.toFixed(1)}h</span>
                        <Badge variant="outline">{item.percentage}%</Badge>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                    {Object.keys(item.outcomes).length > 0 && (
                      <div className="mt-2 flex gap-2">
                        {Object.entries(item.outcomes).map(([outcome, count]) => (
                          <Badge key={outcome} variant="outline" className="text-xs">
                            {outcome}: {count}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Daily Time Spent</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => `${value.toFixed(1)}h`} />
                  <Legend />
                  <Line type="monotone" dataKey="hours" stroke={COLORS.primary} name="Hours" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="jobs" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Time Spent by Job</CardTitle>
            </CardHeader>
            <CardContent>
              {data.topJobsByTime.length > 0 ? (
                <div className="space-y-3">
                  {data.topJobsByTime.map((job, idx) => (
                    <div key={idx} className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900">{job.jobTitle}</p>
                          <p className="text-sm text-gray-600">{job.company}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-gray-900">{job.totalHours.toFixed(1)}h</p>
                          <p className="text-xs text-gray-500">{job.activityCount} activities</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-8">No job-specific time tracking yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Schedule Optimization */}
      {data.scheduleOptimization && (data.scheduleOptimization.bestDay || data.scheduleOptimization.bestHour) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="text-blue-600" size={20} />
              Schedule Optimization
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.scheduleOptimization.bestDay && (
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Most Productive Day</p>
                <p className="text-xl font-bold text-blue-600">
                  {data.scheduleOptimization.bestDay.dayName}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {formatTime(data.scheduleOptimization.bestDay.totalMinutes)} total • 
                  {formatTime(data.scheduleOptimization.bestDay.avgMinutes)} avg per session • 
                  {data.scheduleOptimization.bestDay.count} sessions
                </p>
              </div>
            )}
            {data.scheduleOptimization.bestHour && (
              <div className="p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Peak Productivity Hour</p>
                <p className="text-xl font-bold text-green-600">
                  {data.scheduleOptimization.bestHour.hour}:00
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  {formatTime(data.scheduleOptimization.bestHour.totalMinutes)} total • 
                  {formatTime(data.scheduleOptimization.bestHour.avgMinutes)} avg per session • 
                  {data.scheduleOptimization.bestHour.count} sessions
                </p>
              </div>
            )}
            {data.recommendations && data.recommendations.length > 0 && (
              <div className="p-4 bg-yellow-50 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <Lightbulb className="text-yellow-600" size={18} />
                  Schedule Recommendations
                </h4>
                <ul className="space-y-1">
                  {data.recommendations.map((rec, idx) => (
                    <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                      <span className="text-yellow-600 mt-1">•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {data.productivityCoaching && data.productivityCoaching.length > 0 && (
              <div className="p-4 bg-purple-50 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <TrendingUp className="text-purple-600" size={18} />
                  Productivity Coaching
                </h4>
                <ul className="space-y-1">
                  {data.productivityCoaching.map((tip, idx) => (
                    <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                      <span className="text-purple-600 mt-1">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {data.activityOutcomeCorrelation && data.activityOutcomeCorrelation.length > 0 && (
              <div className="p-4 bg-indigo-50 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3">Activity Effectiveness</h4>
                <div className="space-y-2">
                  {data.activityOutcomeCorrelation
                    .filter(a => a.totalOutcomes > 0)
                    .sort((a, b) => b.successRate - a.successRate)
                    .slice(0, 5)
                    .map((activity, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 bg-white rounded">
                        <span className="text-sm font-medium text-gray-900">
                          {formatActivityType(activity.activityType)}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-gray-500">
                            {activity.positiveOutcomes}/{activity.totalOutcomes} positive
                          </span>
                          <Badge 
                            variant={activity.successRate >= 50 ? "default" : "outline"}
                            className={activity.successRate >= 50 ? "bg-green-100 text-green-800" : ""}
                          >
                            {activity.successRate.toFixed(0)}% success
                          </Badge>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activities</CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentActivities.length > 0 ? (
            <div className="space-y-2">
              {data.recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Clock className="text-blue-600" size={16} />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{formatActivityType(activity.activityType)}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(activity.activityDate).toLocaleDateString()} • {formatTime(activity.timeSpentMinutes)}
                        {activity.job && ` • ${activity.job.title}`}
                      </p>
                    </div>
                  </div>
                  {activity.outcome && (
                    <Badge variant="outline" className={
                      activity.outcome === 'positive' ? 'bg-green-50 text-green-700' :
                      activity.outcome === 'negative' ? 'bg-red-50 text-red-700' :
                      activity.outcome === 'pending' ? 'bg-yellow-50 text-yellow-700' :
                      'bg-gray-50 text-gray-700'
                    }>
                      {activity.outcome}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">No recent activities</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

