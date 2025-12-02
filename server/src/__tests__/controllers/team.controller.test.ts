import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import {
  createTeam,
  getMyTeams,
  getTeamById,
} from '../../controllers/team.controller';
import { prisma } from '../../db';
import { sendErrorResponse } from '../../utils/errorResponse';
import * as validator from '../../validators/team.validator';
import * as teamActivityService from '../../services/teamActivity.service';

jest.mock('../../db', () => ({
  prisma: {
    team: {
      create: jest.fn(),
      findUnique: jest.fn(),
    },
    teamMember: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  },
}));

jest.mock('../../utils/errorResponse');
jest.mock('../../validators/team.validator');
jest.mock('../../services/teamActivity.service');

describe('Team Controller', () => {
  let mockRequest: Partial<AuthRequest>;
  let mockResponse: Partial<Response>;
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    mockRequest = {
      userId: 'user123',
      params: {},
      body: {},
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
    jest.clearAllMocks();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  describe('createTeam', () => {
    const mockTeamData = {
      name: 'Engineering Team',
      description: 'Software engineering team',
      type: 'job_search_group',
      maxMembers: 10,
    };

    beforeEach(() => {
      mockRequest.body = mockTeamData;
      (validator.validateTeam as jest.Mock).mockReturnValue([]);
    });

    it('should create team successfully with owner as member', async () => {
      const mockTeam = {
        id: 'team123',
        ...mockTeamData,
        ownerId: 'user123',
        owner: {
          userId: 'user123',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@example.com',
        },
      };

      const mockMember = {
        id: 'member123',
        teamId: 'team123',
        userId: 'user123',
        role: 'owner',
      };

      (prisma.team.create as jest.Mock).mockResolvedValue(mockTeam);
      (prisma.teamMember.create as jest.Mock).mockResolvedValue(mockMember);
      (teamActivityService.createTeamActivity as jest.Mock).mockResolvedValue(undefined);

      await createTeam(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.team.create).toHaveBeenCalledWith({
        data: {
          name: 'Engineering Team',
          description: 'Software engineering team',
          type: 'job_search_group',
          ownerId: 'user123',
          maxMembers: 10,
        },
        include: {
          owner: {
            select: {
              userId: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });

      expect(prisma.teamMember.create).toHaveBeenCalledWith({
        data: {
          teamId: 'team123',
          userId: 'user123',
          role: 'owner',
        },
      });

      expect(teamActivityService.createTeamActivity).toHaveBeenCalledWith({
        teamId: 'team123',
        userId: 'user123',
        activityType: 'team_created',
        entityType: 'team',
        entityId: 'team123',
        metadata: { teamName: 'Engineering Team' },
      });

      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(mockTeam);
    });

    it('should use default type if not provided', async () => {
      mockRequest.body = {
        name: 'My Team',
        description: 'Test team',
      };

      const mockTeam = {
        id: 'team123',
        name: 'My Team',
        description: 'Test team',
        type: 'job_search_group',
        ownerId: 'user123',
        owner: {
          userId: 'user123',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@example.com',
        },
      };

      (prisma.team.create as jest.Mock).mockResolvedValue(mockTeam);
      (prisma.teamMember.create as jest.Mock).mockResolvedValue({});
      (teamActivityService.createTeamActivity as jest.Mock).mockResolvedValue(undefined);

      await createTeam(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.team.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            type: 'job_search_group',
          }),
        })
      );
    });

    it('should return 400 for validation errors', async () => {
      const validationErrors = [{ field: 'name', message: 'Name is required' }];
      (validator.validateTeam as jest.Mock).mockReturnValue(validationErrors);

      await createTeam(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        400,
        'VALIDATION_ERROR',
        'Invalid input data',
        validationErrors
      );
      expect(prisma.team.create).not.toHaveBeenCalled();
    });

    it('should handle errors', async () => {
      (prisma.team.create as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await createTeam(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error creating team:',
        expect.any(Error)
      );
      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to create team'
      );
    });
  });

  describe('getMyTeams', () => {
    it('should get all teams for authenticated user', async () => {
      const mockMemberships = [
        {
          id: 'member1',
          userId: 'user123',
          role: 'owner',
          team: {
            id: 'team1',
            name: 'Team 1',
            owner: {
              userId: 'user123',
              firstName: 'John',
              lastName: 'Doe',
              email: 'john@example.com',
            },
            members: [{ id: 'member1' }, { id: 'member2' }],
          },
        },
        {
          id: 'member2',
          userId: 'user123',
          role: 'member',
          team: {
            id: 'team2',
            name: 'Team 2',
            owner: {
              userId: 'user456',
              firstName: 'Jane',
              lastName: 'Smith',
              email: 'jane@example.com',
            },
            members: [{ id: 'member2' }],
          },
        },
      ];

      (prisma.teamMember.findMany as jest.Mock).mockResolvedValue(mockMemberships);

      await getMyTeams(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.teamMember.findMany).toHaveBeenCalledWith({
        where: {
          userId: 'user123',
          isActive: true,
        },
        include: {
          team: {
            include: {
              owner: {
                select: {
                  userId: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
              members: {
                where: { isActive: true },
                select: { id: true },
              },
            },
          },
        },
        orderBy: {
          joinedAt: 'desc',
        },
      });

      const expectedTeams = [
        {
          ...mockMemberships[0].team,
          myRole: 'owner',
          memberCount: 2,
        },
        {
          ...mockMemberships[1].team,
          myRole: 'member',
          memberCount: 1,
        },
      ];

      expect(mockResponse.json).toHaveBeenCalledWith(expectedTeams);
    });

    it('should return empty array when user has no teams', async () => {
      (prisma.teamMember.findMany as jest.Mock).mockResolvedValue([]);

      await getMyTeams(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(mockResponse.json).toHaveBeenCalledWith([]);
    });

    it('should handle errors', async () => {
      (prisma.teamMember.findMany as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await getMyTeams(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error fetching teams:',
        expect.any(Error)
      );
      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to fetch teams'
      );
    });
  });

  describe('getTeamById', () => {
    const mockTeam = {
      id: 'team123',
      name: 'Engineering Team',
      owner: {
        userId: 'user123',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
      },
      members: [
        {
          id: 'member1',
          role: 'owner',
          user: {
            userId: 'user123',
            firstName: 'John',
            lastName: 'Doe',
          },
        },
      ],
    };

    beforeEach(() => {
      mockRequest.params = { teamId: 'team123' };
    });

    it('should get team by id with members', async () => {
      (prisma.team.findUnique as jest.Mock).mockResolvedValue(mockTeam);

      await getTeamById(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.team.findUnique).toHaveBeenCalledWith({
        where: { id: 'team123' },
        include: {
          owner: {
            select: {
              userId: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          members: {
            where: { isActive: true },
            include: {
              user: {
                select: {
                  userId: true,
                  firstName: true,
                  lastName: expect.any(Boolean),
                },
              },
            },
          },
        },
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockTeam);
    });

    it('should handle errors', async () => {
      (prisma.team.findUnique as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await getTeamById(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalled();
    });
  });
});
