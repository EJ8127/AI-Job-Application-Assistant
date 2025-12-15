import {
  ScheduledApplication,
  CalendarEvent,
  ApplicationTimingBestPractices,
  ScheduleApplicationInput,
  QualityCheckResult,
} from '@/types/scheduling.types';
import { apiClient } from './api';

/**
 * Schedule an application submission
 */
export async function scheduleApplication(
  input: ScheduleApplicationInput
): Promise<ScheduledApplication> {
  const response = await apiClient.fetch<{ data: ScheduledApplication }>('/scheduled-applications', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.data;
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

  const response = await apiClient.fetch<{ data: ScheduledApplication[] }>(`/scheduled-applications${queryString}`);
  return response.data;
}

/**
 * Get a single scheduled application
 */
export async function getScheduledApplication(id: string): Promise<ScheduledApplication> {
  const response = await apiClient.fetch<{ data: ScheduledApplication }>(`/scheduled-applications/${id}`);
  return response.data;
}

/**
 * Update a scheduled application
 */
export async function updateScheduledApplication(
  id: string,
  updates: Partial<ScheduleApplicationInput>
): Promise<ScheduledApplication> {
  const response = await apiClient.fetch<{ data: ScheduledApplication }>(`/scheduled-applications/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  return response.data;
}

/**
 * Cancel a scheduled application
 */
export async function cancelScheduledApplication(id: string): Promise<ScheduledApplication> {
  const response = await apiClient.fetch<{ data: ScheduledApplication }>(`/scheduled-applications/${id}`, {
    method: 'DELETE',
  });
  return response.data;
}

/**
 * Submit a scheduled application immediately
 */
export async function submitScheduledApplicationNow(id: string): Promise<{ success: boolean; submittedAt: Date }> {
  const response = await apiClient.fetch<{ data: { success: boolean; submittedAt: Date } }>(`/scheduled-applications/${id}/submit`, {
    method: 'POST',
  });
  return response.data;
}

/**
 * Check if user can submit application (quality threshold check)
 */
export async function checkCanSubmit(input: {
  jobId: string;
  resumeId?: string;
  coverLetterId?: string;
}): Promise<QualityCheckResult> {
  const response = await apiClient.fetch<{ data: QualityCheckResult }>('/scheduled-applications/check-quality', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.data;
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

  const response = await apiClient.fetch<{ data: CalendarEvent[] }>(`/calendar/events?${params.toString()}`);
  return response.data;
}

/**
 * Get application timing best practices
 */
export async function getApplicationTimingBestPractices(): Promise<ApplicationTimingBestPractices> {
  const response = await apiClient.fetch<{ data: ApplicationTimingBestPractices }>('/application-timing/best-practices');
  return response.data;
}
