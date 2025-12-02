'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Settings,
  Loader2,
  Trash2,
  Save
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
// ✅ Import API functions
import { getTeamById, updateTeam, deleteTeam } from '@/lib/team.api';
import type { Team, UpdateTeamInput } from '@/lib/team.api';

export default function TeamSettings({ teamId }: { teamId: string }) {
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Form states
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');
  const [teamType, setTeamType] = useState<'career_center' | 'job_search_group' | 'mentorship_program'>('job_search_group');
  const [maxMembers, setMaxMembers] = useState<number | undefined>();
  
  useEffect(() => {
    fetchTeamSettings();
  }, [teamId]);

  const fetchTeamSettings = async () => {
    setLoading(true);
    try {
      console.log('🔍 Fetching team settings for teamId:', teamId);
      
      // ✅ Use API client
      const response = await getTeamById(teamId);
      
      console.log('📦 Raw response:', response);
      console.log('📦 Response type:', typeof response);
      console.log('📦 Response keys:', response ? Object.keys(response) : 'null');
      
      // Handle multiple response formats
      let teamData = null;
      
      // Format 1: { success: true, data: { id, name, ... } }
      if (response && response.data && typeof response.data === 'object') {
        console.log('✅ Format 1: Wrapped response with data property');
        teamData = response.data;
      }
      // Format 2: Direct team object { id, name, ... }
      else if (response && typeof response === 'object' && 'id' in response && 'name' in response) {
        console.log('✅ Format 2: Direct team object');
        teamData = response as any;
      }
      // Format 3: Check if response itself is the team (no data property)
      else if (response && typeof response === 'object' && 'id' in response) {
        console.log('✅ Format 3: Response is team object (has id but no name yet)');
        teamData = response as any;
      }
      
      console.log('📊 Team data:', teamData);
      
      if (!teamData) {
        console.error('❌ Could not extract team data from response');
        throw new Error('Invalid response format - no team data found');
      }
      
      if (!teamData.id || !teamData.name) {
        console.error('❌ Team data missing required fields:', teamData);
        throw new Error('Team data incomplete');
      }

      console.log('✅ Setting team state with:', {
        id: teamData.id,
        name: teamData.name,
        type: teamData.type
      });

      setTeam(teamData);
      setTeamName(teamData.name);
      setTeamDescription(teamData.description || '');
      setTeamType(teamData.type);
      setMaxMembers(teamData.maxMembers || undefined);
      
      console.log('✅ Team settings loaded successfully');
    } catch (error: any) {
      console.error('❌ Failed to fetch team settings:', error);
      console.error('Error details:', {
        message: error?.message,
        stack: error?.stack
      });
      setError('Failed to load team settings: ' + (error?.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGeneralSettings = async () => {
    setSaving(true);
    try {
      // ✅ Use API client
      const updateData: UpdateTeamInput = {
        name: teamName,
        description: teamDescription,
        type: teamType,
        maxMembers: maxMembers
      };

      await updateTeam(teamId, updateData);
      await fetchTeamSettings();
      alert('Settings saved successfully');
    } catch (error: any) {
      console.error('Failed to save settings:', error);
      alert(error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTeam = async () => {
    try {
      // ✅ Use API client
      await deleteTeam(teamId);
      window.location.href = '/teams/dashboard';
    } catch (error: any) {
      console.error('Failed to delete team:', error);
      alert(error.message || 'Failed to delete team');
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200">
        <CardContent className="p-6">
          <div className="text-center">
            <p className="text-red-600 font-semibold mb-2">Error Loading Team</p>
            <p className="text-gray-600 text-sm mb-4">{error}</p>
            <div className="space-y-2">
              <Button onClick={() => window.location.reload()} variant="outline">
                Retry
              </Button>
              <p className="text-xs text-gray-500 mt-4">Check browser console (F12) for details</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!team) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-red-600">Team not found</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Team Settings</h1>
          <p className="text-gray-600 mt-1">Manage your team configuration and preferences</p>
        </div>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList>
          <TabsTrigger value="general">
            <Settings className="w-4 h-4 mr-2" />
            General
          </TabsTrigger>
          <TabsTrigger value="danger">
            <Trash2 className="w-4 h-4 mr-2" />
            Danger Zone
          </TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>Update your team's basic information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="name">Team Name</Label>
                <Input
                  id="name"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g., CS Department Career Services"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={teamDescription}
                  onChange={(e) => setTeamDescription(e.target.value)}
                  placeholder="Describe the purpose and goals of this team..."
                  rows={4}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="type">Team Type</Label>
                <Select value={teamType} onValueChange={(value: any) => setTeamType(value)}>
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="career_center">Career Center</SelectItem>
                    <SelectItem value="mentorship_program">Mentorship Program</SelectItem>
                    <SelectItem value="job_search_group">Job Search Group</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="maxMembers">Maximum Members (Optional)</Label>
                <Input
                  id="maxMembers"
                  type="number"
                  min="1"
                  value={maxMembers || ''}
                  onChange={(e) => setMaxMembers(e.target.value ? parseInt(e.target.value) : undefined)}
                  placeholder="Leave empty for unlimited"
                  className="mt-2"
                />
                <p className="text-sm text-gray-500 mt-2">
                  Current members: {team.memberCount || 0}
                </p>
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                onClick={handleSaveGeneralSettings} 
                disabled={saving}
                className="bg-cyan-500 hover:bg-cyan-600"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        {/* Danger Zone */}
        <TabsContent value="danger">
          <Card className="border-red-200">
            <CardHeader>
              <CardTitle className="text-red-600">Danger Zone</CardTitle>
              <CardDescription>Irreversible actions that affect your team</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Delete Team */}
              <div className="p-4 border-2 border-red-200 rounded-lg bg-red-50">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-red-900">Delete Team</h3>
                    <p className="text-sm text-red-700 mt-1">
                      Permanently delete this team and all associated data. This action cannot be undone.
                    </p>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm">
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete Team
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete the team "{team.name}" and remove all members.
                          All team data, including shared jobs, tasks, and activity history will be lost.
                          This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={handleDeleteTeam}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          Yes, Delete Team
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}