import { Component, type ErrorInfo, type ReactNode } from 'react'
import { motion } from 'framer-motion'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Joti] Uncaught error:', error, info.componentStack)
  }

  private handleReload = () => {
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
          <motion.div
            className="text-center max-w-xs w-full"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          >
            <div className="text-6xl mb-5">⚠️</div>
            <h2 className="text-xl font-bold text-white mb-2">Something broke</h2>
            <p className="text-sm mb-8" style={{ color: 'rgba(255,255,255,0.45)' }}>
              {this.state.error?.message ?? 'An unexpected error occurred.'}
            </p>
            <button
              className="btn-primary w-full"
              onClick={this.handleReload}
            >
              Reload App
            </button>
          </motion.div>
        </div>
      )
    }
    return this.props.children
  }
}
