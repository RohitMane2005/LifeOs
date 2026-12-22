import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Target,
  Receipt,
  CheckSquare,
  TrendingUp,
  BarChart3,
  FileText,
  BookOpen,
  Settings,
  X,
} from 'lucide-react'
import BackendStatusWidget from './BackendStatusWidget'
import './Sidebar.css'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/habits',    label: 'Habits',    icon: Target },
  { to: '/expenses',  label: 'Expenses',  icon: Receipt },
  { to: '/tasks',     label: 'Tasks',     icon: CheckSquare },
  { to: '/goals',     label: 'Goals',     icon: TrendingUp },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/reports',   label: 'Reports',   icon: FileText },
  { to: '/journal',   label: 'Journal',   icon: BookOpen },
]

export default function Sidebar({ isOpen, onClose }: SidebarProps) {

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}

      <aside className={`app-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand-group">
            <span className="sidebar-logo">LifeOS</span>
            <span className="sidebar-badge">Personal Journal & System</span>
          </div>
          <button className="sidebar-close" onClick={onClose} aria-label="Close navigation">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
              onClick={onClose}
            >
              <Icon size={18} strokeWidth={1.5} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <BackendStatusWidget />
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
            onClick={onClose}
          >
            <Settings size={18} strokeWidth={1.5} />
            <span>Settings</span>
          </NavLink>
        </div>
      </aside>
    </>
  )
}
