import { Link, useLocation } from 'react-router-dom'
import { Home, Calendar, BookOpen, Target, BookMarked } from 'lucide-react'

export const BottomNav = () => {
  const location = useLocation()
  
  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/plan', label: 'Plan', icon: Calendar },
    { path: '/mcq', label: 'MCQ', icon: BookOpen },
    { path: '/mock', label: 'Mock', icon: Target },
    { path: '/journal', label: 'Journal', icon: BookMarked },
  ]

  // Don't show nav on auth or onboarding screens
  if (['/login', '/onboarding'].includes(location.pathname)) return null

  return (
    <div className="bottom-nav">
      {navItems.map((item) => {
        const Icon = item.icon
        const isActive = location.pathname === item.path
        
        return (
          <Link 
            key={item.path} 
            to={item.path} 
            className={`nav-item ${isActive ? 'active' : ''}`}
          >
            <Icon strokeWidth={isActive ? 2.5 : 2} />
            <span>{item.label}</span>
          </Link>
        )
      })}
    </div>
  )
}
