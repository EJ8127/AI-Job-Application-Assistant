import { createTeamActivity, getActivityDescription, CreateActivityParams } from '../../services/teamActivity.service';
import { prisma } from '../../db';
import { activity_type } from '@prisma/client';

jest.mock('../../db', () => ({
  prisma: {
    teamActivity: {
      create: jest.fn(),
    },
  },
}));

describe('Team Activity Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('createTeamActivity', () => {
    it('should create a team activity with all parameters', async () => {
      const params: CreateActivityParams = {
        teamId: 'team123',
        userId: 'user123',
        activityType: 'job_shared' as activity_type,
        entityType: 'job',
        entityId: 'job123',
        metadata: { jobTitle: 'Software Engineer' },
      };

      (prisma.teamActivity.create as jest.Mock).mockResolvedValue({
        id: 'activity123',
        ...params,
      });

      await createTeamActivity(params);

      expect(prisma.teamActivity.create).toHaveBeenCalledWith({
        data: {
          teamId: 'team123',
          userId: 'user123',
          activityType: 'job_shared',
          entityType: 'job',
          entityId: 'job123',
          metadata: { jobTitle: 'Software Engineer' },
        },
      });
    });

    it('should create activity without optional parameters', async () => {
      const params: CreateActivityParams = {
        teamId: 'team123',
        userId: 'user123',
        activityType: 'member_joined' as activity_type,
      };

      (prisma.teamActivity.create as jest.Mock).mockResolvedValue({
        id: 'activity123',
        ...params,
      });

      await createTeamActivity(params);

      expect(prisma.teamActivity.create).toHaveBeenCalledWith({
        data: {
          teamId: 'team123',
          userId: 'user123',
          activityType: 'member_joined',
          entityType: undefined,
          entityId: undefined,
          metadata: undefined,
        },
      });
    });

    it('should handle database errors gracefully', async () => {
      const params: CreateActivityParams = {
        teamId: 'team123',
        userId: 'user123',
        activityType: 'team_created' as activity_type,
      };

      const mockError = new Error('Database error');
      (prisma.teamActivity.create as jest.Mock).mockRejectedValue(mockError);

      await createTeamActivity(params);

      expect(console.error).toHaveBeenCalledWith(
        'Failed to create team activity:',
        mockError
      );
    });

    it('should not throw error when database fails', async () => {
      const params: CreateActivityParams = {
        teamId: 'team123',
        userId: 'user123',
        activityType: 'team_created' as activity_type,
      };

      (prisma.teamActivity.create as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await expect(createTeamActivity(params)).resolves.not.toThrow();
    });
  });

  describe('getActivityDescription', () => {
    it('should return description for team_created activity', () => {
      const description = getActivityDescription(
        'team_created' as activity_type,
        'John Doe'
      );
      expect(description).toBe('John Doe created the team');
    });

    it('should return description for member_joined activity', () => {
      const description = getActivityDescription(
        'member_joined' as activity_type,
        'Jane Smith'
      );
      expect(description).toBe('Jane Smith joined the team');
    });

    it('should return description for member_left activity', () => {
      const description = getActivityDescription(
        'member_left' as activity_type,
        'Bob Johnson'
      );
      expect(description).toBe('Bob Johnson left the team');
    });

    it('should return description for job_shared with job title', () => {
      const description = getActivityDescription(
        'job_shared' as activity_type,
        'Alice Brown',
        { jobTitle: 'Senior Developer' }
      );
      expect(description).toBe('Alice Brown shared a job: Senior Developer');
    });

    it('should return description for job_shared without job title', () => {
      const description = getActivityDescription(
        'job_shared' as activity_type,
        'Alice Brown'
      );
      expect(description).toBe('Alice Brown shared a job: Untitled');
    });

    it('should return description for comment_added activity', () => {
      const description = getActivityDescription(
        'comment_added' as activity_type,
        'Charlie Davis'
      );
      expect(description).toBe('Charlie Davis commented on a shared job');
    });

    it('should return description for task_assigned with task title', () => {
      const description = getActivityDescription(
        'task_assigned' as activity_type,
        'Diana Evans',
        { taskTitle: 'Review PR' }
      );
      expect(description).toBe('Diana Evans assigned a task: Review PR');
    });

    it('should return description for task_assigned without task title', () => {
      const description = getActivityDescription(
        'task_assigned' as activity_type,
        'Diana Evans'
      );
      expect(description).toBe('Diana Evans assigned a task: Untitled');
    });

    it('should return description for task_completed with task title', () => {
      const description = getActivityDescription(
        'task_completed' as activity_type,
        'Frank Green',
        { taskTitle: 'Update Documentation' }
      );
      expect(description).toBe('Frank Green completed a task: Update Documentation');
    });

    it('should return description for feedback_given with feedback type', () => {
      const description = getActivityDescription(
        'feedback_given' as activity_type,
        'Grace Hill',
        { feedbackType: 'code review feedback' }
      );
      expect(description).toBe('Grace Hill provided code review feedback');
    });

    it('should return description for feedback_given without feedback type', () => {
      const description = getActivityDescription(
        'feedback_given' as activity_type,
        'Grace Hill'
      );
      expect(description).toBe('Grace Hill provided feedback');
    });

    it('should return description for milestone_reached with milestone', () => {
      const description = getActivityDescription(
        'milestone_reached' as activity_type,
        'Henry Irwin',
        { milestone: '100 Applications' }
      );
      expect(description).toBe('Henry Irwin reached a milestone: 100 Applications');
    });

    it('should return description for milestone_reached without milestone', () => {
      const description = getActivityDescription(
        'milestone_reached' as activity_type,
        'Henry Irwin'
      );
      expect(description).toBe('Henry Irwin reached a milestone: Achievement');
    });

    it('should return description for application_submitted with company', () => {
      const description = getActivityDescription(
        'application_submitted' as activity_type,
        'Ivy Jones',
        { company: 'TechCorp' }
      );
      expect(description).toBe('Ivy Jones submitted an application to TechCorp');
    });

    it('should return description for application_submitted without company', () => {
      const description = getActivityDescription(
        'application_submitted' as activity_type,
        'Ivy Jones'
      );
      expect(description).toBe('Ivy Jones submitted an application to a company');
    });

    it('should return description for interview_scheduled with company', () => {
      const description = getActivityDescription(
        'interview_scheduled' as activity_type,
        'Jack King',
        { company: 'StartupXYZ' }
      );
      expect(description).toBe('Jack King scheduled an interview with StartupXYZ');
    });

    it('should return description for interview_scheduled without company', () => {
      const description = getActivityDescription(
        'interview_scheduled' as activity_type,
        'Jack King'
      );
      expect(description).toBe('Jack King scheduled an interview with a company');
    });

    it('should return default description for unknown activity type', () => {
      const description = getActivityDescription(
        'unknown_activity' as activity_type,
        'Laura Miller'
      );
      expect(description).toBe('Laura Miller performed an action');
    });
  });
});
