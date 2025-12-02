import { renderHook, act, waitFor } from '@testing-library/react';
import { useAutoSaveNotes } from '../../hooks/autoSaveNotes';
import * as jobsApi from '../../lib/jobs.api';

jest.mock('../../lib/jobs.api');

describe('useAutoSaveNotes Hook', () => {
  const mockUpdateJobOpportunity = jobsApi.updateJobOpportunity as jest.MockedFunction<
    typeof jobsApi.updateJobOpportunity
  >;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('initialization', () => {
    it('should initialize hook with default values', () => {
      const { result } = renderHook(() =>
        useAutoSaveNotes({ jobId: 'job123' })
      );

      expect(result.current).toHaveProperty('debouncedSave');
      expect(typeof result.current.debouncedSave).toBe('function');
    });

    it('should not throw when jobId is null', () => {
      expect(() => {
        renderHook(() => useAutoSaveNotes({ jobId: null }));
      }).not.toThrow();
    });
  });

  describe('debouncedSave', () => {
    it('should debounce save calls', async () => {
      mockUpdateJobOpportunity.mockResolvedValue({} as any);

      const { result } = renderHook(() =>
        useAutoSaveNotes({ jobId: 'job123', debounceMs: 1000 })
      );

      act(() => {
        result.current.debouncedSave('personalNotes', 'First change');
      });

      act(() => {
        result.current.debouncedSave('personalNotes', 'Second change');
      });

      act(() => {
        result.current.debouncedSave('personalNotes', 'Third change');
      });

      // Should not call API immediately
      expect(mockUpdateJobOpportunity).not.toHaveBeenCalled();

      // Fast-forward time
      act(() => {
        jest.advanceTimersByTime(1000);
      });

      await waitFor(() => {
        expect(mockUpdateJobOpportunity).toHaveBeenCalledTimes(1);
        expect(mockUpdateJobOpportunity).toHaveBeenCalledWith('job123', {
          personalNotes: 'Third change',
        });
      });
    });

    it('should save personalNotes field', async () => {
      mockUpdateJobOpportunity.mockResolvedValue({} as any);

      const { result } = renderHook(() =>
        useAutoSaveNotes({ jobId: 'job123', debounceMs: 500 })
      );

      act(() => {
        result.current.debouncedSave('personalNotes', 'My personal notes');
      });

      act(() => {
        jest.advanceTimersByTime(500);
      });

      await waitFor(() => {
        expect(mockUpdateJobOpportunity).toHaveBeenCalledWith('job123', {
          personalNotes: 'My personal notes',
        });
      });
    });

    it('should save salaryNegotiationNotes field', async () => {
      mockUpdateJobOpportunity.mockResolvedValue({} as any);

      const { result } = renderHook(() =>
        useAutoSaveNotes({ jobId: 'job123', debounceMs: 500 })
      );

      act(() => {
        result.current.debouncedSave('salaryNegotiationNotes', 'Salary notes');
      });

      act(() => {
        jest.advanceTimersByTime(500);
      });

      await waitFor(() => {
        expect(mockUpdateJobOpportunity).toHaveBeenCalledWith('job123', {
          salaryNegotiationNotes: 'Salary notes',
        });
      });
    });

    it('should save interviewNotes field', async () => {
      mockUpdateJobOpportunity.mockResolvedValue({} as any);

      const { result } = renderHook(() =>
        useAutoSaveNotes({ jobId: 'job123', debounceMs: 500 })
      );

      act(() => {
        result.current.debouncedSave('interviewNotes', 'Interview notes');
      });

      act(() => {
        jest.advanceTimersByTime(500);
      });

      await waitFor(() => {
        expect(mockUpdateJobOpportunity).toHaveBeenCalledWith('job123', {
          interviewNotes: 'Interview notes',
        });
      });
    });

    it('should not save when jobId is null', async () => {
      const { result } = renderHook(() =>
        useAutoSaveNotes({ jobId: null, debounceMs: 500 })
      );

      act(() => {
        result.current.debouncedSave('personalNotes', 'Some notes');
      });

      act(() => {
        jest.advanceTimersByTime(500);
      });

      await waitFor(() => {
        expect(mockUpdateJobOpportunity).not.toHaveBeenCalled();
      });
    });

    it('should not save when enabled is false', async () => {
      const { result } = renderHook(() =>
        useAutoSaveNotes({ jobId: 'job123', enabled: false, debounceMs: 500 })
      );

      act(() => {
        result.current.debouncedSave('personalNotes', 'Some notes');
      });

      act(() => {
        jest.advanceTimersByTime(500);
      });

      await waitFor(() => {
        expect(mockUpdateJobOpportunity).not.toHaveBeenCalled();
      });
    });

    it('should prevent concurrent saves', async () => {
      let resolveFirstSave: () => void;
      const firstSavePromise = new Promise<void>((resolve) => {
        resolveFirstSave = resolve;
      });

      mockUpdateJobOpportunity.mockImplementation(() => firstSavePromise as any);

      const { result } = renderHook(() =>
        useAutoSaveNotes({ jobId: 'job123', debounceMs: 100 })
      );

      act(() => {
        result.current.debouncedSave('personalNotes', 'First');
      });

      act(() => {
        jest.advanceTimersByTime(100);
      });

      // First save is in progress
      await waitFor(() => {
        expect(mockUpdateJobOpportunity).toHaveBeenCalledTimes(1);
      });

      // Try to save again while first is still in progress
      act(() => {
        result.current.debouncedSave('personalNotes', 'Second');
      });

      act(() => {
        jest.advanceTimersByTime(100);
      });

      // Should not trigger second save while first is in progress
      expect(mockUpdateJobOpportunity).toHaveBeenCalledTimes(1);

      // Resolve first save
      act(() => {
        resolveFirstSave!();
      });
    });
  });

  describe('callbacks', () => {
    it('should call onSaveSuccess callback on successful save', async () => {
      mockUpdateJobOpportunity.mockResolvedValue({} as any);
      const onSaveSuccess = jest.fn();

      const { result } = renderHook(() =>
        useAutoSaveNotes({
          jobId: 'job123',
          debounceMs: 500,
          onSaveSuccess,
        })
      );

      act(() => {
        result.current.debouncedSave('personalNotes', 'Notes');
      });

      act(() => {
        jest.advanceTimersByTime(500);
      });

      await waitFor(() => {
        expect(onSaveSuccess).toHaveBeenCalled();
      });
    });

    it('should call onSaveError callback on save failure', async () => {
      const error = new Error('Save failed');
      mockUpdateJobOpportunity.mockRejectedValue(error);
      const onSaveError = jest.fn();
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const { result } = renderHook(() =>
        useAutoSaveNotes({
          jobId: 'job123',
          debounceMs: 500,
          onSaveError,
        })
      );

      act(() => {
        result.current.debouncedSave('personalNotes', 'Notes');
      });

      act(() => {
        jest.advanceTimersByTime(500);
      });

      await waitFor(() => {
        expect(onSaveError).toHaveBeenCalledWith(error);
      });

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Failed to auto-save personalNotes:',
        error
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe('cleanup', () => {
    it('should clear timeout on unmount', () => {
      const { result, unmount } = renderHook(() =>
        useAutoSaveNotes({ jobId: 'job123', debounceMs: 1000 })
      );

      act(() => {
        result.current.debouncedSave('personalNotes', 'Notes');
      });

      unmount();

      act(() => {
        jest.advanceTimersByTime(1000);
      });

      expect(mockUpdateJobOpportunity).not.toHaveBeenCalled();
    });

    it('should clear timeout when debouncing multiple times', () => {
      mockUpdateJobOpportunity.mockResolvedValue({} as any);

      const { result } = renderHook(() =>
        useAutoSaveNotes({ jobId: 'job123', debounceMs: 1000 })
      );

      act(() => {
        result.current.debouncedSave('personalNotes', 'First');
      });

      act(() => {
        jest.advanceTimersByTime(500);
      });

      act(() => {
        result.current.debouncedSave('personalNotes', 'Second');
      });

      act(() => {
        jest.advanceTimersByTime(999);
      });

      // Should not have saved yet
      expect(mockUpdateJobOpportunity).not.toHaveBeenCalled();

      act(() => {
        jest.advanceTimersByTime(1);
      });

      // Should save only once with latest value
      expect(mockUpdateJobOpportunity).toHaveBeenCalledTimes(1);
      expect(mockUpdateJobOpportunity).toHaveBeenCalledWith('job123', {
        personalNotes: 'Second',
      });
    });
  });

  describe('custom debounce time', () => {
    it('should respect custom debounce time', async () => {
      mockUpdateJobOpportunity.mockResolvedValue({} as any);

      const { result } = renderHook(() =>
        useAutoSaveNotes({ jobId: 'job123', debounceMs: 2000 })
      );

      act(() => {
        result.current.debouncedSave('personalNotes', 'Notes');
      });

      act(() => {
        jest.advanceTimersByTime(1999);
      });

      expect(mockUpdateJobOpportunity).not.toHaveBeenCalled();

      act(() => {
        jest.advanceTimersByTime(1);
      });

      await waitFor(() => {
        expect(mockUpdateJobOpportunity).toHaveBeenCalledTimes(1);
      });
    });
  });
});
