import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import {
  checkTeamMembership,
  checkTeamPermission,
  checkTeamOwnership,
  checkMentorOrCoachRole,
} from '../../middleware/teamAuth.middleware';
import { sendErrorResponse } from '../../utils/errorResponse';
import { prisma } from '../../db';

jest.mock('../../utils/errorResponse');
jest.mock('../../db', () => ({
  prisma: {
    teamMember: {
      findFirst: jest.fn(),
    },
    team: {
      findUnique: jest.fn(),
    },
  },
}));

describe('Team Auth Middleware', () => {
  let mockRequest: Partial<AuthRequest>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockRequest = {
      userId: 'user123',
      params: { teamId: 'team123' },
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    mockNext = jest.fn();
    jest.clearAllMocks();
  });

  describe('checkTeamMembership', () => {
    it('should allow access for active team member', async () => {
      const mockMembership = {
        teamId: 'team123',
        userId: 'user123',
        isActive: true,
        role: 'member',
        team: {
          id: 'team123',
          isActive: true,
        },
      };

      (prisma.teamMember.findFirst as jest.Mock).mockResolvedValue(mockMembership);

      await checkTeamMembership(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(prisma.teamMember.findFirst).toHaveBeenCalledWith({
        where: {
          teamId: 'team123',
          userId: 'user123',
          isActive: true,
        },
        include: {
          team: true,
        },
      });
      expect((mockRequest as any).teamMembership).toEqual(mockMembership);
      expect(mockNext).toHaveBeenCalled();
      expect(sendErrorResponse).not.toHaveBeenCalled();
    });

    it('should return 400 when teamId is missing', async () => {
      mockRequest.params = {};

      await checkTeamMembership(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        400,
        'VALIDATION_ERROR',
        'Team ID is required'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 403 when user is not a team member', async () => {
      (prisma.teamMember.findFirst as jest.Mock).mockResolvedValue(null);

      await checkTeamMembership(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'You are not a member of this team'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 403 when team is inactive', async () => {
      const mockMembership = {
        teamId: 'team123',
        userId: 'user123',
        isActive: true,
        role: 'member',
        team: {
          id: 'team123',
          isActive: false,
        },
      };

      (prisma.teamMember.findFirst as jest.Mock).mockResolvedValue(mockMembership);

      await checkTeamMembership(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'This team is inactive'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 500 on database error', async () => {
      (prisma.teamMember.findFirst as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await checkTeamMembership(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to verify team membership'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('checkTeamOwnership', () => {
    it('should allow access for team owner', async () => {
      const mockTeam = {
        id: 'team123',
        ownerId: 'user123',
        isActive: true,
      };

      (prisma.team.findUnique as jest.Mock).mockResolvedValue(mockTeam);

      await checkTeamOwnership(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(prisma.team.findUnique).toHaveBeenCalledWith({
        where: { id: 'team123' },
      });
      expect(mockNext).toHaveBeenCalled();
      expect(sendErrorResponse).not.toHaveBeenCalled();
    });

    it('should return 404 when team is not found', async () => {
      (prisma.team.findUnique as jest.Mock).mockResolvedValue(null);

      await checkTeamOwnership(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Team not found'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 403 when user is not the owner', async () => {
      const mockTeam = {
        id: 'team123',
        ownerId: 'otherUser',
        isActive: true,
      };

      (prisma.team.findUnique as jest.Mock).mockResolvedValue(mockTeam);

      await checkTeamOwnership(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Only the team owner can perform this action'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 500 on database error', async () => {
      (prisma.team.findUnique as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await checkTeamOwnership(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to verify team ownership'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('checkMentorOrCoachRole', () => {
    it('should allow access for owner role', async () => {
      (mockRequest as any).teamMembership = {
        role: 'owner',
      };

      await checkMentorOrCoachRole(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalled();
      expect(sendErrorResponse).not.toHaveBeenCalled();
    });

    it('should allow access for mentor role', async () => {
      (mockRequest as any).teamMembership = {
        role: 'mentor',
      };

      await checkMentorOrCoachRole(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalled();
      expect(sendErrorResponse).not.toHaveBeenCalled();
    });

    it('should allow access for coach role', async () => {
      (mockRequest as any).teamMembership = {
        role: 'coach',
      };

      await checkMentorOrCoachRole(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalled();
      expect(sendErrorResponse).not.toHaveBeenCalled();
    });

    it('should deny access for member role', async () => {
      (mockRequest as any).teamMembership = {
        role: 'member',
      };

      await checkMentorOrCoachRole(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'This action requires mentor or coach role'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 403 when team membership is not verified', async () => {
      (mockRequest as any).teamMembership = undefined;

      await checkMentorOrCoachRole(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Team membership not verified'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 500 on unexpected error', async () => {
      (mockRequest as any).teamMembership = {
        get role() {
          throw new Error('Unexpected error');
        },
      };

      await checkMentorOrCoachRole(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to verify role'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });
  });
});
