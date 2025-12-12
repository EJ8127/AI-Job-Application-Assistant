export type ScheduledApplicationStatus =
  | 'pending'
  | 'processing'
  | 'submitted'
  | 'failed'
  | 'cancelled';

export interface ScheduledApplication {
  id: string;
  userId: string;
  jobId: string;
  resumeId?: string | null;
  coverLetterId?: string | null;
  scheduledTime: Date | string;
  status: ScheduledApplicationStatus;
  lastQualityScore?: number | null;
  lastQualityCheckAt?: Date | string | null;
  submittedAt?: Date | string | null;
  failureReason?: string | null;
  notes?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  job?: {
    id: string;
    title: string;
    company: string;
    location?: string | null;
    deadline?: Date | string | null;
  };
  resume?: {
    id: string;
    name: string;
  } | null;
  coverLetter?: {
    id: string;
    title: string;
  } | null;
}

export interface CalendarEvent {
  id: string;
  type: 'scheduled' | 'completed' | 'deadline' | 'interview' | 'reminder';
  title: string;
  company?: string;
  position?: string;
  location?: string | null;
  date: Date | string;
  status?: string;
  jobId?: string;
}

export interface ApplicationTimingBestPractices {
  threshold: number;
  bestTimes: {
    daysOfWeek: string[];
    timeOfDay: string;
    avoid: string[];
  };
  tips: string[];
  researchBased: string[];
}

export interface ScheduleApplicationInput {
  jobId: string;
  resumeId?: string;
  coverLetterId?: string;
  scheduledTime: Date | string;
  notes?: string;
}

export interface QualityCheckResult {
  canSubmit: boolean;
  qualityScore: number | null;
  message: string;
}
