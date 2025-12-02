// FILE LOCATION: app/teams/shared-jobs/page.tsx
// Shared jobs collaboration page

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import SharedJobs from '@/components/teams/sharedJobs';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { getMyTeams } from '@/lib/team.api';

export default function SharedJobsPage() {
  const router = useRouter();
  const [teamId, setTeamId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCurrentTeam();
  }, []);

  async function fetchCurrentTeam() {
    try {
      console.log('🔍 Fetching current team...');
      const response = await getMyTeams();
      
      console.log('📦 getMyTeams response:', response);
      
      if (!response || !response.data || !Array.isArray(response.data)) {
        console.error('❌ Invalid response format');
        return;
      }
      
      if (response.data.length === 0) {
        console.log('⚠️ No teams found, redirecting to create');
        router.push('/teams/create');
        return;
      }

      const foundTeamId = response.data[0].id;
      console.log('✅ Found teamId:', foundTeamId);
      setTeamId(foundTeamId);
    } catch (err) {
      console.error('❌ Error fetching team:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
            <span className="ml-2 text-gray-600">Loading team...</span>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!teamId) {
    return (
      <div className="container mx-auto p-6">
        <Card className="border-yellow-200">
          <CardContent className="p-8 text-center">
            <p className="text-yellow-600 mb-4">No team found</p>
            <p className="text-sm text-gray-600">Please create a team first</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  console.log('🎯 Rendering SharedJobs with teamId:', teamId);

  return (
    <div className="container mx-auto p-6">
      <SharedJobs teamId={teamId} />
    </div>
  );
}