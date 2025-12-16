import { apiClient, getCSRFHeaders } from './api';

export type CertificationCategory =
  | 'coding'
  | 'cloud'
  | 'data'
  | 'design'
  | 'business'
  | 'security'
  | 'devops'
  | 'other';

export interface Certification {
  id?: string;
  userId?: string;
  name: string;
  issuingOrganization: string;
  issueDate: string;
  expirationDate?: string;
  doesNotExpire?: boolean;
  displayOrder?: number;
  // New fields for enhanced certifications
  category?: CertificationCategory;
  customCategory?: string;
  description?: string;
  badgeImageUrl?: string;
  verificationUrl?: string;
  credentialId?: string;
  score?: string;
  percentile?: number;
  skillsValidated?: string[];
  isVisible?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export async function createCertification(data: Partial<Certification>): Promise<Certification> {
  return apiClient.fetch<Certification>('/certifications', {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getCertification(id: string): Promise<Certification> {
  return apiClient.fetch<Certification>(`/certifications/${id}`);
}

export async function getCertificationsByUserId(
  userId: string,
  filters?: { category?: string; platform?: string }
): Promise<Certification[]> {
  const params = new URLSearchParams();
  if (filters?.category) params.append('category', filters.category);
  if (filters?.platform) params.append('platform', filters.platform);

  const queryString = params.toString();
  const url = `/certifications/user/${userId}${queryString ? `?${queryString}` : ''}`;

  return apiClient.fetch<Certification[]>(url);
}

export async function getPublicCertifications(userId: string): Promise<Certification[]> {
  return apiClient.fetch<Certification[]>(`/certifications/public/${userId}`);
}

export async function updateCertification(id: string, data: Partial<Certification>): Promise<Certification> {
  return apiClient.fetch<Certification>(`/certifications/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteCertification(id: string): Promise<void> {
  return apiClient.fetch<void>(`/certifications/${id}`, {
    method: "DELETE",
  });
}

export async function reorderCertifications(certificationIds: string[]): Promise<void> {
  return apiClient.fetch<void>('/certifications/reorder', {
    method: "PUT",
    body: JSON.stringify({ certificationIds }),
  });
}

export async function uploadBadgeImage(file: File): Promise<{ badgeImageUrl: string }> {
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const formData = new FormData();
  formData.append("badgeImage", file);

  // Get CSRF headers for POST request
  const csrfHeaders = await getCSRFHeaders();

  const res = await fetch(`${API_BASE_URL}/certifications/upload-badge`, {
    method: "POST",
    credentials: "include",
    headers: csrfHeaders,
    body: formData,
  });

  if (!res.ok) throw new Error(`Failed to upload badge image (${res.status})`);
  return res.json();
}

export async function deleteBadgeImage(certificationId: string): Promise<void> {
  return apiClient.fetch<void>(`/certifications/${certificationId}/badge`, {
    method: "DELETE",
  });
}

// Server base URL for constructing full image URLs
export const SERVER_BASE_URL = "http://localhost:5000";

// Helper constants for UI
export const CERTIFICATION_CATEGORIES: { value: CertificationCategory; label: string }[] = [
  { value: 'coding', label: 'Coding' },
  { value: 'cloud', label: 'Cloud' },
  { value: 'data', label: 'Data' },
  { value: 'design', label: 'Design' },
  { value: 'business', label: 'Business' },
  { value: 'security', label: 'Security' },
  { value: 'devops', label: 'DevOps' },
  { value: 'other', label: 'Other' },
];

export const POPULAR_PLATFORMS = [
  'HackerRank',
  'LeetCode',
  'Codecademy',
  'Coursera',
  'Udemy',
  'LinkedIn Learning',
  'AWS',
  'Google Cloud',
  'Microsoft',
  'freeCodeCamp',
  'Pluralsight',
  'DataCamp',
  'edX',
  'Udacity',
];
