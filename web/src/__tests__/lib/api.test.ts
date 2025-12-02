import { apiClient } from '../../lib/api';

// Mock fetch globally
global.fetch = jest.fn();

describe('API Client', () => {
  const originalWindow = global.window;
  const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;

  beforeEach(() => {
    jest.clearAllMocks();
    // Mock window.location
    delete (global as any).window;
    global.window = {
      location: {
        href: '',
      },
    } as any;
  });

  afterEach(() => {
    global.window = originalWindow;
  });

  describe('apiClient.fetch', () => {
    it('should make successful GET request', async () => {
      const mockData = { id: 1, name: 'Test' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockData,
      } as Response);

      const result = await apiClient.fetch('/test-endpoint');

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:5000/api/test-endpoint',
        expect.objectContaining({
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        })
      );
      expect(result).toEqual(mockData);
    });

    it('should include credentials in request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response);

      await apiClient.fetch('/test');

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          credentials: 'include',
        })
      );
    });

    it('should set Content-Type header to application/json', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response);

      await apiClient.fetch('/test');

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    it('should merge custom headers with default headers', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response);

      await apiClient.fetch('/test', {
        headers: {
          'X-Custom-Header': 'custom-value',
        },
      });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'X-Custom-Header': 'custom-value',
          }),
        })
      );
    });

    it('should handle 401 unauthorized by redirecting to home', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: 'Unauthorized' }),
      } as Response);

      await apiClient.fetch('/protected-endpoint');

      expect(window.location.href).toBe('/');
    });

    it('should handle 204 No Content response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 204,
        json: async () => {
          throw new Error('No content');
        },
      } as Response);

      const result = await apiClient.fetch('/no-content');

      expect(result).toBeNull();
    });

    it('should throw error for non-ok responses', async () => {
      const mockError = { error: 'Bad Request', message: 'Invalid data' };
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => mockError,
      } as Response);

      await expect(apiClient.fetch('/bad-request')).rejects.toEqual(mockError);
    });

    it('should handle 404 Not Found errors', async () => {
      const mockError = { error: 'Not Found' };
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => mockError,
      } as Response);

      await expect(apiClient.fetch('/not-found')).rejects.toEqual(mockError);
    });

    it('should handle 500 Internal Server Error', async () => {
      const mockError = { error: 'Internal Server Error' };
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => mockError,
      } as Response);

      await expect(apiClient.fetch('/server-error')).rejects.toEqual(mockError);
    });

    it('should construct full API URL with base URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response);

      await apiClient.fetch('/users/123');

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:5000/api/users/123',
        expect.any(Object)
      );
    });

    it('should handle POST requests with body', async () => {
      const postData = { name: 'John', email: 'john@example.com' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ id: 1, ...postData }),
      } as Response);

      await apiClient.fetch('/users', {
        method: 'POST',
        body: JSON.stringify(postData),
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:5000/api/users',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(postData),
        })
      );
    });

    it('should handle PUT requests', async () => {
      const updateData = { name: 'Jane' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => updateData,
      } as Response);

      await apiClient.fetch('/users/1', {
        method: 'PUT',
        body: JSON.stringify(updateData),
      });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/users/1'),
        expect.objectContaining({
          method: 'PUT',
        })
      );
    });

    it('should handle DELETE requests', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 204,
      } as Response);

      await apiClient.fetch('/users/1', {
        method: 'DELETE',
      });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/users/1'),
        expect.objectContaining({
          method: 'DELETE',
        })
      );
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(apiClient.fetch('/test')).rejects.toThrow('Network error');
    });

    it('should use NEXT_PUBLIC_API_URL if set', async () => {
      const originalEnv = process.env.NEXT_PUBLIC_API_URL;
      process.env.NEXT_PUBLIC_API_URL = 'https://api.production.com';

      // Need to re-import to pick up new env var
      jest.resetModules();
      const { apiClient: newApiClient } = require('../../lib/api');

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response);

      await newApiClient.fetch('/test');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.production.com/test',
        expect.any(Object)
      );

      // Restore original env
      process.env.NEXT_PUBLIC_API_URL = originalEnv;
      jest.resetModules();
    });
  });
});
