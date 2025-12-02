import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import {
  createJobOpportunity,
  getJobOpportunity,
  getJobOpportunitiesByUserId,
  updateJobOpportunity,
  deleteJobOpportunity,
} from '../../controllers/jobOpportunity.controller';
import { prisma } from '../../db';
import { sendErrorResponse } from '../../utils/errorResponse';
import * as validator from '../../validators/jobOpportunity.validator';
import { Prisma } from '@prisma/client';

jest.mock('../../db', () => ({
  prisma: {
    jobOpportunity: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

jest.mock('../../utils/errorResponse');
jest.mock('../../validators/jobOpportunity.validator');

describe('JobOpportunity Controller', () => {
  let mockRequest: Partial<AuthRequest>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    mockRequest = {
      userId: 'user123',
      params: {},
      body: {},
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      send: jest.fn(),
    };
    jest.clearAllMocks();
  });

  describe('createJobOpportunity', () => {
    const mockJobData = {
      title: 'Software Engineer',
      company: 'Tech Corp',
      location: 'New York',
      description: 'Great opportunity',
    };

    beforeEach(() => {
      mockRequest.body = mockJobData;
      (validator.validateJobOpportunity as jest.Mock).mockReturnValue([]);
    });

    it('should create job opportunity successfully', async () => {
      const mockJob = { id: 'job123', ...mockJobData, userId: 'user123' };
      (prisma.jobOpportunity.create as jest.Mock).mockResolvedValue(mockJob);

      await createJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(validator.validateJobOpportunity).toHaveBeenCalledWith({
        ...mockJobData,
        userId: 'user123',
      });
      expect(prisma.jobOpportunity.create).toHaveBeenCalledWith({
        data: { ...mockJobData, userId: 'user123' },
      });
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(mockJob);
    });

    it('should return 400 for validation errors', async () => {
      const validationErrors = [{ field: 'title', message: 'Title is required' }];
      (validator.validateJobOpportunity as jest.Mock).mockReturnValue(validationErrors);

      await createJobOpportunity(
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
      expect(prisma.jobOpportunity.create).not.toHaveBeenCalled();
    });

    it('should handle Prisma P2003 error (user not found)', async () => {
      const prismaError = new Prisma.PrismaClientKnownRequestError(
        'Foreign key constraint failed',
        {
          code: 'P2003',
          clientVersion: '5.0.0',
        }
      );
      (prisma.jobOpportunity.create as jest.Mock).mockRejectedValue(prismaError);

      await createJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'User profile not found'
      );
    });

    it('should handle general errors', async () => {
      (prisma.jobOpportunity.create as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await createJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to create job opportunity'
      );
    });
  });

  describe('getJobOpportunity', () => {
    const mockJob = {
      id: 'job123',
      title: 'Software Engineer',
      userId: 'user123',
      jobContacts: [],
      applicationHistory: [],
    };

    beforeEach(() => {
      mockRequest.params = { id: 'job123' };
    });

    it('should get job opportunity by id with includes', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);

      await getJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.jobOpportunity.findUnique).toHaveBeenCalledWith({
        where: { id: 'job123' },
        include: {
          jobContacts: true,
          applicationHistory: {
            orderBy: { timestamp: 'desc' },
          },
        },
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockJob);
    });

    it('should return 404 when job not found', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(null);

      await getJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Job opportunity not found'
      );
    });

    it('should return 403 when user not authorized', async () => {
      const otherUserJob = { ...mockJob, userId: 'otherUser' };
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(otherUserJob);

      await getJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to access this job opportunity'
      );
    });

    it('should handle errors', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await getJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to fetch job opportunity'
      );
    });
  });

  describe('getJobOpportunitiesByUserId', () => {
    const mockJobs = [
      {
        id: 'job1',
        title: 'Software Engineer',
        userId: 'user123',
        jobContacts: [],
        applicationHistory: [],
      },
      {
        id: 'job2',
        title: 'Senior Developer',
        userId: 'user123',
        jobContacts: [],
        applicationHistory: [],
      },
    ];

    beforeEach(() => {
      mockRequest.params = { userId: 'user123' };
    });

    it('should get all job opportunities for authenticated user', async () => {
      (prisma.jobOpportunity.findMany as jest.Mock).mockResolvedValue(mockJobs);

      await getJobOpportunitiesByUserId(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.jobOpportunity.findMany).toHaveBeenCalledWith({
        where: { userId: 'user123' },
        orderBy: { createdAt: 'desc' },
        include: {
          jobContacts: true,
          applicationHistory: {
            orderBy: { timestamp: 'desc' },
            take: 1,
          },
        },
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockJobs);
    });

    it('should return 403 when requesting other user jobs', async () => {
      mockRequest.params = { userId: 'otherUser' };

      await getJobOpportunitiesByUserId(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to access these job opportunities'
      );
      expect(prisma.jobOpportunity.findMany).not.toHaveBeenCalled();
    });

    it('should handle errors', async () => {
      (prisma.jobOpportunity.findMany as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await getJobOpportunitiesByUserId(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to fetch job opportunities'
      );
    });

    it('should return empty array when user has no jobs', async () => {
      (prisma.jobOpportunity.findMany as jest.Mock).mockResolvedValue([]);

      await getJobOpportunitiesByUserId(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(mockResponse.json).toHaveBeenCalledWith([]);
    });
  });

  describe('updateJobOpportunity', () => {
    const mockJob = {
      id: 'job123',
      title: 'Software Engineer',
      userId: 'user123',
    };

    beforeEach(() => {
      mockRequest.params = { id: 'job123' };
      mockRequest.body = { title: 'Senior Software Engineer', location: 'Remote' };
      (validator.validateJobOpportunityUpdate as jest.Mock).mockReturnValue([]);
    });

    it('should update job opportunity successfully', async () => {
      const updatedJob = { ...mockJob, title: 'Senior Software Engineer' };
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (prisma.jobOpportunity.update as jest.Mock).mockResolvedValue(updatedJob);

      await updateJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.jobOpportunity.update).toHaveBeenCalledWith({
        where: { id: 'job123' },
        data: mockRequest.body,
      });
      expect(mockResponse.json).toHaveBeenCalledWith(updatedJob);
    });

    it('should return 404 when job not found', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(null);

      await updateJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Job opportunity not found'
      );
      expect(prisma.jobOpportunity.update).not.toHaveBeenCalled();
    });

    it('should return 403 when user not authorized', async () => {
      const otherUserJob = { ...mockJob, userId: 'otherUser' };
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(otherUserJob);

      await updateJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to update this job opportunity'
      );
      expect(prisma.jobOpportunity.update).not.toHaveBeenCalled();
    });

    it('should return 400 for validation errors', async () => {
      const validationErrors = [{ field: 'title', message: 'Title too long' }];
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (validator.validateJobOpportunityUpdate as jest.Mock).mockReturnValue(validationErrors);

      await updateJobOpportunity(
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
      expect(prisma.jobOpportunity.update).not.toHaveBeenCalled();
    });

    it('should handle errors', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (prisma.jobOpportunity.update as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await updateJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to update job opportunity'
      );
    });
  });

  describe('deleteJobOpportunity', () => {
    const mockJob = {
      id: 'job123',
      title: 'Software Engineer',
      userId: 'user123',
    };

    beforeEach(() => {
      mockRequest.params = { id: 'job123' };
    });

    it('should delete job opportunity successfully', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (prisma.jobOpportunity.delete as jest.Mock).mockResolvedValue(mockJob);

      await deleteJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.jobOpportunity.delete).toHaveBeenCalledWith({
        where: { id: 'job123' },
      });
      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();
    });

    it('should return 404 when job not found', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(null);

      await deleteJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Job opportunity not found'
      );
      expect(prisma.jobOpportunity.delete).not.toHaveBeenCalled();
    });

    it('should return 403 when user not authorized', async () => {
      const otherUserJob = { ...mockJob, userId: 'otherUser' };
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(otherUserJob);

      await deleteJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to delete this job opportunity'
      );
      expect(prisma.jobOpportunity.delete).not.toHaveBeenCalled();
    });

    it('should handle errors', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (prisma.jobOpportunity.delete as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await deleteJobOpportunity(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to delete job opportunity'
      );
    });
  });
});
