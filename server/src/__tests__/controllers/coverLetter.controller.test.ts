import { Request, Response } from 'express';
import {
  createCoverLetter,
  getCoverLetter,
  getCoverLettersByUserId,
  getCoverLettersByJobId,
  updateCoverLetter,
  deleteCoverLetter,
} from '../../controllers/coverLetter.controller';
import { prisma } from '../../db';
import { sendErrorResponse } from '../../utils/errorResponse';

jest.mock('../../db');
jest.mock('../../utils/errorResponse');

describe('CoverLetter Controller', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    mockRequest = {
      params: {},
      body: {},
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      send: jest.fn(),
    };
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
    jest.clearAllMocks();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  describe('createCoverLetter', () => {
    const mockCoverLetterData = {
      userId: 'user123',
      jobId: 'job123',
      title: 'Software Engineer Cover Letter',
      content: 'Dear Hiring Manager...',
      tone: 'professional',
      culture: 'corporate',
    };

    beforeEach(() => {
      mockRequest.body = mockCoverLetterData;
    });

    it('should create cover letter successfully', async () => {
      const mockCoverLetter = { id: 'cover123', ...mockCoverLetterData };

      (prisma.cover_letters.create as jest.Mock).mockResolvedValue(mockCoverLetter);

      await createCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(prisma.cover_letters.create).toHaveBeenCalledWith({
        data: {
          user_id: 'user123',
          job_id: 'job123',
          title: 'Software Engineer Cover Letter',
          content: 'Dear Hiring Manager...',
          tone: 'professional',
          culture: 'corporate',
        },
      });
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockCoverLetter,
      });
    });

    it('should handle null jobId, tone, and culture', async () => {
      mockRequest.body = {
        userId: 'user123',
        title: 'Generic Cover Letter',
        content: 'Content here',
      };

      const mockCoverLetter = { id: 'cover123', user_id: 'user123' };

      (prisma.cover_letters.create as jest.Mock).mockResolvedValue(mockCoverLetter);

      await createCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(prisma.cover_letters.create).toHaveBeenCalledWith({
        data: {
          user_id: 'user123',
          job_id: null,
          title: 'Generic Cover Letter',
          content: 'Content here',
          tone: null,
          culture: null,
        },
      });
    });

    it('should return 400 when userId is missing', async () => {
      delete mockRequest.body.userId;

      await createCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        400,
        'VALIDATION_ERROR',
        'User ID is required',
        [{ field: 'userId', message: 'User ID is required' }]
      );
    });

    it('should return 400 when title is missing', async () => {
      delete mockRequest.body.title;

      await createCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        400,
        'VALIDATION_ERROR',
        'Title is required',
        [{ field: 'title', message: 'Title is required' }]
      );
    });

    it('should return 400 when content is missing', async () => {
      delete mockRequest.body.content;

      await createCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        400,
        'VALIDATION_ERROR',
        'Content is required',
        [{ field: 'content', message: 'Content is required' }]
      );
    });

    it('should handle errors', async () => {
      (prisma.cover_letters.create as jest.Mock).mockRejectedValue(new Error('DB error'));

      await createCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[Create Cover Letter Error]',
        expect.any(Error)
      );
      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to create cover letter'
      );
    });
  });

  describe('getCoverLetter', () => {
    beforeEach(() => {
      mockRequest.params = { id: 'cover123' };
    });

    it('should get cover letter by id with job opportunity', async () => {
      const mockCoverLetter = {
        id: 'cover123',
        title: 'My Cover Letter',
        job_opportunity: { id: 'job123', title: 'Software Engineer' },
      };

      (prisma.cover_letters.findUnique as jest.Mock).mockResolvedValue(mockCoverLetter);

      await getCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(prisma.cover_letters.findUnique).toHaveBeenCalledWith({
        where: { id: 'cover123' },
        include: { job_opportunity: true },
      });
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockCoverLetter,
      });
    });

    it('should return 404 when cover letter not found', async () => {
      (prisma.cover_letters.findUnique as jest.Mock).mockResolvedValue(null);

      await getCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Cover letter not found'
      );
    });

    it('should handle errors', async () => {
      (prisma.cover_letters.findUnique as jest.Mock).mockRejectedValue(new Error('DB error'));

      await getCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to retrieve cover letter'
      );
    });
  });

  describe('getCoverLettersByUserId', () => {
    beforeEach(() => {
      mockRequest.params = { userId: 'user123' };
    });

    it('should get all cover letters for a user', async () => {
      const mockCoverLetters = [
        { id: 'cover1', title: 'Letter 1', job_opportunity: { id: 'job1', title: 'Job 1' } },
        { id: 'cover2', title: 'Letter 2', job_opportunity: { id: 'job2', title: 'Job 2' } },
      ];

      (prisma.cover_letters.findMany as jest.Mock).mockResolvedValue(mockCoverLetters);

      await getCoverLettersByUserId(mockRequest as Request, mockResponse as Response);

      expect(prisma.cover_letters.findMany).toHaveBeenCalledWith({
        where: { user_id: 'user123' },
        include: {
          job_opportunity: {
            select: {
              id: true,
              title: true,
              company: true,
            },
          },
        },
        orderBy: { created_at: 'desc' },
      });
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockCoverLetters,
      });
    });

    it('should handle errors', async () => {
      (prisma.cover_letters.findMany as jest.Mock).mockRejectedValue(new Error('DB error'));

      await getCoverLettersByUserId(mockRequest as Request, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Failed to retrieve cover letters'
      );
    });
  });

  describe('getCoverLettersByJobId', () => {
    beforeEach(() => {
      mockRequest.params = { jobId: 'job123' };
    });

    it('should get all cover letters for a job', async () => {
      const mockCoverLetters = [
        { id: 'cover1', title: 'Letter 1', job_id: 'job123' },
        { id: 'cover2', title: 'Letter 2', job_id: 'job123' },
      ];

      (prisma.cover_letters.findMany as jest.Mock).mockResolvedValue(mockCoverLetters);

      await getCoverLettersByJobId(mockRequest as Request, mockResponse as Response);

      expect(prisma.cover_letters.findMany).toHaveBeenCalledWith({
        where: { job_id: 'job123' },
        orderBy: { created_at: 'desc' },
      });
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockCoverLetters,
      });
    });
  });

  describe('updateCoverLetter', () => {
    const mockCoverLetter = {
      id: 'cover123',
      title: 'Original Title',
      content: 'Original Content',
      tone: 'professional',
      culture: 'corporate',
    };

    beforeEach(() => {
      mockRequest.params = { id: 'cover123' };
      mockRequest.body = {
        title: 'Updated Title',
        content: 'Updated Content',
        tone: 'casual',
        culture: 'startup',
      };
    });

    it('should update cover letter successfully', async () => {
      const updatedCoverLetter = { ...mockCoverLetter, ...mockRequest.body };

      (prisma.cover_letters.findUnique as jest.Mock).mockResolvedValue(mockCoverLetter);
      (prisma.cover_letters.update as jest.Mock).mockResolvedValue(updatedCoverLetter);

      await updateCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(prisma.cover_letters.update).toHaveBeenCalledWith({
        where: { id: 'cover123' },
        data: {
          title: 'Updated Title',
          content: 'Updated Content',
          tone: 'casual',
          culture: 'startup',
        },
      });
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: updatedCoverLetter,
      });
    });

    it('should preserve original values when fields not provided', async () => {
      mockRequest.body = { title: 'New Title' };

      (prisma.cover_letters.findUnique as jest.Mock).mockResolvedValue(mockCoverLetter);
      (prisma.cover_letters.update as jest.Mock).mockResolvedValue(mockCoverLetter);

      await updateCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(prisma.cover_letters.update).toHaveBeenCalledWith({
        where: { id: 'cover123' },
        data: {
          title: 'New Title',
          content: 'Original Content',
          tone: 'professional',
          culture: 'corporate',
        },
      });
    });

    it('should return 404 when cover letter not found', async () => {
      (prisma.cover_letters.findUnique as jest.Mock).mockResolvedValue(null);

      await updateCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Cover letter not found'
      );
    });
  });

  describe('deleteCoverLetter', () => {
    beforeEach(() => {
      mockRequest.params = { id: 'cover123' };
    });

    it('should delete cover letter successfully', async () => {
      const mockCoverLetter = { id: 'cover123', title: 'Letter' };

      (prisma.cover_letters.findUnique as jest.Mock).mockResolvedValue(mockCoverLetter);
      (prisma.cover_letters.delete as jest.Mock).mockResolvedValue(mockCoverLetter);

      await deleteCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(prisma.cover_letters.delete).toHaveBeenCalledWith({ where: { id: 'cover123' } });
      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();
    });

    it('should return 404 when cover letter not found', async () => {
      (prisma.cover_letters.findUnique as jest.Mock).mockResolvedValue(null);

      await deleteCoverLetter(mockRequest as Request, mockResponse as Response);

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        404,
        'NOT_FOUND',
        'Cover letter not found'
      );
    });
  });
});
