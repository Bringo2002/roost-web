import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { finishOnboarding, onboardingDone } from '../../utils/onboarding';

/** Sends a first-time, signed-out visitor to the welcome screens. Only wraps Home, so shared links open as usual. */
export function FirstVisit({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (onboardingDone()) return children;
  if (isLoading) return null;
  if (isAuthenticated) {
    finishOnboarding();
    return children;
  }
  return <Navigate to="/welcome" replace />;
}
