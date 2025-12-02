import { Response } from 'express';
import { sendErrorResponse } from '../../utils/errorResponse';

describe('ErrorResponse Utils', () => {
  let mockResponse: Partial<Response>;
  let statusMock: jest.Mock;
  let jsonMock: jest.Mock;
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    jsonMock = jest.fn();
    statusMock = jest.fn(() => ({ json: jsonMock }));
    mockResponse = {
      status: statusMock as any,
    };
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  describe('sendErrorResponse', () => {
    it('should send error response with status code and basic error info', () => {
      sendErrorResponse(
        mockResponse as Response,
        400,
        'BAD_REQUEST',
        'Invalid input'
      );

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        code: 'BAD_REQUEST',
        message: 'Invalid input',
      });
    });

    it('should include details when provided', () => {
      const details = [
        { field: 'email', message: 'Email is required' },
        { field: 'password', message: 'Password must be at least 8 characters' },
      ];

      sendErrorResponse(
        mockResponse as Response,
        422,
        'VALIDATION_ERROR',
        'Validation failed',
        details
      );

      expect(statusMock).toHaveBeenCalledWith(422);
      expect(jsonMock).toHaveBeenCalledWith({
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details,
      });
    });

    it('should log error to console', () => {
      const statusCode = 404;
      const code = 'NOT_FOUND';
      const message = 'Resource not found';

      sendErrorResponse(
        mockResponse as Response,
        statusCode,
        code,
        message
      );

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining(`Error ${statusCode} - ${code}: ${message}`),
        ''
      );
    });

    it('should log error details to console when provided', () => {
      const details = [{ field: 'id', message: 'Invalid ID' }];

      sendErrorResponse(
        mockResponse as Response,
        400,
        'BAD_REQUEST',
        'Invalid request',
        details
      );

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Error 400 - BAD_REQUEST: Invalid request'),
        details
      );
    });

    it('should handle 401 unauthorized errors', () => {
      sendErrorResponse(
        mockResponse as Response,
        401,
        'UNAUTHORIZED',
        'Authentication required'
      );

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    });

    it('should handle 500 internal server errors', () => {
      sendErrorResponse(
        mockResponse as Response,
        500,
        'INTERNAL_ERROR',
        'An unexpected error occurred'
      );

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
      });
    });

    it('should not include details key when details is undefined', () => {
      sendErrorResponse(
        mockResponse as Response,
        400,
        'BAD_REQUEST',
        'Bad request'
      );

      expect(jsonMock).toHaveBeenCalledWith({
        code: 'BAD_REQUEST',
        message: 'Bad request',
      });

      const callArgs = jsonMock.mock.calls[0][0];
      expect(callArgs).not.toHaveProperty('details');
    });
  });
});
