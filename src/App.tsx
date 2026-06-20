import { lazy, Suspense } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { queryClient } from './lib/queryClient'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LoadingScreen } from './screens/LoadingScreen'
import { LoginScreen, AuthCallbackScreen } from './screens/auth/LoginScreen'

const OnboardingScreen = lazy(() =>
  import('./screens/onboarding/OnboardingScreen').then(m => ({ default: m.OnboardingScreen }))
)

// Phase placeholders — replaced per build phase
const DashboardPlaceholder = () => (
  <div className="min-h-screen bg-canvas flex items-center justify-center">
    <p className="text-white text-opacity-50">Dashboard coming in P5 🔥</p>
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

      {/* App shell */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <OnboardingGuard>
              <DashboardPlaceholder />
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
