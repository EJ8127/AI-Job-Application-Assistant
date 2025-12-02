"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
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
import {
  TrendingUp,
  Target,
  CheckCircle2,
  XCircle,
  AlertCircle,
  BarChart3,
  Lightbulb,
  BookOpen
} from 'lucide-react';
import { getSkillsDemandAnalysis, type SkillsDemandAnalysis } from '@/lib/jobs.api';

const COLORS = {
  primary: '#3bafba',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  purple: '#8b5cf6',
  blue: '#3b82f6'
};

export default function SkillsDemandAnalysisComponent() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<SkillsDemandAnalysis | null>(null);
  const [activeTab, setActiveTab] = useState('top-demanded');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const analysisData = await getSkillsDemandAnalysis();
      setData(analysisData);
    } catch (error) {
      console.error('[Skills Demand Analysis] Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3bafba] mx-auto mb-4"></div>
            <p className="text-gray-600">Loading skills demand analysis...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || data.totalJobsAnalyzed === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <BookOpen className="mx-auto mb-4 text-gray-400" size={48} />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Job Descriptions Available</h3>
          <p className="text-gray-600">
            Add job descriptions to your tracked opportunities to see skills demand analysis.
          </p>
        </CardContent>
      </Card>
    );
  }

  const chartData = data.skills.topDemanded.slice(0, 15).map(skill => ({
    skill: skill.skill.length > 20 ? skill.skill.substring(0, 20) + '...' : skill.skill,
    fullSkill: skill.skill,
    demand: skill.demandCount,
    percentage: skill.demandPercentage
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <BarChart3 size={28} className="text-[#3bafba]" />
          Skills Demand Analysis
        </h2>
        <p className="text-gray-600 mt-1">
          See which skills are most in-demand across your target roles
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Jobs Analyzed</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{data.totalJobsAnalyzed}</p>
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
                <p className="text-sm font-medium text-gray-600">Unique Skills Found</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{data.summary.totalUniqueSkills}</p>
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
                <p className="text-sm font-medium text-gray-600">Avg Skills per Job</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{data.summary.averageSkillsPerJob}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <TrendingUp className="text-purple-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for different views */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="top-demanded">Top Demanded</TabsTrigger>
          <TabsTrigger value="in-demand">You Have</TabsTrigger>
          <TabsTrigger value="missing">You're Missing</TabsTrigger>
        </TabsList>

        {/* Top Demanded Skills */}
        <TabsContent value="top-demanded" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Most In-Demand Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={chartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="skill" type="category" width={150} />
                  <Tooltip 
                    formatter={(value: number, name: string, props: any) => [
                      `${value} jobs (${props.payload?.percentage || 0}%)`,
                      'Demand'
                    ]}
                    labelFormatter={(label, props: any) => props?.[0]?.payload?.fullSkill || label}
                  />
                  <Bar dataKey="demand" fill={COLORS.primary} name="Job Demand" />
                </BarChart>
              </ResponsiveContainer>

              <div className="mt-6 space-y-3">
                <h3 className="font-semibold text-gray-900">Top 10 Skills</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {data.skills.topDemanded.slice(0, 10).map((skill, idx) => (
                    <div key={idx} className="p-4 bg-gray-50 rounded-lg border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">{skill.skill}</span>
                        <Badge variant="outline" className="bg-blue-50 text-blue-700">
                          {skill.demandPercentage}% of jobs
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500">
                        Found in {skill.demandCount} of {data.totalJobsAnalyzed} jobs
                      </p>
                      {skill.industries.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {skill.industries.slice(0, 3).map((industry, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {industry}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Skills You Have */}
        <TabsContent value="in-demand" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="text-green-600" size={20} />
                In-Demand Skills You Already Have
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.skills.inDemand.length > 0 ? (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">
                    These skills are in high demand and you already have them. Highlight them in your applications!
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {data.skills.inDemand.map((skill, idx) => (
                      <div key={idx} className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-gray-900">{skill.skill}</span>
                          <Badge className="bg-green-100 text-green-800">
                            {skill.demandPercentage}% demand
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-600 mt-1">
                          Found in {skill.demandCount} jobs
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <AlertCircle className="mx-auto mb-3 text-gray-400" size={32} />
                  <p className="text-gray-600">
                    No matching skills found. Consider adding more skills to your profile.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Skills You're Missing */}
        <TabsContent value="missing" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <XCircle className="text-red-600" size={20} />
                High-Demand Skills You're Missing
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.skills.missing.length > 0 ? (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">
                    These skills are frequently requested but not in your profile. Consider learning them to increase your competitiveness.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {data.skills.missing
                      .sort((a, b) => b.demandPercentage - a.demandPercentage)
                      .slice(0, 20)
                      .map((skill, idx) => (
                        <div key={idx} className="p-4 bg-red-50 rounded-lg border border-red-200">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-gray-900">{skill.skill}</span>
                            <Badge className="bg-red-100 text-red-800">
                              {skill.demandPercentage}% demand
                            </Badge>
                          </div>
                          <p className="text-xs text-gray-600 mt-1">
                            Found in {skill.demandCount} jobs
                          </p>
                          {skill.jobTitles.length > 0 && (
                            <div className="mt-2">
                              <p className="text-xs font-medium text-gray-700 mb-1">Relevant roles:</p>
                              <div className="flex flex-wrap gap-1">
                                {skill.jobTitles.slice(0, 3).map((title, i) => (
                                  <Badge key={i} variant="outline" className="text-xs">
                                    {title}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <CheckCircle2 className="mx-auto mb-3 text-green-400" size={32} />
                  <p className="text-gray-600">
                    Great job! You have most of the high-demand skills covered.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="text-yellow-600" size={20} />
            Learning Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.skills.missing.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-gray-600">
                Based on your target roles, here are the top skills to prioritize learning:
              </p>
              <div className="space-y-2">
                {data.skills.missing
                  .sort((a, b) => b.demandPercentage - a.demandPercentage)
                  .slice(0, 5)
                  .map((skill, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                      <div>
                        <span className="font-medium text-gray-900">{idx + 1}. {skill.skill}</span>
                        <p className="text-xs text-gray-600 mt-1">
                          In {skill.demandPercentage}% of your target jobs
                        </p>
                      </div>
                      <Badge className="bg-yellow-100 text-yellow-800">
                        Priority {idx + 1}
                      </Badge>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-600">
              You're well-aligned with market demands! Keep building on your existing skills.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

