import { Navigate, useLocation } from 'react-router-dom';
import { authService } from '../../api/authService';
import { setupStatusService } from '../../services/setupStatusService';

/**
 * SmartRouteGuard — pure synchronous route protection (no API calls, no setState).
 *
 * type="onboarding"
 *   - Requires authentication → else /login
 *   - If setup is fully complete, redirect to /dashboard (but NOT if already there)
 *
 * type="dashboard"
 *   - Requires authentication → else /login
 *   - If business info is missing (brand-new user), redirect to /onboarding
 *     (but NOT if already on /onboarding to avoid loop)
 *
 * Key safety rule: before every <Navigate>, we check that the redirect target
 * differs from the current pathname. This prevents infinite redirect loops.
 */
export default function SmartRouteGuard({ children, type }) {
  const location = useLocation();
  const { pathname } = location;

  // ── 1. Authentication gate ────────────────────────────────────────────────
  if (!authService.isAuthenticated()) {
    if (pathname === '/login') return children; // already there, don't loop
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // ── 2. Read setup status (pure localStorage read — no side effects) ────────
  const status = setupStatusService.getSetupStatus();

  // ── 3. Onboarding routes ─────────────────────────────────────────────────
  if (type === 'onboarding') {
    // Fully set-up users should use the dashboard, not revisit onboarding.
    if (status.setupCompleted && status.overallSetupPercentage === 100 && pathname !== '/dashboard') {
      return <Navigate to="/dashboard" replace />;
    }
    return children;
  }

  // ── 4. Dashboard route ────────────────────────────────────────────────────
  if (type === 'dashboard') {
    // Only gate on the absolute minimum: business name entered.
    // A half-finished setup should NOT be blocked from the dashboard —
    // the setup progress card inside the dashboard handles that gracefully.
    if (!status.businessInfoCompleted && pathname !== '/onboarding') {
      return <Navigate to="/onboarding" replace />;
    }
    return children;
  }

  return children;
}
