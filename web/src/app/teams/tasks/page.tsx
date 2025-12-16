// FILE LOCATION: app/teams/tasks/page.tsx
// Team tasks management page

'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LazyTeamTasks } from '@/components/lazy';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { getMyTeams } from '@/lib/team.api';

export default function TeamTasksPage() {
  const router = useRouter();
  const [teamId, setTeamId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCurrentTeam();
  }, []);

  async function fetchCurrentTeam() {
    try {
      setLoading(true);
      setError(null);
      
      const response = await getMyTeams();
      
      if (!response || !response.data || !Array.isArray(response.data)) {
        setError('Failed to load team data');
        return;
      }
      
      if (response.data.length === 0) {
        router.push('/teams/create');
        return;
      }

      setTeamId(response.data[0].id);
    } catch (err: any) {
      console.error('Error fetching team:', err);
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
            <p className="text-gray-600">Loading tasks...</p>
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
    return null;
  }

  return (
    <div className="container mx-auto p-6">
      <Suspense fallback={<div className="flex items-center justify-center p-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div></div>}>
        <LazyTeamTasks teamId={teamId} />
      </Suspense>
    </div>
  );
}