import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authMiddleware, AuthRequest } from '../../middleware/auth.middleware';
import { sendErrorResponse } from '../../utils/errorResponse';

jest.mock('jsonwebtoken');
jest.mock('../../utils/errorResponse');

describe('Auth Middleware', () => {
  let mockRequest: Partial<AuthRequest>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

  beforeEach(() => {
    mockRequest = {
      cookies: {},
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    mockNext = jest.fn();
    jest.clearAllMocks();
  });

  describe('authMiddleware', () => {
    it('should call next() with valid token', () => {
      const validToken = 'valid.jwt.token';
      const decodedToken = { uid: 'user123' };

      mockRequest.cookies = { session: validToken };
      (jwt.verify as jest.Mock).mockReturnValue(decodedToken);

      authMiddleware(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(jwt.verify).toHaveBeenCalledWith(validToken, JWT_SECRET);
      expect(mockRequest.userId).toBe('user123');
      expect(mockNext).toHaveBeenCalled();
      expect(sendErrorResponse).not.toHaveBeenCalled();
    });

    it('should return 401 when token is missing', () => {
      mockRequest.cookies = {};

      authMiddleware(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        401,
        'UNAUTHORIZED',
        'Authentication required'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when token is invalid', () => {
      const invalidToken = 'invalid.token';
      mockRequest.cookies = { session: invalidToken };

      const jwtError = new jwt.JsonWebTokenError('jwt malformed');
      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw jwtError;
      });

      authMiddleware(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        401,
        'UNAUTHORIZED',
        'Invalid or expired session'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when token is expired', () => {
      const expiredToken = 'expired.token';
      mockRequest.cookies = { session: expiredToken };

      const jwtError = new jwt.TokenExpiredError('jwt expired', new Date());
      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw jwtError;
      });

      authMiddleware(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        401,
        'UNAUTHORIZED',
        'Invalid or expired session'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 500 for unexpected errors', () => {
      const validToken = 'valid.token';
      mockRequest.cookies = { session: validToken };

      const unexpectedError = new Error('Unexpected error');
      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw unexpectedError;
      });

      authMiddleware(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(sendErrorResponse).toHaveBeenCalledWith(
        mockResponse,
        500,
        'INTERNAL_ERROR',
        'Authentication verification failed'
      );
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should attach userId to request object', () => {
      const validToken = 'valid.jwt.token';
      const userId = 'test-user-id-123';
      const decodedToken = { uid: userId };

      mockRequest.cookies = { session: validToken };
      (jwt.verify as jest.Mock).mockReturnValue(decodedToken);

      authMiddleware(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(mockRequest.userId).toBe(userId);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should not call next() when authentication fails', () => {
      mockRequest.cookies = {};

      authMiddleware(
        mockRequest as AuthRequest,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).not.toHaveBeenCalled();
      expect(sendErrorResponse).toHaveBeenCalled();
    });
  });
});
