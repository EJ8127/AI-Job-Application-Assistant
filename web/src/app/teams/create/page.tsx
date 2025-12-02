// FILE LOCATION: app/teams/create/page.tsx
// Create new team page

'use client';

import { useRouter } from 'next/navigation';
import CreateTeamForm from '@/components/teams/CreateTeamForm';

export default function CreateTeamPage() {
  const router = useRouter();

  const handleTeamCreated = (team: any) => {
    console.log('Team created successfully:', team);
    // Redirect to team dashboard after successful creation
    router.push('/teams/dashboard');
  };

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Create Your Team</h1>
        <p className="text-gray-600">
          Set up your team to collaborate with mentors, coaches, and peers
        </p>
      </div>
      <CreateTeamForm onSuccess={handleTeamCreated} />
    </div>
  );
}