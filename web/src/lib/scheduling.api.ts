import {
  ScheduledApplication,
  CalendarEvent,
  ApplicationTimingBestPractices,
  ScheduleApplicationInput,
  QualityCheckResult,
} from '@/types/scheduling.types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

/**
 * Schedule an application submission
 */
export async function scheduleApplication(
  input: ScheduleApplicationInput
): Promise<ScheduledApplication> {
  const response = await fetch(`${API_BASE_URL}/scheduled-applications`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to schedule application');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Get all scheduled applications
 */
export async function getScheduledApplications(filters?: {
  status?: string;
  startDate?: Date;
  endDate?: Date;
}): Promise<ScheduledApplication[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.append('status', filters.status);
  if (filters?.startDate) params.append('startDate', filters.startDate.toISOString());
  if (filters?.endDate) params.append('endDate', filters.endDate.toISOString());

  const queryString = params.toString() ? `?${params.toString()}` : '';

  const response = await fetch(`${API_BASE_URL}/scheduled-applications${queryString}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch scheduled applications');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Get a single scheduled application
 */
export async function getScheduledApplication(id: string): Promise<ScheduledApplication> {
  const response = await fetch(`${API_BASE_URL}/scheduled-applications/${id}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch scheduled application');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Update a scheduled application
 */
export async function updateScheduledApplication(
  id: string,
  updates: Partial<ScheduleApplicationInput>
): Promise<ScheduledApplication> {
  const response = await fetch(`${API_BASE_URL}/scheduled-applications/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(updates),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to update scheduled application');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Cancel a scheduled application
 */
export async function cancelScheduledApplication(id: string): Promise<ScheduledApplication> {
  const response = await fetch(`${API_BASE_URL}/scheduled-applications/${id}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to cancel scheduled application');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Submit a scheduled application immediately
 */
export async function submitScheduledApplicationNow(id: string): Promise<{ success: boolean; submittedAt: Date }> {
  const response = await fetch(`${API_BASE_URL}/scheduled-applications/${id}/submit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to submit application');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Check if user can submit application (quality threshold check)
 */
export async function checkCanSubmit(input: {
  jobId: string;
  resumeId?: string;
  coverLetterId?: string;
}): Promise<QualityCheckResult> {
  const response = await fetch(`${API_BASE_URL}/scheduled-applications/check-quality`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to check quality');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Get calendar events
 */
export async function getCalendarEvents(
  startDate: Date,
  endDate: Date
): Promise<CalendarEvent[]> {
  const params = new URLSearchParams({
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
  });

  const response = await fetch(`${API_BASE_URL}/calendar/events?${params.toString()}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch calendar events');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Get application timing best practices
 */
export async function getApplicationTimingBestPractices(): Promise<ApplicationTimingBestPractices> {
  const response = await fetch(`${API_BASE_URL}/application-timing/best-practices`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch best practices');
  }

  const data = await response.json();
  return data.data;
}
