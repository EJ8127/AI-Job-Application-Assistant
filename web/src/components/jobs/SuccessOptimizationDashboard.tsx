"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  TrendingUp,
  Target,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Clock,
  Briefcase,
  Lightbulb,
} from "lucide-react";
import {
  getSuccessOptimizationDashboard,
  SuccessOptimizationDashboard as DashboardData,
} from "@/lib/successOptimization.api";
import MaterialVersionComparison from "./MaterialVersionComparison";
import OptimizationRecommendations from "./OptimizationRecommendations";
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

export default function SuccessOptimizationDashboard() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState("30d");

  useEffect(() => {
    loadData();
  }, [timeframe]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const dashboardData = await getSuccessOptimizationDashboard(timeframe);
      setData(dashboardData);
    } catch (err: any) {
      console.error("Failed to load success optimization data:", err);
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
            <p className="text-gray-600">
              Loading success optimization dashboard...
            </p>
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

  const { metrics, materialPerformance, approachAnalysis, timingAnalysis, roleAnalysis, recommendations, trends } = data;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Application Success Optimization Dashboard
        </h2>
        <p className="text-gray-600 mt-1">
          Track which resume version performs best and optimize your job search
          strategy
        </p>
      </div>

      {/* Key Success Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Response Rate
                </p>
                <p className="text-3xl font-bold text-blue-600 mt-2">
                  {metrics.responseRate.toFixed(1)}%
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {metrics.totalResponses} responses from {metrics.totalApplications} applications
                </p>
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
                <p className="text-sm font-medium text-gray-600">
                  Interview Conversion
                </p>
                <p className="text-3xl font-bold text-purple-600 mt-2">
                  {metrics.interviewConversion.toFixed(1)}%
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {metrics.totalInterviews} interviews
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <CheckCircle2 className="text-purple-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Offer Rate</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {metrics.offerRate.toFixed(1)}%
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {metrics.totalOffers} offers
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <TrendingUp className="text-green-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Material Version Comparison */}
      {materialPerformance.length > 0 && (
        <MaterialVersionComparison data={materialPerformance} />
      )}

      {/* Application Approach Analysis */}
      {approachAnalysis.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Application Approach Effectiveness</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {approachAnalysis.map((approach, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {approach.method}
                      </p>
                      <p className="text-sm text-gray-600">
                        {approach.applicationsCount} applications
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Offer Rate</p>
                      <p className="text-2xl font-bold text-green-600">
                        {approach.offerRate.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 mt-3">
                    <div>
                      <p className="text-xs text-gray-600">Response Rate</p>
                      <p className="font-semibold text-blue-600">
                        {approach.responseRate.toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Interview Rate</p>
                      <p className="font-semibold text-purple-600">
                        {approach.interviewRate.toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Offer Rate</p>
                      <p className="font-semibold text-green-600">
                        {approach.offerRate.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                  {approach.recommendation && (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded">
                      <p className="text-sm text-blue-800">
                        💡 {approach.recommendation}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Optimal Timing Analysis */}
      {timingAnalysis.optimalDay.applicationsCount > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock size={20} />
              Optimal Application Timing
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  Best Day to Apply
                </h3>
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600">
                    {timingAnalysis.optimalDay.day}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    {timingAnalysis.optimalDay.successRate.toFixed(1)}% success
                    rate
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Based on {timingAnalysis.optimalDay.applicationsCount}{" "}
                    applications
                  </p>
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  Best Hour to Apply
                </h3>
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-600">
                    {timingAnalysis.optimalHour.hour}:00
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    {timingAnalysis.optimalHour.successRate.toFixed(1)}% success
                    rate
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Based on {timingAnalysis.optimalHour.applicationsCount}{" "}
                    applications
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Role Type Performance */}
      {roleAnalysis.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase size={20} />
              Performance by Role Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {roleAnalysis.map((role, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-gray-900">
                      {role.roleCategory}
                    </span>
                    <span className="text-sm font-bold text-green-600">
                      {role.offerRate.toFixed(1)}% offer rate
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 mb-2">
                    {role.applicationsCount} applications
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-gray-600">Response</p>
                      <p className="font-semibold text-blue-600">
                        {role.responseRate.toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Interview</p>
                      <p className="font-semibold text-purple-600">
                        {role.interviewRate.toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Offer</p>
                      <p className="font-semibold text-green-600">
                        {role.offerRate.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <OptimizationRecommendations recommendations={recommendations} />
      )}

      {/* Trends Over Time */}
      {trends.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Success Metrics Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="responseRate"
                  stroke="#3b82f6"
                  name="Response Rate %"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="interviewConversion"
                  stroke="#8b5cf6"
                  name="Interview Conversion %"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="offerRate"
                  stroke="#10b981"
                  name="Offer Rate %"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

