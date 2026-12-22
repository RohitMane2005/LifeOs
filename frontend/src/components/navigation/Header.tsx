import { Menu, Plus, Search, Command } from 'lucide-react'
import './Header.css'

interface HeaderProps {
  onMenuClick: () => void
}

function formatDate(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

export default function Header({ onMenuClick }: HeaderProps) {
  return (
    <header className="app-header">
      <button
        className="header-menu-btn"
        onClick={onMenuClick}
        aria-label="Open navigation"
      >
        <Menu size={18} strokeWidth={1.5} />
      </button>

      <div className="header-search-wrap">
        <Search size={14} className="header-search-icon" />
        <span className="header-search-text">Search system or press</span>
        <kbd className="header-kbd">
          <Command size={10} style={{ display: 'inline', marginRight: '2px' }} />K
        </kbd>
      </div>

      <div className="header-right">
        <span className="header-date-pill">{formatDate()}</span>
        <button className="btn btn-primary btn-sm header-quick-add">
          <Plus size={14} strokeWidth={2} />
          <span>Quick Log</span>
        </button>
      </div>
    </header>
  )
}
