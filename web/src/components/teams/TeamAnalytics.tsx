// Copy this ENTIRE file to: src/components/teams/TeamAnalytics.tsx

'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, BarChart3, Users, Briefcase, Calendar, TrendingUp, Award, Target } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getTeamAnalytics } from '@/lib/team.api';

export default function TeamAnalytics({ teamId }: { teamId: string }) {
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState('30');

  useEffect(() => {
    fetchAnalytics();
  }, [teamId, timeRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('🔍 Fetching team analytics...');
      const response = await getTeamAnalytics(teamId);
      console.log('📊 Analytics response:', response);
      
      setAnalytics(response.data || response);
    } catch (error: any) {
      console.error('❌ Failed to fetch analytics:', error);
      setError(error?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
        <span className="ml-2 text-gray-600">Loading analytics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-yellow-200">
        <CardContent className="p-8 text-center">
          <p className="text-yellow-600 mb-4">{error}</p>
          <Button onClick={fetchAnalytics} variant="outline">
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!analytics) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h3 className="text-xl font-semibold mb-2">No Analytics Available</h3>
          <p className="text-gray-600 mb-4">Analytics will appear once team activity begins</p>
          <p className="text-sm text-gray-500">
            Start by creating job applications and team members will see analytics here.
          </p>
        </CardContent>
      </Card>
    );
  }

  const teamStats = analytics.teamStats || {};
  const performanceComparison = analytics.performanceComparison || [];
  const successPatterns = analytics.successPatterns || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Team Analytics</h1>
          <p className="text-gray-600">Insights and performance metrics</p>
        </div>
        <div className="flex gap-3">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="365">Last year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Team Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <Briefcase className="w-8 h-8 text-blue-500" />
              <TrendingUp className="w-4 h-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold">{teamStats.averageApplicationsPerMember || 0}</p>
            <p className="text-sm text-gray-600">Avg Applications per Member</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <Calendar className="w-8 h-8 text-purple-500" />
              <TrendingUp className="w-4 h-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold">{teamStats.averageInterviewsPerMember || 0}</p>
            <p className="text-sm text-gray-600">Avg Interviews per Member</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <Target className="w-8 h-8 text-green-500" />
              <TrendingUp className="w-4 h-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold">{teamStats.averageResponseTime || 0} days</p>
            <p className="text-sm text-gray-600">Avg Response Time</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <Award className="w-8 h-8 text-cyan-500" />
              <TrendingUp className="w-4 h-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold">{teamStats.collaborationScore || 0}</p>
            <p className="text-sm text-gray-600">Collaboration Score</p>
          </CardContent>
        </Card>
      </div>


      {/* Performance Comparison */}
      {performanceComparison.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Team Performance Comparison</CardTitle>
            <CardDescription>Team member performance metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {performanceComparison.map((member: any, index: number) => (
                <div key={member.memberId || member.userId || index} className="border-b pb-4 last:border-0">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                        {member.memberName ? member.memberName.split(' ').map((n: string) => n[0]).join('') : (index + 1)}
                      </div>
                      <div>
                        <p className="font-semibold">
                          {member.memberName || `Member ${member.memberId?.substring(0, 6)}`}
                        </p>
                        <p className="text-sm text-gray-600 capitalize">{member.role}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-cyan-500" />
                      <span className="font-bold text-lg">{member.collaborationScore}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-4 mt-3">
                    <div className="text-center p-2 bg-blue-50 rounded">
                      <p className="text-xs text-gray-600">Applications</p>
                      <p className="font-bold">{member.applicationsSubmitted}</p>
                    </div>
                    <div className="text-center p-2 bg-purple-50 rounded">
                      <p className="text-xs text-gray-600">Interviews</p>
                      <p className="font-bold">{member.interviewsScheduled}</p>
                    </div>
                    <div className="text-center p-2 bg-green-50 rounded">
                      <p className="text-xs text-gray-600">Offers</p>
                      <p className="font-bold">{member.offersReceived}</p>
                    </div>
                    <div className="text-center p-2 bg-cyan-50 rounded">
                      <p className="text-xs text-gray-600">Tasks Done</p>
                      <p className="font-bold">{member.tasksCompleted}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Success Patterns */}
      {successPatterns && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Best Strategies</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {(successPatterns.bestPerformingStrategies || []).map((strategy: string, index: number) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-green-500 mt-1">✓</span>
                    <span className="text-sm">{strategy}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Success Factors</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {(successPatterns.commonSuccessFactors || []).map((factor: string, index: number) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-blue-500 mt-1">★</span>
                    <span className="text-sm">{factor}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recommended Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {(successPatterns.recommendedActions || []).map((action: string, index: number) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-cyan-500 mt-1">→</span>
                    <span className="text-sm">{action}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
