import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import {
  createJobContact,
  getJobContact,
  getJobContactsByJobId,
  updateJobContact,
  deleteJobContact,
} from '../../controllers/jobContact.controller';
import { prisma } from '../../db';
import { sendErrorResponse } from '../../utils/errorResponse';
import * as validator from '../../validators/jobContact.validator';
import { Prisma } from '@prisma/client';

jest.mock('../../db');
jest.mock('../../utils/errorResponse');
jest.mock('../../validators/jobContact.validator');

describe('JobContact Controller', () => {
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

  describe('createJobContact', () => {
    const mockContactData = {
      jobId: 'job123',
      name: 'John Recruiter',
      email: 'john@company.com',
      phone: '555-0100',
      role: 'HR Manager',
    };

    beforeEach(() => {
      mockRequest.body = mockContactData;
      (validator.validateJobContact as jest.Mock).mockReturnValue([]);
    });

    it('should create job contact successfully', async () => {
      const mockJob = { id: 'job123', userId: 'user123' };
      const mockContact = { id: 'contact123', ...mockContactData };

      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (prisma.jobContact.create as jest.Mock).mockResolvedValue(mockContact);

      await createJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(prisma.jobContact.create).toHaveBeenCalledWith({ data: mockContactData });
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(mockContact);
    });

    it('should return 404 when job not found', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(null);

      await createJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Job opportunity not found'
      );
    });

    it('should return 403 when user not authorized', async () => {
      const otherUserJob = { id: 'job123', userId: 'otherUser' };
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(otherUserJob);

      await createJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to add contacts to this job'
      );
    });

    it('should return 400 for validation errors', async () => {
      const mockJob = { id: 'job123', userId: 'user123' };
      const validationErrors = [{ field: 'name', message: 'Name is required' }];

      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (validator.validateJobContact as jest.Mock).mockReturnValue(validationErrors);

      await createJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        400,
        'VALIDATION_ERROR',
        'Invalid input data',
        validationErrors
      );
    });

    it('should handle Prisma P2003 error', async () => {
      const mockJob = { id: 'job123', userId: 'user123' };
      const prismaError = new Prisma.PrismaClientKnownRequestError('Foreign key failed', {
        code: 'P2003',
        clientVersion: '5.0.0',
      });

      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (prisma.jobContact.create as jest.Mock).mockRejectedValue(prismaError);

      await createJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Job opportunity not found'
      );
    });

    it('should handle general errors', async () => {
      const mockJob = { id: 'job123', userId: 'user123' };

      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (prisma.jobContact.create as jest.Mock).mockRejectedValue(new Error('Database error'));

      await createJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to create job contact'
      );
    });
  });

  describe('getJobContact', () => {
    const mockContact = {
      id: 'contact123',
      name: 'John Recruiter',
      jobOpportunity: { id: 'job123', userId: 'user123' },
    };

    beforeEach(() => {
      mockRequest.params = { id: 'contact123' };
    });

    it('should get job contact by id', async () => {
      (prisma.jobContact.findUnique as jest.Mock).mockResolvedValue(mockContact);

      await getJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(prisma.jobContact.findUnique).toHaveBeenCalledWith({
        where: { id: 'contact123' },
        include: { jobOpportunity: true },
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockContact);
    });

    it('should return 404 when contact not found', async () => {
      (prisma.jobContact.findUnique as jest.Mock).mockResolvedValue(null);

      await getJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Job contact not found'
      );
    });

    it('should return 403 when user not authorized', async () => {
      const unauthorizedContact = {
        ...mockContact,
        jobOpportunity: { id: 'job123', userId: 'otherUser' },
      };

      (prisma.jobContact.findUnique as jest.Mock).mockResolvedValue(unauthorizedContact);

      await getJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to access this job contact'
      );
    });
  });

  describe('getJobContactsByJobId', () => {
    const mockContacts = [
      { id: 'contact1', name: 'John Recruiter', jobId: 'job123' },
      { id: 'contact2', name: 'Jane HR', jobId: 'job123' },
    ];

    beforeEach(() => {
      mockRequest.params = { jobId: 'job123' };
    });

    it('should get all contacts for a job', async () => {
      const mockJob = { id: 'job123', userId: 'user123' };

      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);
      (prisma.jobContact.findMany as jest.Mock).mockResolvedValue(mockContacts);

      await getJobContactsByJobId(mockRequest as AuthRequest, mockResponse as Response);

      expect(prisma.jobContact.findMany).toHaveBeenCalledWith({
        where: { jobId: 'job123' },
        orderBy: { created_at: 'asc' },
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockContacts);
    });

    it('should return 404 when job not found', async () => {
      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(null);

      await getJobContactsByJobId(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Job opportunity not found'
      );
    });

    it('should return 403 when user not authorized', async () => {
      const mockJob = { id: 'job123', userId: 'otherUser' };

      (prisma.jobOpportunity.findUnique as jest.Mock).mockResolvedValue(mockJob);

      await getJobContactsByJobId(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to access these contacts'
      );
    });
  });

  describe('updateJobContact', () => {
    const mockContact = {
      id: 'contact123',
      name: 'John Recruiter',
      jobOpportunity: { id: 'job123', userId: 'user123' },
    };

    beforeEach(() => {
      mockRequest.params = { id: 'contact123' };
      mockRequest.body = { name: 'John Updated', role: 'Senior HR' };
      (validator.validateJobContactUpdate as jest.Mock).mockReturnValue([]);
    });

    it('should update job contact successfully', async () => {
      const updatedContact = { ...mockContact, name: 'John Updated' };

      (prisma.jobContact.findUnique as jest.Mock).mockResolvedValue(mockContact);
      (prisma.jobContact.update as jest.Mock).mockResolvedValue(updatedContact);

      await updateJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(prisma.jobContact.update).toHaveBeenCalledWith({
        where: { id: 'contact123' },
        data: mockRequest.body,
      });
      expect(mockResponse.json).toHaveBeenCalledWith(updatedContact);
    });

    it('should return 404 when contact not found', async () => {
      (prisma.jobContact.findUnique as jest.Mock).mockResolvedValue(null);

      await updateJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Job contact not found'
      );
    });

    it('should return 403 when user not authorized', async () => {
      const unauthorizedContact = {
        ...mockContact,
        jobOpportunity: { id: 'job123', userId: 'otherUser' },
      };

      (prisma.jobContact.findUnique as jest.Mock).mockResolvedValue(unauthorizedContact);

      await updateJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to update this job contact'
      );
    });

    it('should return 400 for validation errors', async () => {
      const validationErrors = [{ field: 'email', message: 'Invalid email' }];

      (prisma.jobContact.findUnique as jest.Mock).mockResolvedValue(mockContact);
      (validator.validateJobContactUpdate as jest.Mock).mockReturnValue(validationErrors);

      await updateJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        400,
        'VALIDATION_ERROR',
        'Invalid input data',
        validationErrors
      );
    });
  });

  describe('deleteJobContact', () => {
    const mockContact = {
      id: 'contact123',
      name: 'John Recruiter',
      jobOpportunity: { id: 'job123', userId: 'user123' },
    };

    beforeEach(() => {
      mockRequest.params = { id: 'contact123' };
    });

    it('should delete job contact successfully', async () => {
      (prisma.jobContact.findUnique as jest.Mock).mockResolvedValue(mockContact);
      (prisma.jobContact.delete as jest.Mock).mockResolvedValue(mockContact);

      await deleteJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(prisma.jobContact.delete).toHaveBeenCalledWith({ where: { id: 'contact123' } });
      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();
    });

    it('should return 404 when contact not found', async () => {
      (prisma.jobContact.findUnique as jest.Mock).mockResolvedValue(null);

      await deleteJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Job contact not found'
      );
    });

    it('should return 403 when user not authorized', async () => {
      const unauthorizedContact = {
        ...mockContact,
        jobOpportunity: { id: 'job123', userId: 'otherUser' },
      };

      (prisma.jobContact.findUnique as jest.Mock).mockResolvedValue(unauthorizedContact);

      await deleteJobContact(mockRequest as AuthRequest, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        403,
        'FORBIDDEN',
        'Not authorized to delete this job contact'
      );
    });
  });
});
