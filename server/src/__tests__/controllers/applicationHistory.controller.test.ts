import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import {
  createApplicationHistory,
  getApplicationHistory,
  getApplicationHistoryByJobId,
  updateApplicationHistory,
  deleteApplicationHistory,
} from '../../controllers/applicationHistory.controller';
import { prisma } from '../../db';
import { sendErrorResponse } from '../../utils/errorResponse';
import * as validator from '../../validators/applicationHistory.validator';
import { Prisma } from '@prisma/client';

jest.mock('../../db', () => ({
  prisma: {
    applicationHistory: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    jobOpportunity: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

jest.mock('../../utils/errorResponse');
jest.mock('../../validators/applicationHistory.validator');

describe('ApplicationHistory Controller', () => {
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

  describe('createApplicationHistory', () => {
    const mockJob = {
      id: 'job123',
      userId: 'user123',
      title: 'Software Engineer',
    };

    const mockHistoryData = {
      jobId: 'job123',
      status: 'applied',
      notes: 'Applied for position',
    };

    beforeEach(() => {
      mockRequest.body = mockHistoryData;
      (validator.validateApplicationHistory as jest.Mock).mockReturnValue([]);
    });

    it('should create application history successfully', async () => {
      const mockHistory = { id: 'history123', ...mockHistoryData };

      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (prisma.applicationHistory.create as jest.Mock).mockResolvedValue(mockHistory);
      (prisma.jobOpportunity.update as jest.Mock).mockResolvedValue(mockJob);

      await createApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.jobOpportunity.findUnique).toHaveBeenCalledWith({
        where: { id: 'job123' },
      });
      expect(prisma.applicationHistory.create).toHaveBeenCalledWith({
        data: mockHistoryData,
      });
      expect(prisma.jobOpportunity.update).toHaveBeenCalledWith({
        where: { id: 'job123' },
        data: { currentStatus: 'applied' },
      });
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(mockHistory);
    });

    it('should return 404 when job opportunity not found', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(null);

      await createApplicationHistory(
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

      await createApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to add history to this job'
      );
    });

    it('should return 400 for validation errors', async () => {
      const validationErrors = [{ field: 'status', message: 'Status is required' }];
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (validator.validateApplicationHistory as jest.Mock).mockReturnValue(validationErrors);

      await createApplicationHistory(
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
    });

    it('should handle Prisma P2003 error', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      const prismaError = new Prisma.PrismaClientKnownRequestError('Foreign key constraint failed', {
        code: 'P2003',
        clientVersion: '5.0.0',
      });
      (prisma.applicationHistory.create as jest.Mock).mockRejectedValue(prismaError);

      await createApplicationHistory(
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

    it('should handle general errors', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (prisma.applicationHistory.create as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await createApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to create application history'
      );
    });
  });

  describe('getApplicationHistory', () => {
    const mockHistory = {
      id: 'history123',
      jobId: 'job123',
      status: 'applied',
      jobOpportunity: {
        id: 'job123',
        userId: 'user123',
      },
    };

    beforeEach(() => {
      mockRequest.params = { id: 'history123' };
    });

    it('should get application history by id', async () => {
      (prisma.applicationHistory.findUnique as jest.Mock).mockResolvedValue(mockHistory);

      await getApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.applicationHistory.findUnique).toHaveBeenCalledWith({
        where: { id: 'history123' },
        include: { jobOpportunity: true },
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockHistory);
    });

    it('should return 404 when history not found', async () => {
      (prisma.applicationHistory.findUnique as jest.Mock).mockResolvedValue(null);

      await getApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Application history not found'
      );
    });

    it('should return 403 when user not authorized', async () => {
      const unauthorizedHistory = {
        ...mockHistory,
        jobOpportunity: { id: 'job123', userId: 'otherUser' },
      };
      (prisma.applicationHistory.findUnique as jest.Mock).mockResolvedValue(unauthorizedHistory);

      await getApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to access this application history'
      );
    });

    it('should handle errors', async () => {
      (prisma.applicationHistory.findUnique as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await getApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to fetch application history'
      );
    });
  });

  describe('getApplicationHistoryByJobId', () => {
    const mockJob = { id: 'job123', userId: 'user123' };
    const mockHistories = [
      { id: 'history1', jobId: 'job123', status: 'applied' },
      { id: 'history2', jobId: 'job123', status: 'interview' },
    ];

    beforeEach(() => {
      mockRequest.params = { jobId: 'job123' };
    });

    it('should get application histories by job id', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (prisma.applicationHistory.findMany as jest.Mock).mockResolvedValue(mockHistories);

      await getApplicationHistoryByJobId(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.applicationHistory.findMany).toHaveBeenCalledWith({
        where: { jobId: 'job123' },
        orderBy: { timestamp: 'desc' },
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockHistories);
    });

    it('should return 404 when job not found', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(null);

      await getApplicationHistoryByJobId(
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

      await getApplicationHistoryByJobId(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to access this application history'
      );
    });
  });

  describe('updateApplicationHistory', () => {
    const mockHistory = {
      id: 'history123',
      jobId: 'job123',
      status: 'applied',
      jobOpportunity: { id: 'job123', userId: 'user123' },
    };

    beforeEach(() => {
      mockRequest.params = { id: 'history123' };
      mockRequest.body = { status: 'interview', notes: 'Updated notes' };
      (validator.validateApplicationHistoryUpdate as jest.Mock).mockReturnValue([]);
    });

    it('should update application history successfully', async () => {
      const updatedHistory = { ...mockHistory, status: 'interview' };
      (prisma.applicationHistory.findUnique as jest.Mock).mockResolvedValue(mockHistory);
      (prisma.applicationHistory.update as jest.Mock).mockResolvedValue(updatedHistory);

      await updateApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.applicationHistory.update).toHaveBeenCalledWith({
        where: { id: 'history123' },
        data: mockRequest.body,
      });
      expect(mockResponse.json).toHaveBeenCalledWith(updatedHistory);
    });

    it('should return 404 when history not found', async () => {
      (prisma.applicationHistory.findUnique as jest.Mock).mockResolvedValue(null);

      await updateApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Application history not found'
      );
    });

    it('should return 403 when user not authorized', async () => {
      const unauthorizedHistory = {
        ...mockHistory,
        jobOpportunity: { id: 'job123', userId: 'otherUser' },
      };
      (prisma.applicationHistory.findUnique as jest.Mock).mockResolvedValue(unauthorizedHistory);

      await updateApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to update this application history'
      );
    });

    it('should return 400 for validation errors', async () => {
      const validationErrors = [{ field: 'status', message: 'Invalid status' }];
      (prisma.applicationHistory.findUnique as jest.Mock).mockResolvedValue(mockHistory);
      (validator.validateApplicationHistoryUpdate as jest.Mock).mockReturnValue(validationErrors);

      await updateApplicationHistory(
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
    });
  });

  describe('deleteApplicationHistory', () => {
    const mockHistory = {
      id: 'history123',
      jobId: 'job123',
      status: 'applied',
      jobOpportunity: { id: 'job123', userId: 'user123' },
    };

    beforeEach(() => {
      mockRequest.params = { id: 'history123' };
    });

    it('should delete application history successfully', async () => {
      (prisma.applicationHistory.findUnique as jest.Mock).mockResolvedValue(mockHistory);
      (prisma.applicationHistory.delete as jest.Mock).mockResolvedValue(mockHistory);

      await deleteApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(prisma.applicationHistory.delete).toHaveBeenCalledWith({
        where: { id: 'history123' },
      });
      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();
    });

    it('should return 404 when history not found', async () => {
      (prisma.applicationHistory.findUnique as jest.Mock).mockResolvedValue(null);

      await deleteApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Application history not found'
      );
    });

    it('should return 403 when user not authorized', async () => {
      const unauthorizedHistory = {
        ...mockHistory,
        jobOpportunity: { id: 'job123', userId: 'otherUser' },
      };
      (prisma.applicationHistory.findUnique as jest.Mock).mockResolvedValue(unauthorizedHistory);

      await deleteApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to delete this application history'
      );
    });

    it('should handle errors', async () => {
      (prisma.applicationHistory.findUnique as jest.Mock).mockResolvedValue(mockHistory);
      (prisma.applicationHistory.delete as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      await deleteApplicationHistory(
        mockRequest as AuthRequest,
        mockResponse as Response
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to delete application history'
      );
    });
  });
});
