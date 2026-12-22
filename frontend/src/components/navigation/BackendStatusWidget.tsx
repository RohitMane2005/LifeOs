import { useEffect, useState, useCallback } from 'react'
import { Server, RefreshCw } from 'lucide-react'
import { API_BASE } from '../../services/api-client'
import './BackendStatusWidget.css'

interface StatusInfo {
  online: boolean
  message: string
  isDesktop: boolean
}

export default function BackendStatusWidget() {
  const [status, setStatus] = useState<StatusInfo>({
    online: false,
    message: 'Checking...',
    isDesktop: typeof window !== 'undefined' && ('__TAURI_INTERNALS__' in window || '__TAURI__' in window),
  })
  const [loading, setLoading] = useState(false)

  const checkStatus = useCallback(async () => {
    setLoading(true)
    const isDesktop = typeof window !== 'undefined' && ('__TAURI_INTERNALS__' in window || '__TAURI__' in window)

    // Try Tauri invoke if in Tauri
    if (isDesktop) {
      try {
        const { invoke } = await import('@tauri-apps/api/core')
        const res = await invoke<{ online: boolean; message: string }>('get_backend_status')
        setStatus({
          online: res.online,
          message: res.online ? 'Backend Connected' : 'Backend Starting...',
          isDesktop: true,
        })
        setLoading(false)
        return
      } catch {
        // Fallback to fetch
      }
    }

    // Standard HTTP health check
    try {
      const res = await fetch(`${API_BASE}/health`, { method: 'GET' })
      if (res.ok) {
        setStatus({
          online: true,
          message: isDesktop ? 'Desktop Core Online' : 'Backend Connected',
          isDesktop,
        })
      } else {
        setStatus({
          online: false,
          message: 'Backend Offline',
          isDesktop,
        })
      }
    } catch {
      setStatus({
        online: false,
        message: 'Backend Offline',
        isDesktop,
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    checkStatus()
    const timer = setInterval(checkStatus, 15000)
    return () => clearInterval(timer)
  }, [checkStatus])

  return (
    <div className="backend-status-widget" title={status.message}>
      <div className="backend-status-main">
        <span
          className={`status-dot ${status.online ? 'online' : 'offline'}`}
          aria-hidden="true"
        />
        <div className="status-text-group">
          <span className="status-title">
            <Server size={12} strokeWidth={2} />
            {status.isDesktop ? 'LifeOS Desktop' : 'API Service'}
          </span>
          <span className="status-subtitle">{status.message}</span>
        </div>
      </div>
      <button
        type="button"
        className={`status-refresh-btn ${loading ? 'spinning' : ''}`}
        onClick={checkStatus}
        disabled={loading}
        aria-label="Refresh status"
        title="Check connection"
      >
        <RefreshCw size={12} />
      </button>
    </div>
  )
}
