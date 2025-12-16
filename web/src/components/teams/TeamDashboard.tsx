'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Users, 
  TrendingUp, 
  Briefcase, 
  Target, 
  Calendar,
  MessageSquare,
  Award,
  Settings,
  Plus,
  ArrowUpRight,
  Activity
} from 'lucide-react';

interface TeamMember {
  id: string;
  userId: string;
  role: 'owner' | 'mentor' | 'coach' | 'member' | 'viewer';
  user: {
    firstName: string;
    lastName: string;
    email: string;
    profilePhotoUrl?: string;
  };
  joinedAt: string;
  isActive: boolean;
}

interface TeamStats {
  totalMembers: number;
  activeMembers: number;
  totalApplications: number;
  interviewsScheduled: number;
  offersReceived: number;
  averageMatchScore: number;
  sharedJobs: number;
  pendingTasks: number;
  completedTasks: number;
  recentActivities: TeamActivity[];
}

interface TeamActivity {
  id: string;
  activityType: string;
  userName: string;
  timestamp: string;
  metadata?: any;
}

interface Team {
  id: string;
  name: string;
  description?: string;
  type: 'career_center' | 'job_search_group' | 'mentorship_program';
  maxMembers?: number;
  isActive: boolean;
  createdAt: string;
  ownerId: string;
}

