import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Suspense } from 'react'
import { queryClient } from './lib/queryClient'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LoadingScreen } from './screens/LoadingScreen'
import { LoginScreen, AuthCallbackScreen } from './screens/auth/LoginScreen'

// Lazy-loaded screens (added per phase)
// import { OnboardingScreen } from './screens/onboarding/OnboardingScreen'
// import { DashboardScreen  } from './screens/dashboard/DashboardScreen'
// etc.

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />
  if (!session)  return <Navigate to="/login" replace />
  return <>{children}</>
}

function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const { profile, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />
  // If profile has no name set, redirect to onboarding
  if (profile && !profile.full_name) return <Navigate to="/onboarding" replace />
  return <>{children}</>
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"         element={<LoginScreen />} />
      <Route path="/auth/callback" element={<AuthCallbackScreen />} />

      {/* Onboarding (protected, pre-name) */}
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            {/* Placeholder until P3 */}
            <LoadingScreen />
          </ProtectedRoute>
        }
      />

      {/* App shell (protected + onboarded) */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <OnboardingGuard>
              {/* Placeholder until P5 */}
              <LoadingScreen />
            </OnboardingGuard>
          </ProtectedRoute>
        }
      />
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
