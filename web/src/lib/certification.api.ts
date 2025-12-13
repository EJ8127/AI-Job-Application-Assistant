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

const BASE_URL = "http://localhost:5000/api/certifications";

export async function createCertification(data: Partial<Certification>): Promise<Certification> {
  const res = await fetch(BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Failed to create certification (${res.status})`);
  return res.json();
}

export async function getCertification(id: string): Promise<Certification> {
  const res = await fetch(`${BASE_URL}/${id}`, { credentials: "include" });
  if (!res.ok) throw new Error(`Failed to fetch certification (${res.status})`);
  return res.json();
}

export async function getCertificationsByUserId(
  userId: string,
  filters?: { category?: string; platform?: string }
): Promise<Certification[]> {
  const params = new URLSearchParams();
  if (filters?.category) params.append('category', filters.category);
  if (filters?.platform) params.append('platform', filters.platform);

  const queryString = params.toString();
  const url = `${BASE_URL}/user/${userId}${queryString ? `?${queryString}` : ''}`;

  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) throw new Error(`Failed to fetch certifications (${res.status})`);
  return res.json();
}

export async function getPublicCertifications(userId: string): Promise<Certification[]> {
  const res = await fetch(`${BASE_URL}/public/${userId}`);
  if (!res.ok) throw new Error(`Failed to fetch public certifications (${res.status})`);
  return res.json();
}

export async function updateCertification(id: string, data: Partial<Certification>): Promise<Certification> {
  const res = await fetch(`${BASE_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Failed to update certification (${res.status})`);
  return res.json();
}

export async function deleteCertification(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error(`Failed to delete certification (${res.status})`);
}

export async function reorderCertifications(certificationIds: string[]): Promise<void> {
  const res = await fetch(`${BASE_URL}/reorder`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ certificationIds }),
  });
  if (!res.ok) throw new Error(`Failed to reorder certifications (${res.status})`);
}

export async function uploadBadgeImage(file: File): Promise<{ badgeImageUrl: string }> {
  const formData = new FormData();
  formData.append("badgeImage", file);

  const res = await fetch(`${BASE_URL}/upload-badge`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  if (!res.ok) throw new Error(`Failed to upload badge image (${res.status})`);
  return res.json();
}

export async function deleteBadgeImage(certificationId: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/${certificationId}/badge`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error(`Failed to delete badge image (${res.status})`);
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
