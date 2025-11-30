export interface InformationalInterviewInput {
  userId: string;
  contactId: string;
  status?: string;
  requestedDate?: string | Date;
  scheduledDate?: string | Date;
  completedDate?: string | Date;
  interviewType?: string;
  durationMinutes?: number;
  location?: string;
  meetingLink?: string;
  phoneNumber?: string;
  outreachTemplate?: string;
  outreachSentDate?: string | Date;
  preparationFramework?: string;
  preparationNotes?: string;
  questionsToAsk?: string[];
  topicsToDiscuss?: string[];
  interviewNotes?: string;
  keyInsights?: string;
  industryIntelligence?: string;
  followUpTemplate?: string;
  followUpSentDate?: string | Date;
  nextFollowUpDate?: string | Date;
  relationshipOutcome?: string;
  relationshipImpact?: number;
  linkedJobIds?: string[];
  outcome?: string;
  success?: boolean;
}

export const validateInformationalInterview = (data: InformationalInterviewInput): string[] => {
  const errors: string[] = [];

  if (!data.userId || typeof data.userId !== 'string' || data.userId.trim() === '') {
    errors.push('userId is required');
  }

  if (!data.contactId || typeof data.contactId !== 'string' || data.contactId.trim() === '') {
    errors.push('contactId is required');
  }

  if (data.status && !['requested', 'scheduled', 'completed', 'cancelled', 'declined', 'no_response'].includes(data.status)) {
    errors.push('status must be one of: requested, scheduled, completed, cancelled, declined, no_response');
  }

  if (data.interviewType && !['phone', 'video', 'in_person', 'coffee_chat', 'lunch', 'virtual'].includes(data.interviewType)) {
    errors.push('interviewType must be one of: phone, video, in_person, coffee_chat, lunch, virtual');
  }

  if (data.durationMinutes !== undefined && (data.durationMinutes < 1 || data.durationMinutes > 480)) {
    errors.push('durationMinutes must be between 1 and 480');
  }

  if (data.relationshipImpact !== undefined && (data.relationshipImpact < -10 || data.relationshipImpact > 10)) {
    errors.push('relationshipImpact must be between -10 and 10');
  }

  return errors;
};

export const validateInformationalInterviewUpdate = (data: Partial<InformationalInterviewInput>): string[] => {
  const errors: string[] = [];

  if (data.status && !['requested', 'scheduled', 'completed', 'cancelled', 'declined', 'no_response'].includes(data.status)) {
    errors.push('status must be one of: requested, scheduled, completed, cancelled, declined, no_response');
  }

  if (data.interviewType && !['phone', 'video', 'in_person', 'coffee_chat', 'lunch', 'virtual'].includes(data.interviewType)) {
    errors.push('interviewType must be one of: phone, video, in_person, coffee_chat, lunch, virtual');
  }

  if (data.durationMinutes !== undefined && (data.durationMinutes < 1 || data.durationMinutes > 480)) {
    errors.push('durationMinutes must be between 1 and 480');
  }

  if (data.relationshipImpact !== undefined && (data.relationshipImpact < -10 || data.relationshipImpact > 10)) {
    errors.push('relationshipImpact must be between -10 and 10');
  }

  return errors;
};

