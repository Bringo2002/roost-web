import { api } from './api';
import type { Application, ApplicationRequest } from '../types/application';

// Routes: ApplicationController (/api/applications).

export function submitApplication(request: ApplicationRequest): Promise<Application> {
  return api.post<Application>('/api/applications', request);
}

/** The applications the signed-in person has submitted, newest first. */
export function getMyApplications(): Promise<Application[]> {
  return api.get<Application[]>('/api/applications/my');
}

/** A host's view of everyone who applied to one of their listings. */
export function getPropertyApplications(propertyId: number): Promise<Application[]> {
  return api.get<Application[]>(`/api/applications/property/${propertyId}`);
}

/** Hosts only: APPROVED or REJECTED. */
export function updateApplicationStatus(id: number, status: 'APPROVED' | 'REJECTED'): Promise<Application> {
  return api.put<Application>(`/api/applications/${id}/status`, { status });
}
