"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Clock,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Calendar,
  Building2,
  Briefcase,
} from "lucide-react";
import {
  getResponseTimeStats,
  getResponseTimeTrends,
  getApplicationsExceedingAverage,
  ResponseTimeStats,
  TrendData,
  ApplicationExceedingAverage,
} from "@/lib/responseTime.api";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

export default function ResponseTimeTracking() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<ResponseTimeStats | null>(null);
  const [trends, setTrends] = useState<TrendData[]>([]);
  const [exceeding, setExceeding] = useState<ApplicationExceedingAverage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState("30d");

  useEffect(() => {
    loadData();
  }, [timeframe]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, trendsData, exceedingData] = await Promise.all([
        getResponseTimeStats(),
        getResponseTimeTrends(timeframe),
        getApplicationsExceedingAverage(),
      ]);
      setStats(statsData);
      setTrends(trendsData);
      setExceeding(exceedingData);
    } catch (err: any) {
      console.error("Failed to load response time data:", err);
      setError(err.message || "Failed to load data");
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
            <p className="text-gray-600">Loading response time tracking...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !stats) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <AlertCircle className="mx-auto mb-4 text-red-500" size={48} />
          <p className="text-red-600">{error || "Failed to load data"}</p>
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

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Personal Response Time Tracking
        </h2>
        <p className="text-gray-600 mt-1">
          Track how long employers take to respond to your applications
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Average Response Time
                </p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {stats.average !== null
                    ? `${stats.average.toFixed(1)} days`
                    : "N/A"}
                </p>
                {stats.average !== null && (
                  <p className="text-xs text-gray-500 mt-1">
                    Based on {stats.totalResponses} responses
                  </p>
                )}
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
                <p className="text-sm font-medium text-gray-600">
                  Fastest Response
                </p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {stats.fastest !== null
                    ? `${stats.fastest} days`
                    : "N/A"}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <TrendingUp className="text-green-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Slowest Response
                </p>
                <p className="text-3xl font-bold text-orange-600 mt-2">
                  {stats.slowest !== null ? `${stats.slowest} days` : "N/A"}
                </p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <TrendingDown className="text-orange-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Applications Exceeding Average */}
      {exceeding.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="text-orange-500" size={20} />
              Applications Exceeding Average Response Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {exceeding.map((app) => (
                <div
                  key={app.id}
                  className="border rounded-lg p-4 bg-orange-50 border-orange-200"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">
                        {app.title} at {app.company}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        {app.daysSinceSubmission} days since submission
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Your average:</p>
                      <p className="font-bold text-orange-600">
                        {app.averageResponseTime.toFixed(1)} days
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Response Time Trends */}
      {trends.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Response Time Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" />
                <YAxis label={{ value: "Days", angle: -90, position: "insideLeft" }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="average"
                  stroke="#3b82f6"
                  name="Average Response Time (days)"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* By Company Size */}
      {stats.byCompanySize.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 size={20} />
              Response Time by Company Size
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stats.byCompanySize}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="size" />
                <YAxis label={{ value: "Days", angle: -90, position: "insideLeft" }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="average" fill="#3b82f6" name="Average (days)" />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4 space-y-2">
              {stats.byCompanySize.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{item.size}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-600">
                      {item.count} responses
                    </span>
                    <span className="font-semibold text-blue-600">
                      {item.average.toFixed(1)} days
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* By Industry */}
      {stats.byIndustry.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase size={20} />
              Response Time by Industry
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stats.byIndustry}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="industry"
                  angle={-45}
                  textAnchor="end"
                  height={100}
                />
                <YAxis label={{ value: "Days", angle: -90, position: "insideLeft" }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="average" fill="#10b981" name="Average (days)" />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4 space-y-2">
              {stats.byIndustry.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{item.industry}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-600">
                      {item.count} responses
                    </span>
                    <span className="font-semibold text-green-600">
                      {item.average.toFixed(1)} days
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Personal Average Suggestion */}
      {stats.average !== null && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <Calendar className="text-blue-600 shrink-0 mt-0.5" size={20} />
              <div>
                <p className="font-medium text-blue-900">
                  Follow-Up Timing Suggestion
                </p>
                <p className="text-sm text-blue-700 mt-1">
                  Your average response time is {stats.average.toFixed(1)} days.
                  Consider following up on applications that have exceeded this
                  time without a response.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

