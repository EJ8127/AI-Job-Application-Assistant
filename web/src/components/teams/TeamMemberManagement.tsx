'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  UserPlus, 
  Mail, 
  Shield, 
  Trash2, 
  MoreVertical,
  Clock,
  CheckCircle,
  XCircle,
  Copy,
  Loader2,
  Eye,
  EyeOff,
  Settings
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
// ✅ Import API functions
import { 
  getTeamMembers, 
  getTeamInvitations, 
  createInvitation, 
  updateMemberRole,
  removeMember,
  cancelInvitation 
} from '@/lib/team.api';
import type { TeamMember, TeamInvitation } from '@/lib/team.api';

const rolePermissions = {
  owner: {
    label: 'Owner',
    description: 'Full control over team and all settings',
    color: 'bg-purple-100 text-purple-800',
    permissions: ['manage_team', 'manage_members', 'manage_billing', 'view_all', 'edit_all', 'delete_all']
  },
  mentor: {
    label: 'Mentor',
    description: 'Can view and guide multiple members',
    color: 'bg-blue-100 text-blue-800',
    permissions: ['view_all', 'comment', 'provide_feedback', 'assign_tasks']
  },
  coach: {
    label: 'Coach',
    description: 'Can provide guidance and feedback',
    color: 'bg-green-100 text-green-800',
    permissions: ['view_assigned', 'comment', 'provide_feedback', 'assign_tasks']
  },
  member: {
    label: 'Member',
    description: 'Active participant with full features',
    color: 'bg-gray-100 text-gray-800',
    permissions: ['view_own', 'share_jobs', 'comment', 'create_tasks']
  },
};

