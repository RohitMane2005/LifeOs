import { useState, useEffect } from 'react'
import { Download, Check, Sparkles, Eye, EyeOff, Trash2 } from 'lucide-react'
import { habitsApi, tasksApi, transactionsApi, goalsApi, journalApi } from '../../services/endpoints'
import { getOpenAIKey, setOpenAIKey, removeOpenAIKey } from '../../services/openai'
import './SettingsPage.css'

export default function SettingsPage() {
  const [currency, setCurrency] = useState('INR')
  const [exporting, setExporting] = useState(false)
  const [exportSuccess, setExportSuccess] = useState(false)
  const [name, setName] = useState('Personal LifeOS')
  const [savedMsg, setSavedMsg] = useState(false)

  // ChatGPT session token state
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [hasApiKey, setHasApiKey] = useState(false)
  const [showApiKey, setShowApiKey] = useState(false)
  const [apiKeySaved, setApiKeySaved] = useState(false)

  useEffect(() => {
    const existing = getOpenAIKey()
    if (existing) {
      setHasApiKey(true)
      setApiKeyInput(existing)
    }
  }, [])

  const handleExportData = async () => {
    setExporting(true)
    setExportSuccess(false)
    try {
      const [habitsRes, tasksRes, transRes, goalsRes, journalRes] = await Promise.allSettled([
        habitsApi.getAll(false),
        tasksApi.getAll(true),
        transactionsApi.getAll(),
        goalsApi.getAll(false),
        journalApi.getAll(),
      ])

      const backup = {
        exportedAt: new Date().toISOString(),
        version: '1.0',
        currency,
        data: {
          habits: habitsRes.status === 'fulfilled' ? habitsRes.value.data : [],
          tasks: tasksRes.status === 'fulfilled' ? tasksRes.value.data : [],
          transactions: transRes.status === 'fulfilled' ? transRes.value.data : [],
          goals: goalsRes.status === 'fulfilled' ? goalsRes.value.data : [],
          journal: journalRes.status === 'fulfilled' ? journalRes.value.data : [],
        },
      }

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `lifeos-backup-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      setExportSuccess(true)
      setTimeout(() => setExportSuccess(false), 3000)
    } finally {
      setExporting(false)
    }
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    setSavedMsg(true)
    setTimeout(() => setSavedMsg(false), 2500)
  }

  return (
    <div className="settings-page">
      <div>
        <h1 className="text-2xl font-semibold" style={{ letterSpacing: '-0.02em' }}>
          Preferences & Settings
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
          Manage your personal configuration, display currency, and export backups.
        </p>
      </div>

      {/* Profile Section */}
      <div className="settings-section">
        <div className="settings-section-header">
          <div className="settings-section-title">Profile & Identity</div>
          <div className="settings-section-desc">Personalization for greeting and headers.</div>
        </div>

        <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
          <div className="settings-row">
            <div>
              <div className="settings-row-label">Display Name</div>
              <div className="settings-row-subtext">Shown on dashboard welcome</div>
            </div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="settings-input"
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" className="btn btn-primary btn-sm">
              {savedMsg ? <Check size={14} /> : null}
              {savedMsg ? 'Saved' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Regional & Financial Preferences */}
      <div className="settings-section">
        <div className="settings-section-header">
          <div className="settings-section-title">Regional & Currency</div>
          <div className="settings-section-desc">Primary currency symbol and number formatting.</div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-label">Primary Currency</div>
            <div className="settings-row-subtext">Used in expense calculations and budget reports</div>
          </div>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="settings-select"
          >
            <option value="INR">INR (₹) - Indian Rupee</option>
            <option value="USD">USD ($) - US Dollar</option>
            <option value="EUR">EUR (€) - Euro</option>
            <option value="GBP">GBP (£) - British Pound</option>
          </select>
        </div>
      </div>

      {/* Data Export & Backup */}
      <div className="settings-section">
        <div className="settings-section-header">
          <div className="settings-section-title">Data Sovereignty & Backups</div>
          <div className="settings-section-desc">
            Export all your habits, expenses, tasks, goals, and journal records to an offline JSON file.
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-label">Full System Backup</div>
            <div className="settings-row-subtext">Comprehensive JSON archive of all tables</div>
          </div>
          <button
            onClick={handleExportData}
            disabled={exporting}
            className="btn btn-secondary btn-sm"
          >
            <Download size={14} />
            {exporting ? 'Generating Archive...' : exportSuccess ? 'Downloaded!' : 'Export JSON Backup'}
          </button>
        </div>
      </div>

      {/* AI Journal Integration */}
      <div className="settings-section">
        <div className="settings-section-header">
          <div className="settings-section-title">
            <Sparkles size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
            AI Journal
          </div>
          <div className="settings-section-desc">
            Connect your Groq or OpenAI API key to transform journal entries into professional diary writing and power your assistant.
            Write in any language — Hindi, Hinglish, or anything — and get elegant English prose.
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-label">Groq API Key (Recommended, Free)</div>
            <div className="settings-row-subtext">
              Get a free API key at{' '}
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#7c3aed', textDecoration: 'underline' }}
              >
                console.groq.com/keys
              </a>
              {' '}(lightning fast Llama 3.3). Also supports OpenAI keys (<code style={{ background: '#f3f0ff', padding: '1px 4px', borderRadius: '3px', fontSize: '11px' }}>sk-...</code>).
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <input
              type={showApiKey ? 'text' : 'password'}
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Paste your Groq key (gsk_...) or OpenAI key..."
              className="settings-input"
              style={{ width: '100%', paddingRight: '36px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
            />
            <button
              type="button"
              onClick={() => setShowApiKey(!showApiKey)}
              style={{
                position: 'absolute',
                right: '8px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-tertiary)',
                padding: '4px',
              }}
              title={showApiKey ? 'Hide key' : 'Show key'}
            >
              {showApiKey ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              if (apiKeyInput.trim()) {
                setOpenAIKey(apiKeyInput.trim())
                setHasApiKey(true)
                setApiKeySaved(true)
                setTimeout(() => setApiKeySaved(false), 2500)
              }
            }}
          >
            {apiKeySaved ? <Check size={14} /> : <Sparkles size={14} />}
            {apiKeySaved ? 'Saved!' : 'Save Token'}
          </button>

          {hasApiKey && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                removeOpenAIKey()
                setApiKeyInput('')
                setHasApiKey(false)
                setShowApiKey(false)
              }}
              title="Remove session token"
            >
              <Trash2 size={14} style={{ color: '#ef4444' }} />
            </button>
          )}
        </div>

        {hasApiKey && (
          <div
            style={{
              fontSize: 'var(--text-xs)',
              color: '#166534',
              background: '#ecfdf5',
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-md)',
              fontWeight: 500,
            }}
          >
            ✓ Groq / AI API key configured. You can now use the "AI Polish" button in your Journal or chat with the Assistant.
          </div>
        )}
      </div>
    </div>
  )
}
