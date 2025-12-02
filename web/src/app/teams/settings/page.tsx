// FILE LOCATION: app/teams/settings/page.tsx
// Team settings and configuration page

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { getMyTeams } from '@/lib/team.api';

// Dynamic import to avoid TypeScript issues
const TeamSettings = dynamic(() => import('@/components/teams/TeamSettings'), {
  ssr: false,
  loading: () => <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin" /></div>
});

export default function TeamSettingsPage() {
  const router = useRouter();
  const [teamId, setTeamId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCurrentTeam();
  }, []);

  async function fetchCurrentTeam() {
    try {
      console.log('🔍 Fetching teams...');
      
      // ✅ Use API client instead of fetch
      const response = await getMyTeams();
      
      console.log('📦 Response received:', response);
      console.log('📦 Response.data:', response?.data);
      
      // Safe check for response
      if (!response || !response.data || !Array.isArray(response.data)) {
        console.error('❌ Invalid response format');
        setError('Failed to load team data');
        setLoading(false);
        return;
      }
      
      if (response.data.length === 0) {
        console.log('⚠️ No teams found, redirecting to create');
        // No team found, redirect to create
        router.push('/teams/create');
        return;
      }

      const firstTeamId = response.data[0].id;
      console.log('✅ Setting teamId:', firstTeamId);
      setTeamId(firstTeamId);
    } catch (err: any) {
      console.error('❌ Error fetching team:', err);
      setError(err.message || 'Failed to load team');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-500 mb-3" />
            <p className="text-gray-600">Loading settings...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Card className="border-red-200">
          <CardContent className="p-6 text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="text-cyan-600 hover:text-cyan-700"
            >
              Try Again
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!teamId) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-gray-600">No team found. Please create a team first.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <TeamSettings teamId={teamId} />
    </div>
  );
}