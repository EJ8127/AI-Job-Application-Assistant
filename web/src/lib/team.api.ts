// lib/team.api.ts
import { apiClient } from "./api";

// ============================================
// TEAM API - Types
// ============================================

export interface Team {
  id: string;
  name: string;
  description: string | null;
  type: 'job_search_group' | 'career_center' | 'mentorship_program';
  ownerId: string;
  maxMembers: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  owner: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  members?: TeamMember[];
  myRole?: string;
  memberCount?: number;
}

export interface TeamMember {
  id: string;
  teamId: string;
  userId: string;
  role: 'owner' | 'mentor' | 'coach' | 'member';
  isActive: boolean;
  joinedAt: string;
  user: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
    profilePhotoUrl: string | null;
    headline: string | null;
  };
}

export interface TeamActivity {
  id: string;
  teamId: string;
  userId: string;
  userName: string;
  userPhoto: string | null;
  activityType: string;
  description: string;
  entityType: string | null;
  entityId: string | null;
  metadata: any;
  createdAt: string;
}

export interface TeamDashboardData {
  totalMembers: number;
  activeMembers: number;
  totalApplications: number;
  interviews: number;
  offers: number;
  averageMatchScore: number | null;
  sharedJobs: number;
  taskCompletion: number;
  pendingTasks?: number;
  inProgressTasks?: number;
}

export interface TeamInvitation {
  id: string;
  teamId: string;
  email: string;
  role: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  invitedBy: string;
  token: string;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
  team?: {
    id: string;
    name: string;
    description: string | null;
    type: string;
  };
  inviter?: {
    firstName: string;
    lastName: string;
  };
}

export interface TeamTask {
  id: string;
  teamId: string;
  assignedTo: string;
  assignedBy: string;
  title: string;
  description: string | null;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  dueDate: string | null;
  completedAt: string | null;
  relatedJobId: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: {
    userId: string;
    firstName: string;
    lastName: string;
    profilePhotoUrl: string | null;
  };
  assigner?: {
    userId: string;
    firstName: string;
    lastName: string;
  };
  relatedJob?: {
    id: string;
    title: string;
    company: string;
  };
}

// ============================================
// TEAM CRUD API
// ============================================

/**
 * Get all teams for current user
 * GET /api/teams/my-teams
 */
export const getMyTeams = async (): Promise<{
  success: boolean;
  data: Team[];
}> => {
  const response = await apiClient.fetch<Team[] | { success: boolean; data: Team[] }>(
    "/teams/my-teams",
    {
      method: "GET",
    }
  );
  
  // Handle both response formats:
  // 1. Direct array: [team1, team2, ...]
  // 2. Wrapped format: { success: true, data: [...] }
  if (Array.isArray(response)) {
    return { success: true, data: response };
  }
  
  return response as { success: boolean; data: Team[] };
};

/**
 * Create a new team
 * POST /api/teams
 */
export interface CreateTeamInput {
  name: string;
  description?: string;
  type?: 'job_search_group' | 'career_center' | 'mentorship_program';
  maxMembers?: number;
}

export const createTeam = async (
  input: CreateTeamInput
): Promise<{ success: boolean; data: Team }> => {
  const response = await apiClient.fetch<Team | { success: boolean; data: Team }>(
    "/teams",
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
  
  // Handle both response formats:
  // 1. Direct team object: { id, name, ... }
  // 2. Wrapped format: { success: true, data: {...} }
  if ('id' in response && 'name' in response) {
    return { success: true, data: response as Team };
  }
  
  return response as { success: boolean; data: Team };
};

/**
 * Get team by ID
 * GET /api/teams/:teamId
 */
export const getTeamById = async (
  teamId: string
): Promise<{ success: boolean; data: Team }> => {
  return apiClient.fetch<{ success: boolean; data: Team }>(
    `/teams/${teamId}`,
    {
      method: "GET",
    }
  );
};

/**
 * Update team
 * PUT /api/teams/:teamId
 */
export interface UpdateTeamInput {
  name?: string;
  description?: string;
  type?: 'job_search_group' | 'career_center' | 'mentorship_program';
  maxMembers?: number;
  isActive?: boolean;
}

export const updateTeam = async (
  teamId: string,
  input: UpdateTeamInput
): Promise<{ success: boolean; data: Team }> => {
  return apiClient.fetch<{ success: boolean; data: Team }>(
    `/teams/${teamId}`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    }
  );
};

