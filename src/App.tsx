import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { Suspense } from 'react'
import { queryClient } from './lib/queryClient'
import { ErrorBoundary } from './components/ErrorBoundary'
import { LoadingScreen } from './screens/LoadingScreen'

/**
 * Routes are added phase-by-phase.
 * P0: scaffold smoke-test (LoadingScreen verifies Tailwind + Framer Motion).
 * P2+ will replace AppRoutes with real auth-gated routes.
 */
function AppRoutes() {
  return <LoadingScreen />
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <div className="mobile-shell">
            <Suspense fallback={<LoadingScreen />}>
              <AppRoutes />
            </Suspense>
          </div>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
