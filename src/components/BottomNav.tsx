import { NavLink } from 'react-router-dom'
import { Home, LayoutList, Timer, User } from 'lucide-react'

const TABS = [
  { to: '/',        icon: Home,       label: 'Home'  },
  { to: '/plan',    icon: LayoutList, label: 'Plan'  },
  { to: '/timer',   icon: Timer,      label: 'Timer' },
  { to: '/profile', icon: User,       label: 'Me'    },
]

export function BottomNav() {
  return (
    <nav className="bottom-nav">
      {TABS.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <Icon size={22} />
          <span className="text-[10px] mt-0.5">{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