/**
 * Delete team
 * DELETE /api/teams/:teamId
 */
export const deleteTeam = async (
  teamId: string
): Promise<{ success: boolean; message: string }> => {
  return apiClient.fetch<{ success: boolean; message: string }>(
    `/teams/${teamId}`,
    {
      method: "DELETE",
    }
  );
};

// ============================================
// TEAM MEMBERS API
// ============================================

/**
 * Get all members of a team
 * GET /api/teams/:teamId/members
 */
export const getTeamMembers = async (
  teamId: string
): Promise<{ success: boolean; data: TeamMember[] }> => {
  const response = await apiClient.fetch<TeamMember[] | { success: boolean; data: TeamMember[] }>(
    `/teams/${teamId}/members`,
    {
      method: "GET",
    }
  );
  
  // Handle both response formats
  if (Array.isArray(response)) {
    return { success: true, data: response };
  }
  
  return response as { success: boolean; data: TeamMember[] };
};

/**
 * Update member role
 * PUT /api/teams/:teamId/members/:memberId/role
 */
export const updateMemberRole = async (
  teamId: string,
  memberId: string,
  role: 'owner' | 'mentor' | 'coach' | 'member'
): Promise<{ success: boolean; data: TeamMember }> => {
  return apiClient.fetch<{ success: boolean; data: TeamMember }>(
    `/teams/${teamId}/members/${memberId}/role`,
    {
      method: "PUT",
      body: JSON.stringify({ role }),
    }
  );
};

/**
 * Remove team member
 * DELETE /api/teams/:teamId/members/:memberId
 */
export const removeMember = async (
  teamId: string,
  memberId: string
): Promise<{ success: boolean; message: string }> => {
  return apiClient.fetch<{ success: boolean; message: string }>(
    `/teams/${teamId}/members/${memberId}`,
    {
      method: "DELETE",
    }
  );
};

// ============================================
// TEAM DASHBOARD & ANALYTICS API
// ============================================

/**
 * Get team dashboard stats
 * GET /api/teams/:teamId/dashboard
 */
export const getTeamDashboard = async (
  teamId: string
): Promise<{ success: boolean; data: TeamDashboardData }> => {
  return apiClient.fetch<{ success: boolean; data: TeamDashboardData }>(
    `/teams/${teamId}/dashboard`,
    {
      method: "GET",
    }
  );
};

/**
 * Get team analytics
 * GET /api/teams/:teamId/analytics
 */
export const getTeamAnalytics = async (
  teamId: string
): Promise<{ success: boolean; data: any }> => {
  return apiClient.fetch<{ success: boolean; data: any }>(
    `/teams/${teamId}/analytics`,
    {
      method: "GET",
    }
  );
};

// ============================================
// TEAM ACTIVITY API
// ============================================

/**
 * Get team activity feed
 * GET /api/teams/:teamId/activity-feed
 */
export const getActivityFeed = async (
  teamId: string,
  limit: number = 50,
  offset: number = 0
): Promise<{ success: boolean; data: TeamActivity[] }> => {
  return apiClient.fetch<{ success: boolean; data: TeamActivity[] }>(
    `/teams/${teamId}/activity-feed?limit=${limit}&offset=${offset}`,
    {
      method: "GET",
    }
  );
};

/**
 * Get team milestones
 * GET /api/teams/:teamId/milestones
 */
export const getMilestones = async (
  teamId: string
): Promise<{ success: boolean; data: any[] }> => {
  return apiClient.fetch<{ success: boolean; data: any[] }>(
    `/teams/${teamId}/milestones`,
    {
      method: "GET",
    }
  );
};

// ============================================
// TEAM INVITATIONS API
// ============================================

/**
 * Create team invitation
 * POST /api/teams/:teamId/invitations
 */
export interface CreateInvitationInput {
  email: string;
  role?: 'mentor' | 'coach' | 'member';
}

