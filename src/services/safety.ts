import { api } from './api';

export const REPORT_REASONS = [
  { value: 'SPAM', label: 'Spam' },
  { value: 'HARASSMENT', label: 'Harassment or abuse' },
  { value: 'INAPPROPRIATE_CONTENT', label: 'Inappropriate content' },
  { value: 'SCAM_OR_FRAUD', label: 'Scam or fraud' },
  { value: 'OTHER', label: 'Something else' },
];

export const MAX_NOTE_LENGTH = 500;

export interface BlockedUser {
  id: number;
  name?: string | null;
  avatarUrl?: string | null;
  blockedAt: string;
}

export const blockUser = (id: number) => api.post(`/api/users/${id}/block`);
export const unblockUser = (id: number) => api.delete(`/api/users/${id}/block`);
export const getBlockedUsers = () => api.get<BlockedUser[]>('/api/users/me/blocked');

export function reportUser(id: number, reason: string, note: string) {
  const text = note.trim();
  return api.post(`/api/users/${id}/report`, text ? { reason, note: text } : { reason });
}
