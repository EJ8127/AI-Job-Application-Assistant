// FILE LOCATION: app/teams/dashboard/page.tsx
// Team dashboard page using team.api.ts - FIXED FOR SSR

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Plus, Users, Target, Award, AlertCircle } from 'lucide-react';
import { getMyTeams } from '@/lib/team.api';
import type { Team } from '@/lib/team.api';

export default function TeamDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState<Team | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkForTeam();
  }, []);

  async function checkForTeam() {
    try {
      setLoading(true);
      setError(null);
      
      const response = await getMyTeams();
      
      // Safely check response
      if (!response || !response.data || !Array.isArray(response.data)) {
        setError('Invalid response from server. Check if your Express backend is running.');
        setTeam(null);
        return;
      }
      
      if (response.data.length === 0) {
        // No team found - show create prompt
        setTeam(null);
      } else {
        // Team found
        setTeam(response.data[0]);
      }
    } catch (err: any) {
      const errorMessage = err?.message?.includes('fetch') 
        ? 'Cannot reach backend server. Make sure Express is running on port 5000.'
        : err?.message || 'Failed to load team data.';
      
      setError(errorMessage);
      setTeam(null);
    } finally {
      setLoading(false);
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center p-12">
            <Loader2 className="w-12 h-12 animate-spin text-cyan-500 mb-4" />
            <p className="text-gray-600">Loading...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <Card className="w-full max-w-md border-yellow-200">
          <CardContent className="p-8">
            <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2 text-center">Connection Issue</h3>
            <p className="text-gray-600 mb-4 text-center">{error}</p>
            
            <div className="space-y-3">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm">
                <p className="font-semibold mb-1">💡 Troubleshooting:</p>
                <ul className="list-disc list-inside space-y-1 text-gray-700">
                  <li>Is your Express backend running? (port 5000)</li>
                  <li>Check .env.local has NEXT_PUBLIC_API_URL</li>
                  <li>Check browser console for more details</li>
                </ul>
              </div>
              
              <Button 
                onClick={checkForTeam}
                className="w-full bg-cyan-500 hover:bg-cyan-600"
              >
                Try Again
              </Button>
              
              <Button 
                onClick={() => {
                  setError(null);
                  setTeam(null);
                }}
                variant="outline"
                className="w-full"
              >
                Continue Anyway
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // No team - show create prompt
  if (!team) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cyan-50 to-blue-50 p-6">
        <Card className="w-full max-w-3xl shadow-lg">
          <CardContent className="p-12">
            {/* Hero Section */}
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                <Users className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-4xl font-bold mb-3 bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent">
                Welcome to Teams
              </h1>
              <p className="text-xl text-gray-600 mb-2">
                Collaborate, Track Progress, Achieve Goals Together
              </p>
              <p className="text-gray-500">
                Create your team to get started with collaborative job searching
              </p>
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              <div className="text-center p-6 bg-white rounded-xl border-2 border-gray-100 hover:border-cyan-200 transition-colors">
                <div className="w-14 h-14 bg-cyan-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-7 h-7 text-cyan-600" />
                </div>
                <h3 className="font-semibold mb-2 text-lg">Invite Members</h3>
                <p className="text-sm text-gray-600">
                  Collaborate with mentors, coaches, and peers
                </p>
              </div>

              <div className="text-center p-6 bg-white rounded-xl border-2 border-gray-100 hover:border-cyan-200 transition-colors">
                <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Target className="w-7 h-7 text-blue-600" />
                </div>
                <h3 className="font-semibold mb-2 text-lg">Track Progress</h3>
                <p className="text-sm text-gray-600">
                  Monitor applications, interviews, and offers
                </p>
              </div>

              <div className="text-center p-6 bg-white rounded-xl border-2 border-gray-100 hover:border-cyan-200 transition-colors">
                <div className="w-14 h-14 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Award className="w-7 h-7 text-purple-600" />
                </div>
                <h3 className="font-semibold mb-2 text-lg">Achieve Goals</h3>
                <p className="text-sm text-gray-600">
                  Get support and celebrate wins together
                </p>
              </div>
            </div>

            {/* Benefits List */}
            <div className="bg-gradient-to-r from-cyan-50 to-blue-50 rounded-xl p-6 mb-8">
              <h3 className="font-semibold mb-4 text-center">What You'll Get:</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full" />
                  <span>Shared job opportunities</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full" />
                  <span>Team analytics & insights</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full" />
                  <span>Collaborative task management</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full" />
                  <span>Progress tracking dashboard</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full" />
                  <span>Mentor & coach support</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full" />
                  <span>Activity feed & updates</span>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                onClick={() => router.push('/teams/create')}
                className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transition-all"
                size="lg"
              >
                <Plus className="w-5 h-5 mr-2" />
                Create Your Team
              </Button>
              <Button 
                onClick={() => router.push('/dashboard')}
                variant="outline"
                size="lg"
                className="border-2"
              >
                Back to Dashboard
              </Button>
            </div>

            {/* Info note */}
            <p className="text-center text-sm text-gray-500 mt-6">
              It only takes a minute to set up your team
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Has team - show team info
  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header with Create Button */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Team Dashboard</h1>
          <p className="text-gray-600 mt-1">Manage your teams and collaborate</p>
        </div>
        <Button 
          onClick={() => router.push('/teams/create')}
          className="bg-cyan-500 hover:bg-cyan-600"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Another Team
        </Button>
      </div>

      {/* Main Team Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold mb-2">{team.name}</h2>
              {team.description && <p className="text-gray-600">{team.description}</p>}
            </div>
            {team.myRole === 'owner' && (
              <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                Owner
              </span>
            )}
          </div>
          
          <div className="flex gap-6 flex-wrap mb-6 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-cyan-100 rounded-full flex items-center justify-center">
                <Users className="w-4 h-4 text-cyan-600" />
              </div>
              <div>
                <p className="text-gray-600 text-xs">Members</p>
                <p className="font-semibold">{team.memberCount || 0}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <Target className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <p className="text-gray-600 text-xs">Type</p>
                <p className="font-semibold capitalize">{team.type?.replace(/_/g, ' ')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                <Award className="w-4 h-4 text-purple-600" />
              </div>
              <div>
                <p className="text-gray-600 text-xs">Your Role</p>
                <p className="font-semibold capitalize">{team.myRole || 'member'}</p>
              </div>
            </div>
          </div>
          
          <div className="flex gap-3">
            <Button 
              onClick={() => router.push('/teams/members')}
              className="bg-cyan-500 hover:bg-cyan-600"
            >
              <Users className="w-4 h-4 mr-2" />
              View Members
            </Button>
            <Button onClick={() => router.push('/teams/analytics')} variant="outline">
              <Target className="w-4 h-4 mr-2" />
              Analytics
            </Button>
            <Button onClick={() => router.push('/teams/settings')} variant="outline">
              Settings
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => router.push('/teams/members')}>
          <CardContent className="p-6">
            <Users className="w-8 h-8 text-cyan-500 mb-3" />
            <h3 className="font-semibold mb-1">Team Members</h3>
            <p className="text-sm text-gray-600">Manage members and send invitations</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => router.push('/teams/analytics')}>
          <CardContent className="p-6">
            <Target className="w-8 h-8 text-blue-500 mb-3" />
            <h3 className="font-semibold mb-1">Analytics</h3>
            <p className="text-sm text-gray-600">View team performance and insights</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => router.push('/teams/settings')}>
          <CardContent className="p-6">
            <Award className="w-8 h-8 text-purple-500 mb-3" />
            <h3 className="font-semibold mb-1">Settings</h3>
            <p className="text-sm text-gray-600">Configure team preferences</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}