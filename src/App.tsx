import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { BottomNav } from './components/BottomNav'

// Screens
import { Login } from './screens/Login'
import { Onboarding } from './screens/Onboarding'
import { Dashboard } from './screens/Dashboard'
import { Planner } from './screens/Planner'
import { Timer } from './screens/Timer'
import { MCQ } from './screens/MCQ'
import { MockTracker } from './screens/MockTracker'
import { Journal } from './screens/Journal'
import { Profile } from './screens/Profile'

const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const { session, isLoading } = useAuth()
  if (isLoading) return <div className="p-6 mt-10 text-center text-navy font-bold animate-pulse">Loading ExamSaathi...</div>
  if (!session) return <Navigate to="/login" replace />
  return children
}

const AppContent = () => {
  return (
    <div className="app-container">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/plan" element={<ProtectedRoute><Planner /></ProtectedRoute>} />
        <Route path="/timer" element={<ProtectedRoute><Timer /></ProtectedRoute>} />
        <Route path="/mcq" element={<ProtectedRoute><MCQ /></ProtectedRoute>} />
        <Route path="/mock" element={<ProtectedRoute><MockTracker /></ProtectedRoute>} />
        <Route path="/journal" element={<ProtectedRoute><Journal /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      </Routes>
      <BottomNav />
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  )
}

export default App
