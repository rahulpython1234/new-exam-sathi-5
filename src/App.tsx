import { lazy, Suspense, useEffect } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { queryClient } from './lib/queryClient'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AuthProvider, useAuth } from './context/AuthContext'
import { BottomNav } from './components/BottomNav'
import { LoadingScreen } from './screens/LoadingScreen'
import { LoginScreen, AuthCallbackScreen } from './screens/auth/LoginScreen'
import { scheduleReminder } from './lib/notifications'

const OnboardingScreen = lazy(() =>
  import('./screens/onboarding/OnboardingScreen').then(m => ({ default: m.OnboardingScreen }))
)
const DashboardScreen = lazy(() =>
  import('./screens/dashboard/DashboardScreen').then(m => ({ default: m.DashboardScreen }))
)
const TimerScreen = lazy(() =>
  import('./screens/timer/TimerScreen').then(m => ({ default: m.TimerScreen }))
)
const PlanScreen = lazy(() =>
  import('./screens/plan/PlanScreen').then(m => ({ default: m.PlanScreen }))
)
const ProfileScreen = lazy(() =>
  import('./screens/profile/ProfileScreen').then(m => ({ default: m.ProfileScreen }))
)
const UpgradeScreen = lazy(() =>
  import('./screens/upgrade/UpgradeScreen').then(m => ({ default: m.UpgradeScreen }))
)
const AdminImportScreen = lazy(() =>
  import('./screens/admin/AdminImportScreen').then(m => ({ default: m.AdminImportScreen }))
)

// ── Guards ────────────────────────────────────────────────────────────────────

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />
  if (!session)  return <Navigate to="/login" replace />
  return <>{children}</>
}

function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const { profile, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />
  if (profile && !profile.full_name) return <Navigate to="/onboarding" replace />
  return <>{children}</>
}

function SubscriptionGuard({ children }: { children: React.ReactNode }) {
  const { profile, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />

  if (profile) {
    const { subscription_status, subscription_expires_at, trial_started_at } = profile

    if (subscription_status === 'expired') {
      return <Navigate to="/upgrade" replace />
    }

    if (subscription_status === 'trial' && trial_started_at) {
      const trialEnd = new Date(trial_started_at)
      trialEnd.setDate(trialEnd.getDate() + 30)
      if (new Date() > trialEnd) {
        return <Navigate to="/upgrade" replace />
      }
    }

    if (subscription_status === 'active' && subscription_expires_at) {
      if (new Date() > new Date(subscription_expires_at)) {
        return <Navigate to="/upgrade" replace />
      }
    }
  }

  return <>{children}</>
}

// ── Layout ────────────────────────────────────────────────────────────────────

function AppLayout() {
  const { profile } = useAuth()

  // Schedule daily reminder on load if notifications are permitted
  useEffect(() => {
    if (
      'Notification' in window &&
      Notification.permission === 'granted' &&
      profile
    ) {
      scheduleReminder(8, 0, profile.full_name ?? 'Joti')
    }
  }, [profile])

  return (
    <div className="mobile-shell">
      <Outlet />
      <BottomNav />
    </div>
  )
}

// ── Routes ────────────────────────────────────────────────────────────────────

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"         element={<LoginScreen />} />
      <Route path="/auth/callback" element={<AuthCallbackScreen />} />

      {/* Upgrade (protected but NOT behind subscription guard) */}
      <Route
        path="/upgrade"
        element={
          <ProtectedRoute>
            <UpgradeScreen />
          </ProtectedRoute>
        }
      />

      {/* Admin (email-gated inside the component) */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminImportScreen />
          </ProtectedRoute>
        }
      />

      {/* Onboarding */}
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <OnboardingScreen />
          </ProtectedRoute>
        }
      />

      {/* App shell */}
      <Route
        element={
          <ProtectedRoute>
            <OnboardingGuard>
              <SubscriptionGuard>
                <AppLayout />
              </SubscriptionGuard>
            </OnboardingGuard>
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardScreen />} />
        <Route path="plan"    element={<PlanScreen />} />
        <Route path="timer"   element={<TimerScreen />} />
        <Route path="profile" element={<ProfileScreen />} />
        <Route path="*"       element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <div className="mobile-shell">
              <Suspense fallback={<LoadingScreen />}>
                <AppRoutes />
              </Suspense>
            </div>
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