export default function TeamMemberManagement({ teamId }: { teamId: string }) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [permissionsDialogOpen, setPermissionsDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<TeamMember | null>(null);

  // Invite form state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'mentor' | 'coach' | 'member'>('member');
  const [inviteLoading, setInviteLoading] = useState(false);

  useEffect(() => {
    fetchTeamData();
  }, [teamId]);

  const fetchTeamData = async () => {
    setLoading(true);
    try {
      // ✅ Use API client
      const [membersRes, invitationsRes] = await Promise.all([
        getTeamMembers(teamId),
        getTeamInvitations(teamId)
      ]);

      setMembers(membersRes.data || []);
      setInvitations(invitationsRes.data || []);
    } catch (error) {
      console.error('Failed to fetch team data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendInvitation = async () => {
    if (!inviteEmail || !inviteRole) {
      alert('Please fill in all fields');
      return;
    }

    setInviteLoading(true);
    try {
      // ✅ Use API client
      await createInvitation(teamId, {
        email: inviteEmail,
        role: inviteRole
      });

      await fetchTeamData();
      setInviteDialogOpen(false);
      setInviteEmail('');
      setInviteRole('member');
      alert('Invitation sent successfully!');
    } catch (error: any) {
      console.error('Failed to send invitation:', error);
      alert(error.message || 'Failed to send invitation');
    } finally {
      setInviteLoading(false);
    }
  };

  const handleUpdateMemberRole = async (memberId: string, newRole: string) => {
    try {
      // ✅ Use API client
      await updateMemberRole(teamId, memberId, newRole as any);
      await fetchTeamData();
    } catch (error: any) {
      console.error('Failed to update member role:', error);
      alert(error.message || 'Failed to update member role');
    }
  };

  const handleRemoveMember = async () => {
    if (!memberToRemove) return;

    try {
      // ✅ Use API client
      await removeMember(teamId, memberToRemove.id);
      await fetchTeamData();
      setRemoveDialogOpen(false);
      setMemberToRemove(null);
    } catch (error: any) {
      console.error('Failed to remove member:', error);
      alert(error.message || 'Failed to remove member');
    }
  };

  const handleCancelInvitation = async (invitationId: string) => {
    try {
      // ✅ Use API client
      await cancelInvitation(teamId, invitationId);
      await fetchTeamData();
    } catch (error: any) {
      console.error('Failed to cancel invitation:', error);
      alert(error.message || 'Failed to cancel invitation');
    }
  };

  const copyInviteLink = (token: string) => {
    const inviteUrl = `${window.location.origin}/teams/invite/${token}`;
    navigator.clipboard.writeText(inviteUrl);
    alert('Invite link copied to clipboard!');
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: <Badge className="bg-yellow-100 text-yellow-800"><Clock className="w-3 h-3 mr-1" />Pending</Badge>,
      accepted: <Badge className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Accepted</Badge>,
      declined: <Badge className="bg-red-100 text-red-800"><XCircle className="w-3 h-3 mr-1" />Declined</Badge>,
      expired: <Badge className="bg-gray-100 text-gray-800"><XCircle className="w-3 h-3 mr-1" />Expired</Badge>,
    };
    return badges[status as keyof typeof badges] || null;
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

  return (
    <div className="space-y-6">
      {/* Header with Invite Button */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Team Members ({members.filter(m => m.isActive).length})</CardTitle>
              <CardDescription>Manage your team members and their roles</CardDescription>
            </div>
            <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-cyan-500 hover:bg-cyan-600">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Invite Member
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Invite Team Member</DialogTitle>
                  <DialogDescription>
                    Send an invitation to join your team
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="colleague@example.com"
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="role">Role</Label>
                    <Select value={inviteRole} onValueChange={(value: any) => setInviteRole(value)}>
                      <SelectTrigger className="mt-2">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="member">Member</SelectItem>
                        <SelectItem value="coach">Coach</SelectItem>
                        <SelectItem value="mentor">Mentor</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500 mt-2">
                      {rolePermissions[inviteRole].description}
                    </p>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setInviteDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleSendInvitation} 
                    disabled={inviteLoading}
                    className="bg-cyan-500 hover:bg-cyan-600"
                  >
                    {inviteLoading ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Sending...</>
                    ) : (
                      <><Mail className="w-4 h-4 mr-2" />Send Invitation</>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {members.filter(m => m.isActive).map((member) => (
              <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-cyan-100 rounded-full flex items-center justify-center">
                    <span className="text-cyan-600 font-semibold text-lg">
                      {member.user.firstName[0]}{member.user.lastName[0]}
                    </span>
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
                  <Badge className={rolePermissions[member.role as keyof typeof rolePermissions]?.color || 'bg-gray-100'}>
                    {rolePermissions[member.role as keyof typeof rolePermissions]?.label || member.role}
                  </Badge>
                  {member.role !== 'owner' && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedMember(member);
                            setPermissionsDialogOpen(true);
                          }}
                        >
                          <Shield className="w-4 h-4 mr-2" />
                          View Permissions
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => {
                            setMemberToRemove(member);
                            setRemoveDialogOpen(true);
                          }}
                          className="text-red-600"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Remove from Team
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pending Invitations */}
      {invitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Invitations ({invitations.filter(i => i.status === 'pending').length})</CardTitle>
            <CardDescription>Invitations waiting for response</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {invitations.map((invitation) => (
                <div key={invitation.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                      <Mail className="w-6 h-6 text-yellow-600" />
                    </div>
                    <div>
                      <p className="font-medium">{invitation.email}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Sent {new Date(invitation.createdAt).toLocaleDateString()} • 
                        Expires {new Date(invitation.expiresAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className={rolePermissions[invitation.role as keyof typeof rolePermissions]?.color}>
                      {rolePermissions[invitation.role as keyof typeof rolePermissions]?.label}
                    </Badge>
                    {getStatusBadge(invitation.status)}
                    {invitation.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copyInviteLink(invitation.token)}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCancelInvitation(invitation.id)}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Permissions Dialog */}
      <Dialog open={permissionsDialogOpen} onOpenChange={setPermissionsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Member Permissions</DialogTitle>
            <DialogDescription>
              {selectedMember && `Viewing permissions for ${selectedMember.user.firstName} ${selectedMember.user.lastName}`}
            </DialogDescription>
          </DialogHeader>
          {selectedMember && rolePermissions[selectedMember.role as keyof typeof rolePermissions] && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold">Role:</span>
                  <Badge className={rolePermissions[selectedMember.role as keyof typeof rolePermissions].color}>
                    {rolePermissions[selectedMember.role as keyof typeof rolePermissions].label}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600">
                  {rolePermissions[selectedMember.role as keyof typeof rolePermissions].description}
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-3">Allowed Permissions:</h4>
                <div className="space-y-2">
                  {rolePermissions[selectedMember.role as keyof typeof rolePermissions].permissions.map((perm) => (
                    <div key={perm} className="flex items-center gap-2 p-2 bg-green-50 rounded border border-green-200">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm capitalize">{perm.replace(/_/g, ' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPermissionsDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Member Dialog */}
      <AlertDialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Team Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {memberToRemove?.user.firstName} {memberToRemove?.user.lastName} from the team?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveMember}
              className="bg-red-600 hover:bg-red-700"
            >
              Remove Member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}