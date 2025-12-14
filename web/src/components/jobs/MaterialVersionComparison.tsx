"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, TrendingUp } from "lucide-react";
import { MaterialPerformance } from "@/lib/successOptimization.api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface Props {
  data: MaterialPerformance[];
}

export default function MaterialVersionComparison({ data }: Props) {
  // Separate resume and cover letter versions
  const resumeVersions = data.filter((item) => item.type === "resume");
  const coverLetterVersions = data.filter(
    (item) => item.type === "cover_letter"
  );

  // Find best performing version
  const bestResume = resumeVersions.sort(
    (a, b) => b.responseRate - a.responseRate
  )[0];
  const bestCoverLetter = coverLetterVersions.sort(
    (a, b) => b.responseRate - a.responseRate
  )[0];

  const chartData = data.map((item) => ({
    version: item.versionLabel,
    type: item.type === "resume" ? "Resume" : "Cover Letter",
    responseRate: item.responseRate,
    interviewRate: item.interviewRate,
    offerRate: item.offerRate,
    applicationsCount: item.applicationsCount,
  }));

  const COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444"];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText size={20} />
          Material Version Performance Comparison
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Best Performing Versions */}
          {(bestResume || bestCoverLetter) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bestResume && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="text-green-600" size={20} />
                    <p className="font-semibold text-green-900">
                      Best Resume Version
                    </p>
                  </div>
                  <p className="text-2xl font-bold text-green-600">
                    {bestResume.versionLabel}
                  </p>
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-gray-700">
                      Response Rate:{" "}
                      <span className="font-semibold">
                        {bestResume.responseRate.toFixed(1)}%
                      </span>
                    </p>
                    <p className="text-sm text-gray-700">
                      Offer Rate:{" "}
                      <span className="font-semibold">
                        {bestResume.offerRate.toFixed(1)}%
                      </span>
                    </p>
                    <p className="text-xs text-gray-600">
                      {bestResume.applicationsCount} applications
                    </p>
                  </div>
                </div>
              )}

              {bestCoverLetter && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="text-blue-600" size={20} />
                    <p className="font-semibold text-blue-900">
                      Best Cover Letter Version
                    </p>
                  </div>
                  <p className="text-2xl font-bold text-blue-600">
                    {bestCoverLetter.versionLabel}
                  </p>
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-gray-700">
                      Response Rate:{" "}
                      <span className="font-semibold">
                        {bestCoverLetter.responseRate.toFixed(1)}%
                      </span>
                    </p>
                    <p className="text-sm text-gray-700">
                      Offer Rate:{" "}
                      <span className="font-semibold">
                        {bestCoverLetter.offerRate.toFixed(1)}%
                      </span>
                    </p>
                    <p className="text-xs text-gray-600">
                      {bestCoverLetter.applicationsCount} applications
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Comparison Chart */}
          {chartData.length > 0 && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-4">
                Performance Comparison
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="version"
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="responseRate" fill="#3b82f6" name="Response Rate %" />
                  <Bar dataKey="interviewRate" fill="#8b5cf6" name="Interview Rate %" />
                  <Bar dataKey="offerRate" fill="#10b981" name="Offer Rate %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Detailed Comparison Table */}
          <div className="space-y-4">
            <h3 className="font-semibold text-gray-900">
              Side-by-Side Comparison
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border p-3 text-left font-semibold text-gray-900">
                      Version
                    </th>
                    <th className="border p-3 text-center font-semibold text-gray-900">
                      Applications
                    </th>
                    <th className="border p-3 text-center font-semibold text-gray-900">
                      Response Rate
                    </th>
                    <th className="border p-3 text-center font-semibold text-gray-900">
                      Interview Rate
                    </th>
                    <th className="border p-3 text-center font-semibold text-gray-900">
                      Offer Rate
                    </th>
                    <th className="border p-3 text-center font-semibold text-gray-900">
                      Avg Response Time
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item, index) => (
                    <tr
                      key={index}
                      className={
                        index % 2 === 0 ? "bg-white" : "bg-gray-50"
                      }
                    >
                      <td className="border p-3">
                        <div>
                          <p className="font-medium text-gray-900">
                            {item.versionLabel}
                          </p>
                          <p className="text-xs text-gray-600 capitalize">
                            {item.type.replace("_", " ")}
                          </p>
                        </div>
                      </td>
                      <td className="border p-3 text-center">
                        {item.applicationsCount}
                      </td>
                      <td className="border p-3 text-center">
                        <span className="font-semibold text-blue-600">
                          {item.responseRate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="border p-3 text-center">
                        <span className="font-semibold text-purple-600">
                          {item.interviewRate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="border p-3 text-center">
                        <span className="font-semibold text-green-600">
                          {item.offerRate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="border p-3 text-center">
                        {item.averageResponseTime !== null
                          ? `${item.averageResponseTime.toFixed(1)} days`
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Note about meaningful comparisons */}
          {data.some((item) => item.applicationsCount < 10) && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> Meaningful comparisons require 10+
                applications per version. Some versions may need more data for
                accurate analysis.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

