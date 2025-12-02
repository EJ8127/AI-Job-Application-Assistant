// FILE LOCATION: app/teams/invite/[token]/page.tsx
// Accept team invitation page

'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Loader2, AlertCircle, Users } from 'lucide-react';

interface Invitation {
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  team: {
    id: string;
    name: string;
    description?: string;
    type: string;
  };
  inviter: {
    firstName: string;
    lastName: string;
  };
}

// ✅ Get API base URL from environment
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function AcceptInvitePage() {
  const router = useRouter();
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    if (token) {
      verifyInvitation();
    }
  }, [token]);

  async function verifyInvitation() {
    try {
      // ✅ Use direct URL to Express backend
      const response = await fetch(`${API_BASE_URL}/team-invitations/verify/${token}`, {
        credentials: 'include', // Send auth cookies
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Invalid or expired invitation');
      }

      const data = await response.json();
      setInvitation(data.data || data); // Handle different response formats
    } catch (err: any) {
      console.error('Error verifying invitation:', err);
      setError(err.message || 'Failed to verify invitation');
    } finally {
      setLoading(false);
    }
  }

  async function handleAccept() {
    setAccepting(true);
    try {
      // ✅ Use direct URL to Express backend
      const response = await fetch(`${API_BASE_URL}/team-invitations/${invitation?.id}/accept`, {
        method: 'POST',
        credentials: 'include', // Send auth cookies
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to accept invitation');
      }

      // Successfully joined team
      router.push('/teams/dashboard');
    } catch (err: any) {
      console.error('Error accepting invitation:', err);
      setError(err.message || 'Failed to accept invitation');
    } finally {
      setAccepting(false);
    }
  }

  async function handleDecline() {
    try {
      // ✅ Use direct URL to Express backend
      await fetch(`${API_BASE_URL}/team-invitations/${invitation?.id}/decline`, {
        method: 'POST',
        credentials: 'include', // Send auth cookies
        headers: {
          'Content-Type': 'application/json',
        },
      });
      router.push('/dashboard');
    } catch (err) {
      console.error('Error declining invitation:', err);
      router.push('/dashboard');
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center p-12">
            <Loader2 className="w-12 h-12 animate-spin text-cyan-500 mb-4" />
            <p className="text-gray-600">Verifying invitation...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (error || !invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50">
        <Card className="w-full max-w-md border-red-200">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <CardTitle>Invalid Invitation</CardTitle>
                <CardDescription>This invitation link is not valid</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg mb-6">
              <p className="text-sm text-red-800">{error || 'Invitation not found'}</p>
            </div>
            <Button 
              onClick={() => router.push('/dashboard')} 
              variant="outline"
              className="w-full"
            >
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Valid invitation
  const isExpiringSoon = new Date(invitation.expiresAt).getTime() - Date.now() < 24 * 60 * 60 * 1000;

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-cyan-100 rounded-full flex items-center justify-center">
              <Users className="w-6 h-6 text-cyan-600" />
            </div>
            <div>
              <CardTitle>Team Invitation</CardTitle>
              <CardDescription>You've been invited to join a team</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Team Info */}
          <div className="p-4 bg-gray-50 rounded-lg border">
            <h3 className="font-semibold text-lg mb-2">{invitation.team.name}</h3>
            {invitation.team.description && (
              <p className="text-sm text-gray-600 mb-3">{invitation.team.description}</p>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Type:</span>
              <Badge variant="outline" className="capitalize">
                {invitation.team.type.replace(/_/g, ' ')}
              </Badge>
            </div>
          </div>

          {/* Invitation Details */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Your Role:</span>
              <Badge className="bg-cyan-500 capitalize">
                {invitation.role}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Invited by:</span>
              <span className="font-medium">
                {invitation.inviter.firstName} {invitation.inviter.lastName}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Expires:</span>
              <span className="font-medium">
                {new Date(invitation.expiresAt).toLocaleDateString()}
              </span>
            </div>
          </div>

          {/* Warning if expiring soon */}
          {isExpiringSoon && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-yellow-800">
                This invitation expires soon. Accept it before it's too late!
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={handleDecline}
              variant="outline"
              className="flex-1"
              disabled={accepting}
            >
              Decline
            </Button>
            <Button
              onClick={handleAccept}
              className="flex-1 bg-cyan-500 hover:bg-cyan-600"
              disabled={accepting}
            >
              {accepting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Joining...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Accept & Join
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}