export default function TeamDashboard() {
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [stats, setStats] = useState<TeamStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTeamData();
  }, []);

  const fetchTeamData = async () => {
    setLoading(true);
    try {
      const [teamData, membersData, statsData] = await Promise.all([
        apiClient.fetch<Team>('/teams/current'),
        apiClient.fetch<TeamMember[]>('/teams/current/members'),
        apiClient.fetch<TeamStats>('/teams/current/stats')
      ]);

      setTeam(teamData);
      setMembers(membersData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to fetch team data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTeamTypeLabel = (type: string) => {
    const labels = {
      career_center: 'Career Center',
      job_search_group: 'Job Search Group',
      mentorship_program: 'Mentorship Program'
    };
    return labels[type as keyof typeof labels] || type;
  };

  const getRoleBadgeColor = (role: string) => {
    const colors = {
      owner: 'bg-purple-100 text-purple-800',
      mentor: 'bg-blue-100 text-blue-800',
      coach: 'bg-green-100 text-green-800',
      member: 'bg-gray-100 text-gray-800',
      viewer: 'bg-orange-100 text-orange-800'
    };
    return colors[role as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500"></div>
      </div>
    );
  }

  if (!team || !stats) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Users className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h3 className="text-xl font-semibold mb-2">No Team Found</h3>
          <p className="text-gray-600 mb-6">Create a team to start collaborating</p>
          <Button className="bg-cyan-500 hover:bg-cyan-600">
            <Plus className="w-4 h-4 mr-2" />
            Create Team
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Team Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold">{team.name}</h1>
            <Badge className={getRoleBadgeColor('owner')}>
              {getTeamTypeLabel(team.type)}
            </Badge>
            {team.isActive && (
              <Badge className="bg-green-100 text-green-800">Active</Badge>
            )}
          </div>
          {team.description && (
            <p className="text-gray-600">{team.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Settings className="w-4 h-4 mr-2" />
            Settings
          </Button>
          <Button className="bg-cyan-500 hover:bg-cyan-600">
            <Plus className="w-4 h-4 mr-2" />
            Invite Members
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Team Members</p>
                <p className="text-2xl font-bold mt-1">
                  {stats.activeMembers}/{stats.totalMembers}
                </p>
                <p className="text-xs text-gray-500 mt-1">Active members</p>
              </div>
              <div className="w-12 h-12 bg-cyan-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-cyan-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Applications</p>
                <p className="text-2xl font-bold mt-1">{stats.totalApplications}</p>
                <div className="flex items-center gap-1 mt-1">
                  <ArrowUpRight className="w-3 h-3 text-green-600" />
                  <p className="text-xs text-green-600">Team total</p>
                </div>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <Briefcase className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Interviews</p>
                <p className="text-2xl font-bold mt-1">{stats.interviewsScheduled}</p>
                <p className="text-xs text-gray-500 mt-1">Scheduled</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Offers</p>
                <p className="text-2xl font-bold mt-1">{stats.offersReceived}</p>
                <div className="flex items-center gap-1 mt-1">
                  <Award className="w-3 h-3 text-yellow-600" />
                  <p className="text-xs text-yellow-600">Team success</p>
                </div>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <Target className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avg. Match Score</p>
                <p className="text-xl font-bold">{stats.averageMatchScore}%</p>
              </div>
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Shared Jobs</p>
                <p className="text-xl font-bold">{stats.sharedJobs}</p>
              </div>
              <Briefcase className="w-5 h-5 text-cyan-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Tasks</p>
                <p className="text-xl font-bold">
                  {stats.completedTasks}/{stats.completedTasks + stats.pendingTasks}
                </p>
              </div>
              <Activity className="w-5 h-5 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Team Members Preview */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Team Members</CardTitle>
                  <Button variant="ghost" size="sm">View All</Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {members.slice(0, 5).map((member) => (
                    <div key={member.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="relative w-10 h-10 bg-cyan-100 rounded-full flex items-center justify-center overflow-hidden">
                          {member.user.profilePhotoUrl ? (
                            <Image
                              src={member.user.profilePhotoUrl}
                              alt={`${member.user.firstName} ${member.user.lastName}`}
                              fill
                              className="rounded-full object-cover"
                            />
                          ) : (
                            <span className="text-cyan-600 font-semibold">
                              {member.user.firstName[0]}{member.user.lastName[0]}
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="font-medium">
                            {member.user.firstName} {member.user.lastName}
                          </p>
                          <p className="text-sm text-gray-600">{member.user.email}</p>
                        </div>
                      </div>
                      <Badge className={getRoleBadgeColor(member.role)}>
                        {member.role}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Recent Activity</CardTitle>
                  <Button variant="ghost" size="sm">View All</Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.recentActivities.slice(0, 5).map((activity) => (
                    <div key={activity.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="w-8 h-8 bg-cyan-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Activity className="w-4 h-4 text-cyan-600" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm">
                          <span className="font-medium">{activity.userName}</span>
                          {' '}
                          {activity.activityType.replace(/_/g, ' ')}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(activity.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="members">
          <Card>
            <CardHeader>
              <CardTitle>All Team Members</CardTitle>
              <CardDescription>Manage your team members and their permissions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {members.map((member) => (
                  <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                    <div className="flex items-center gap-4">
                      <div className="relative w-12 h-12 bg-cyan-100 rounded-full flex items-center justify-center overflow-hidden">
                        {member.user.profilePhotoUrl ? (
                          <Image
                            src={member.user.profilePhotoUrl}
                            alt={`${member.user.firstName} ${member.user.lastName}`}
                            fill
                            className="rounded-full object-cover"
                          />
                        ) : (
                          <span className="text-cyan-600 font-semibold text-lg">
                            {member.user.firstName[0]}{member.user.lastName[0]}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="font-medium">
                          {member.user.firstName} {member.user.lastName}
                        </p>
                        <p className="text-sm text-gray-600">{member.user.email}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          Joined {new Date(member.joinedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={getRoleBadgeColor(member.role)}>
                        {member.role}
                      </Badge>
                      {member.isActive ? (
                        <Badge className="bg-green-100 text-green-800">Active</Badge>
                      ) : (
                        <Badge variant="outline">Inactive</Badge>
                      )}
                      <Button variant="ghost" size="sm">
                        <Settings className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle>Team Activity Feed</CardTitle>
              <CardDescription>Track all team activities and engagement</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats.recentActivities.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-4 pb-4 border-b last:border-0">
                    <div className="w-10 h-10 bg-cyan-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <MessageSquare className="w-5 h-5 text-cyan-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium">{activity.userName}</p>
                          <p className="text-sm text-gray-600 mt-1">
                            {activity.activityType.replace(/_/g, ' ')}
                          </p>
                        </div>
                        <p className="text-sm text-gray-500">
                          {new Date(activity.timestamp).toLocaleString()}
                        </p>
                      </div>
                      {activity.metadata && (
                        <div className="mt-2 p-3 bg-gray-50 rounded-lg text-sm">
                          {JSON.stringify(activity.metadata, null, 2)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics">
          <Card>
            <CardHeader>
              <CardTitle>Team Performance Analytics</CardTitle>
              <CardDescription>Detailed insights and reports coming soon</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="py-12 text-center text-gray-500">
                <TrendingUp className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                <p>Advanced analytics and reporting will be displayed here</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
