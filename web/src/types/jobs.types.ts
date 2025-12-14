
export interface ContactInfo {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
}

export interface ApplicationHistoryEntry {
  id: string;
  timestamp: string;
  status: string;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  salaryMin: string;
  salaryMax: string;
  postingUrl: string;
  deadline: string;
  description: string;
  industry: string;
  jobType: string;
  createdAt: string;
  personalNotes: string;
  contacts: ContactInfo[];
  applicationHistory: ApplicationHistoryEntry[];
  salaryNegotiationNotes: string;
  interviewNotes: string;
  // UC-119 & UC-121 fields
  application_date?: string | null;
  application_timestamp?: string | null;
  first_response_date?: string | null;
  days_to_first_response?: number | null;
  resume_version_label?: string | null;
  cover_letter_version_label?: string | null;
  application_outcome?: string | null;
  outcome_marked_at?: string | null;
  currentStatus?: string;
}