export const createInvitation = async (
  teamId: string,
  input: CreateInvitationInput
): Promise<{ success: boolean; data: TeamInvitation }> => {
  return apiClient.fetch<{ success: boolean; data: TeamInvitation }>(
    `/teams/${teamId}/invitations`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
};

/**
 * Get team invitations
 * GET /api/teams/:teamId/invitations
 */
export const getTeamInvitations = async (
  teamId: string
): Promise<{ success: boolean; data: TeamInvitation[] }> => {
  const response = await apiClient.fetch<TeamInvitation[] | { success: boolean; data: TeamInvitation[] }>(
    `/teams/${teamId}/invitations`,
    {
      method: "GET",
    }
  );
  
  // Handle both response formats
  if (Array.isArray(response)) {
    return { success: true, data: response };
  }
  
  return response as { success: boolean; data: TeamInvitation[] };
};

/**
 * Get my invitations
 * GET /api/team-invitations/my-invitations
 */
export const getMyInvitations = async (): Promise<{
  success: boolean;
  data: TeamInvitation[];
}> => {
  return apiClient.fetch<{ success: boolean; data: TeamInvitation[] }>(
    "/team-invitations/my-invitations",
    {
      method: "GET",
    }
  );
};

/**
 * Verify invitation by token
 * GET /api/team-invitations/verify/:token
 */
export const verifyInvitation = async (
  token: string
): Promise<{ success: boolean; data: TeamInvitation }> => {
  return apiClient.fetch<{ success: boolean; data: TeamInvitation }>(
    `/team-invitations/verify/${token}`,
    {
      method: "GET",
    }
  );
};

/**
 * Accept invitation
 * POST /api/team-invitations/:inviteId/accept
 */
export const acceptInvitation = async (
  inviteId: string
): Promise<{ success: boolean; data: TeamMember }> => {
  return apiClient.fetch<{ success: boolean; data: TeamMember }>(
    `/team-invitations/${inviteId}/accept`,
    {
      method: "POST",
    }
  );
};

/**
 * Decline invitation
 * POST /api/team-invitations/:inviteId/decline
 */
export const declineInvitation = async (
  inviteId: string
): Promise<{ success: boolean; message: string }> => {
  return apiClient.fetch<{ success: boolean; message: string }>(
    `/team-invitations/${inviteId}/decline`,
    {
      method: "POST",
    }
  );
};

/**
 * Cancel invitation
 * DELETE /api/teams/:teamId/invitations/:inviteId
 */
export const cancelInvitation = async (
  teamId: string,
  inviteId: string
): Promise<{ success: boolean; message: string }> => {
  return apiClient.fetch<{ success: boolean; message: string }>(
    `/teams/${teamId}/invitations/${inviteId}`,
    {
      method: "DELETE",
    }
  );
};

// ============================================
// TEAM TASKS API
// ============================================

/**
 * Create team task
 * POST /api/teams/:teamId/tasks
 */
export interface CreateTaskInput {
  assignedTo: string;
  title: string;
  description?: string;
  dueDate?: string;
  priority?: 'low' | 'medium' | 'high';
  relatedJobId?: string;
}

export const createTask = async (
  teamId: string,
  input: CreateTaskInput
): Promise<{ success: boolean; data: TeamTask }> => {
  return apiClient.fetch<{ success: boolean; data: TeamTask }>(
    `/teams/${teamId}/tasks`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
};

/**
 * Get all team tasks
 * GET /api/teams/:teamId/tasks
 */
export const getAllTasks = async (
  teamId: string,
  status?: string,
  assignedTo?: string
): Promise<{ success: boolean; data: TeamTask[] }> => {
  let url = `/teams/${teamId}/tasks`;
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (assignedTo) params.append('assignedTo', assignedTo);
  if (params.toString()) url += `?${params.toString()}`;

  return apiClient.fetch<{ success: boolean; data: TeamTask[] }>(url, {
    method: "GET",
  });
};

/**
 * Get tasks for specific user
 * GET /api/teams/:teamId/tasks/assigned-to/:userId
 */
export const getTasksForUser = async (
  teamId: string,
  userId: string
): Promise<{ success: boolean; data: TeamTask[] }> => {
  return apiClient.fetch<{ success: boolean; data: TeamTask[] }>(
    `/teams/${teamId}/tasks/assigned-to/${userId}`,
    {
      method: "GET",
    }
  );
};

/**
 * Update task
 * PUT /api/teams/:teamId/tasks/:taskId
 */
export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: 'pending' | 'in_progress' | 'completed';
  priority?: 'low' | 'medium' | 'high';
  dueDate?: string | null;
}

export const updateTask = async (
  teamId: string,
  taskId: string,
  input: UpdateTaskInput
): Promise<{ success: boolean; data: TeamTask }> => {
  return apiClient.fetch<{ success: boolean; data: TeamTask }>(
    `/teams/${teamId}/tasks/${taskId}`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    }
  );
};

