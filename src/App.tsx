import { lazy, Suspense } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { queryClient } from './lib/queryClient'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AuthProvider, useAuth } from './context/AuthContext'
import { BottomNav } from './components/BottomNav'
import { LoadingScreen } from './screens/LoadingScreen'
import { LoginScreen, AuthCallbackScreen } from './screens/auth/LoginScreen'

const OnboardingScreen = lazy(() =>
  import('./screens/onboarding/OnboardingScreen').then(m => ({ default: m.OnboardingScreen }))
)
const DashboardScreen = lazy(() =>
  import('./screens/dashboard/DashboardScreen').then(m => ({ default: m.DashboardScreen }))
)
const TimerScreen = lazy(() =>
  import('./screens/timer/TimerScreen').then(m => ({ default: m.TimerScreen }))
)

// Phase placeholders — replaced per phase
const PlaceholderScreen = ({ label }: { label: string }) => (
  <div className="screen pt-safe flex items-center justify-center">
    <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>{label} — coming soon 🔥</p>
  </div>
)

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

// Layout with bottom nav (all post-onboarding screens)
function AppLayout() {
  return (
    <div className="mobile-shell">
      <Outlet />
      <BottomNav />
    </div>
  )
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"         element={<LoginScreen />} />
      <Route path="/auth/callback" element={<AuthCallbackScreen />} />

      {/* Onboarding */}
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <OnboardingScreen />
          </ProtectedRoute>
        }
      />

      {/* App shell — all need auth + completed onboarding */}
      <Route
        element={
          <ProtectedRoute>
            <OnboardingGuard>
              <AppLayout />
            </OnboardingGuard>
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardScreen />} />
        <Route path="plan"    element={<PlaceholderScreen label="Plan" />} />
        <Route path="timer"   element={<TimerScreen />} />
        <Route path="profile" element={<PlaceholderScreen label="Profile" />} />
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
