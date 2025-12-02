// FILE LOCATION: app/teams/mentor/page.tsx
// Mentor dashboard page

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import MentorDashboard from '@/components/teams/Mentordashboard';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { getMyTeams } from '@/lib/team.api';

export default function MentorDashboardPage() {
  const router = useRouter();
  const [teamId, setTeamId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCurrentTeam();
  }, []);

  async function fetchCurrentTeam() {
    try {
      const response = await getMyTeams();
      
      if (!response || !response.data || !Array.isArray(response.data)) {
        return;
      }
      
      if (response.data.length === 0) {
        router.push('/teams/create');
        return;
      }

      setTeamId(response.data[0].id);
    } catch (err) {
      console.error('Error fetching team:', err);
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
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!teamId) return null;

  return (
    <div className="container mx-auto p-6">
      <MentorDashboard teamId={teamId} />
    </div>
  );
}