/**
 * Delete task
 * DELETE /api/teams/:teamId/tasks/:taskId
 */
export const deleteTask = async (
  teamId: string,
  taskId: string
): Promise<{ success: boolean; message: string }> => {
  return apiClient.fetch<{ success: boolean; message: string }>(
    `/teams/${teamId}/tasks/${taskId}`,
    {
      method: "DELETE",
    }
  );
};

// ============================================
// TEAM FEEDBACK API (Mentoring)
// ============================================

/**
 * Get mentees
 * GET /api/teams/:teamId/mentees
 */
export const getMentees = async (
  teamId: string
): Promise<{ success: boolean; data: TeamMember[] }> => {
  return apiClient.fetch<{ success: boolean; data: TeamMember[] }>(
    `/teams/${teamId}/mentees`,
    {
      method: "GET",
    }
  );
};

/**
 * Get mentee progress
 * GET /api/teams/:teamId/mentees/:userId/progress
 */
export const getMenteeProgress = async (
  teamId: string,
  userId: string
): Promise<{ success: boolean; data: any }> => {
  return apiClient.fetch<{ success: boolean; data: any }>(
    `/teams/${teamId}/mentees/${userId}/progress`,
    {
      method: "GET",
    }
  );
};

/**
 * Create feedback
 * POST /api/teams/:teamId/feedback
 */
export interface CreateFeedbackInput {
  menteeId: string;
  feedbackType: 'general' | 'resume' | 'interview' | 'application' | 'networking';
  content: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
}

export const createFeedback = async (
  teamId: string,
  input: CreateFeedbackInput
): Promise<{ success: boolean; data: any }> => {
  return apiClient.fetch<{ success: boolean; data: any }>(
    `/teams/${teamId}/feedback`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
};

/**
 * Get feedback for mentee
 * GET /api/teams/:teamId/feedback/mentee/:userId
 */
export const getFeedbackForMentee = async (
  teamId: string,
  userId: string
): Promise<{ success: boolean; data: any[] }> => {
  return apiClient.fetch<{ success: boolean; data: any[] }>(
    `/teams/${teamId}/feedback/mentee/${userId}`,
    {
      method: "GET",
    }
  );
};

/**
 * Get all feedback
 * GET /api/teams/:teamId/feedback
 */
export const getAllFeedback = async (
  teamId: string,
  feedbackType?: string,
  menteeId?: string
): Promise<{ success: boolean; data: any[] }> => {
  let url = `/teams/${teamId}/feedback`;
  const params = new URLSearchParams();
  if (feedbackType) params.append('feedbackType', feedbackType);
  if (menteeId) params.append('menteeId', menteeId);
  if (params.toString()) url += `?${params.toString()}`;

  return apiClient.fetch<{ success: boolean; data: any[] }>(url, {
    method: "GET",
  });
};

// ============================================
// TEAM SHARED JOBS API
// ============================================

/**
 * Get shared jobs
 * GET /api/teams/:teamId/shared-jobs
 */
export const getSharedJobs = async (
  teamId: string
): Promise<{ success: boolean; data: any[] }> => {
  const response = await apiClient.fetch<any[] | { success: boolean; data: any[] }>(
    `/teams/${teamId}/shared-jobs`,
    {
      method: "GET",
    }
  );

  // Handle both response formats
  if (Array.isArray(response)) {
    return { success: true, data: response };
  }

  return response as { success: boolean; data: any[] };
};

/**
 * Share a job
 * POST /api/teams/:teamId/shared-jobs
 */
export interface ShareJobInput {
  jobTitle: string;
  company: string;
  jobId: string;
  location?: string;
  salary?: string;
  jobUrl?: string;
  description?: string;
}

export const shareJob = async (
  teamId: string,
  input: ShareJobInput
): Promise<{ success: boolean; data: any }> => {
  return apiClient.fetch<{ success: boolean; data: any }>(
    `/teams/${teamId}/shared-jobs`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
};

/**
 * Add comment to shared job
 * POST /api/teams/:teamId/shared-jobs/:jobId/comments
 */
export interface AddCommentInput {
  content: string;
}

export const addSharedJobComment = async (
  teamId: string,
  jobId: string,
  input: AddCommentInput
): Promise<{ success: boolean; data: any }> => {
  return apiClient.fetch<{ success: boolean; data: any }>(
    `/teams/${teamId}/shared-jobs/${jobId}/comments`,
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  );
};