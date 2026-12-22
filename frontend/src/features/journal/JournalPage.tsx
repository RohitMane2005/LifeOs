import { useState, useEffect, useCallback } from 'react'
import {
  BookOpen,
  Calendar,
  Save,
  Trash2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  PenLine,
  Eye,
  Plus,
} from 'lucide-react'
import {
  journalApi,
  type JournalResponse,
  type SaveJournalRequest,
} from '../../services/endpoints'
import { transformJournalText, getOpenAIKey } from '../../services/openai'
import './JournalPage.css'

const MOODS = [
  { label: 'Great', value: 'GREAT', icon: '✨' },
  { label: 'Good', value: 'GOOD', icon: '😊' },
  { label: 'Neutral', value: 'NEUTRAL', icon: '😐' },
  { label: 'Low', value: 'LOW', icon: '😔' },
  { label: 'Tough', value: 'TOUGH', icon: '🌧️' },
]

// Demo entries shown when backend is offline so user can preview the diary
const DEMO_ENTRIES: JournalResponse[] = [
  {
    id: -1,
    entryDate: new Date().toISOString().split('T')[0],
    title: 'A Day of New Beginnings',
    content: 'Today marked the start of something truly exciting. I finally set up my personal journal system — a digital diary that feels like flipping through a real leather-bound book. There is something deeply satisfying about writing down your thoughts, knowing they are preserved in beautiful handwritten prose.\n\nThe afternoon was spent organizing my goals for the coming month. I want to read more, exercise consistently, and spend quality time learning new skills. Small steps, but they add up.',
    mood: 'GREAT',
    energy: 4,
    goalId: null,
    projectId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: -2,
    entryDate: (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString().split('T')[0]; })(),
    title: 'Reflections on Productivity',
    content: 'Woke up early and managed to get through most of my task list before lunch. There is a certain rhythm to productive days — you start with momentum and it carries you forward like a wave.\n\nHad an interesting conversation with a colleague about work-life balance. Sometimes the best insights come from the most unexpected conversations.',
    mood: 'GOOD',
    energy: 3,
    goalId: null,
    projectId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: -3,
    entryDate: (() => { const d = new Date(); d.setDate(d.getDate() - 2); return d.toISOString().split('T')[0]; })(),
    title: 'Finding Peace in Routine',
    content: 'Some days are quiet, and that is perfectly fine. Today was one of those days where I found comfort in my daily routine — morning tea, a walk in the park, reading a few chapters of my book.\n\nI am learning to appreciate the ordinary moments. Not every day needs to be extraordinary to be meaningful.',
    mood: 'NEUTRAL',
    energy: 3,
    goalId: null,
    projectId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
]

function formatDateLong(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

export type DiaryTheme = 'parchment' | 'victorian' | 'botanical' | 'burgundy'

interface DiaryThemeOption {
  id: DiaryTheme
  name: string
  subtitle: string
  previewBg: string
  ornament: string
}

const DIARY_THEMES: DiaryThemeOption[] = [
  {
    id: 'parchment',
    name: 'Antique Parchment',
    subtitle: 'Cognac saddle leather & warm honey vellum',
    previewBg: 'linear-gradient(135deg, #7a4e2a, #efe6d0)',
    ornament: '❦',
  },
  {
    id: 'victorian',
    name: 'Victorian Noir',
    subtitle: 'Midnight velvet leather & silver filigree',
    previewBg: 'linear-gradient(135deg, #1c1e24, #e2e6ee)',
    ornament: '⚜',
  },
  {
    id: 'botanical',
    name: 'Herbarium Moss',
    subtitle: 'Moroccan forest leather & pressed sage',
    previewBg: 'linear-gradient(135deg, #24412c, #ebe7cf)',
    ornament: '❧',
  },
  {
    id: 'burgundy',
    name: 'Imperial Burgundy',
    subtitle: 'Crimson wine leather & Venetian gold',
    previewBg: 'linear-gradient(135deg, #521627, #f7eedb)',
    ornament: '❖',
  },
]

export default function JournalPage() {
  const todayStr = new Date().toISOString().split('T')[0]

  // Core state
  const [selectedDate, setSelectedDate] = useState(todayStr)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [mood, setMood] = useState('GOOD')
  const [energy, setEnergy] = useState<number>(3)
  const [currentEntryId, setCurrentEntryId] = useState<number | null>(null)

  const [entries, setEntries] = useState<JournalResponse[]>([])
  const [saving, setSaving] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  // View mode: 'write' = editor, 'diary' = page-flip diary view
  const [viewMode, setViewMode] = useState<'write' | 'diary'>('write')

  // Vintage diary theme state
  const [diaryTheme, setDiaryTheme] = useState<DiaryTheme>(() => {
    return (localStorage.getItem('lifeos_diary_theme') as DiaryTheme) || 'parchment'
  })

  const handleThemeChange = (t: DiaryTheme) => {
    setDiaryTheme(t)
    localStorage.setItem('lifeos_diary_theme', t)
    document.cookie = `lifeos_diary_theme=${t}; path=/; max-age=31536000`
  }

  // Diary page-flip state
  const [currentPageIndex, setCurrentPageIndex] = useState(0)
  const [isFlipping, setIsFlipping] = useState(false)
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev'>('next')

  // AI transform state
  const [transforming, setTransforming] = useState(false)
  const [hasApiKey, setHasApiKey] = useState(false)

  useEffect(() => {
    setHasApiKey(!!getOpenAIKey())
  }, [])

  const fetchEntries = useCallback(async () => {
    try {
      const res = await journalApi.getAll()
      setEntries(res.data)
    } catch {
      // ignore
    }
  }, [])

  const loadDateEntry = useCallback(async (date: string) => {
    try {
      const res = await journalApi.getByDate(date)
      if (res.data) {
        setCurrentEntryId(res.data.id)
        setTitle(res.data.title || '')
        setContent(res.data.content || '')
        setMood(res.data.mood || 'GOOD')
        setEnergy(res.data.energy || 3)
      } else {
        setCurrentEntryId(null)
        setTitle('')
        setContent('')
        setMood('GOOD')
        setEnergy(3)
      }
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    fetchEntries()
  }, [fetchEntries])

  useEffect(() => {
    loadDateEntry(selectedDate)
  }, [selectedDate, loadDateEntry])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setStatusMsg(null)
    try {
      const req: SaveJournalRequest = {
        entryDate: selectedDate,
        title: title.trim() || undefined,
        content: content.trim() || undefined,
        mood,
        energy,
      }
      await journalApi.save(req)
      setStatusMsg('Entry saved')
      setTimeout(() => setStatusMsg(null), 2500)
      await fetchEntries()
    } catch {
      setStatusMsg('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!currentEntryId) return
    if (!window.confirm('Delete this journal entry?')) return
    try {
      await journalApi.delete(currentEntryId)
      await fetchEntries()
      loadDateEntry(selectedDate)
    } catch {
      setStatusMsg('Failed to delete')
    }
  }

  // AI Transform handler
  const handleTransform = async () => {
    if (!content.trim()) {
      setStatusMsg('Write something first before transforming.')
      setTimeout(() => setStatusMsg(null), 3000)
      return
    }
    setTransforming(true)
    setStatusMsg(null)
    const result = await transformJournalText(content)
    if (result.success && result.text) {
      setContent(result.text)
      setStatusMsg('✨ Transformed into professional diary writing!')
      setTimeout(() => setStatusMsg(null), 4000)
    } else {
      setStatusMsg(result.error || 'Transform failed')
      setTimeout(() => setStatusMsg(null), 5000)
    }
    setTransforming(false)
  }

  // Page flip handlers — use demo entries if no real ones exist
  const diaryEntries = entries.length > 0 ? entries : DEMO_ENTRIES
  const sortedEntries = [...diaryEntries].sort(
    (a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime()
  )

  const goToPage = (direction: 'next' | 'prev') => {
    if (isFlipping) return
    const newIndex =
      direction === 'next'
        ? Math.min(currentPageIndex + 1, sortedEntries.length - 1)
        : Math.max(currentPageIndex - 1, 0)
    if (newIndex === currentPageIndex) return

    setFlipDirection(direction)
    setIsFlipping(true)
    setTimeout(() => {
      setCurrentPageIndex(newIndex)
      setIsFlipping(false)
    }, 600)
  }

  // ---------- WRITE MODE ----------
  const renderWriteMode = () => (
    <div className="journal-layout">
      {/* Editor Card */}
      <form onSubmit={handleSave} className="journal-editor-card">
        <div className="flex items-center justify-between">
          <div className="journal-date-bar">
            <Calendar size={16} style={{ color: 'var(--text-tertiary)' }} />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="journal-date-input"
            />
          </div>

          <div className="flex items-center gap-2">
            {hasApiKey && (
              <button
                type="button"
                onClick={handleTransform}
                disabled={transforming}
                className="btn btn-ai btn-sm"
                title="Transform into professional diary writing with AI"
              >
                <Sparkles size={14} />
                {transforming ? 'Transforming...' : 'AI Polish'}
              </button>
            )}
            {currentEntryId && (
              <button
                type="button"
                onClick={handleDelete}
                className="btn btn-ghost btn-sm"
                title="Delete entry"
              >
                <Trash2 size={14} style={{ color: '#ef4444' }} />
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary btn-sm"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`journal-status ${statusMsg.includes('Failed') || statusMsg.includes('error') || statusMsg.includes('No OpenAI') || statusMsg.includes('Invalid') ? 'error' : 'success'}`}
          >
            {statusMsg}
          </div>
        )}

        {/* Mood & Energy Pickers */}
        <div className="journal-rating-section">
          <div className="rating-row">
            <span className="rating-label">Mood</span>
            <div className="mood-selector">
              {MOODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setMood(m.value)}
                  className={`mood-btn ${mood === m.value ? 'active' : ''}`}
                >
                  <span>{m.icon}</span>
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rating-row">
            <span className="rating-label">Energy Level</span>
            <div className="energy-selector">
              {[1, 2, 3, 4, 5].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setEnergy(level)}
                  className={`energy-dot-btn ${energy === level ? 'active' : ''}`}
                  title={`Energy: ${level}/5`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Text Areas */}
        <input
          type="text"
          placeholder="Title / Daily focus (optional)..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="journal-title-input"
        />

        <textarea
          placeholder="Write your reflection, thoughts, achievements, or lessons learned today... You can write in any language — Hindi, Hinglish, or anything. Use 'AI Polish' to transform it into a beautifully written diary entry."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="journal-content-textarea"
        />

        {!hasApiKey && (
          <div className="ai-hint">
            <Sparkles size={14} />
            <span>
              Add your Groq API key in <strong>Settings → AI Journal</strong> to enable AI-powered diary transformation. Write in any language and get beautiful English prose.
            </span>
          </div>
        )}
      </form>

      {/* History Column */}
      <div className="journal-history-card">
        <div
          className="flex items-center justify-between"
          style={{ paddingBottom: 'var(--space-2)' }}
        >
          <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
            Recent Entries
          </span>
          <span
            style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--text-tertiary)',
            }}
          >
            {entries.length} recorded
          </span>
        </div>

        {entries.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: 'var(--space-8) 0',
              color: 'var(--text-tertiary)',
              fontSize: 'var(--text-sm)',
            }}
          >
            <BookOpen
              size={24}
              style={{ margin: '0 auto var(--space-2)', opacity: 0.5 }}
            />
            No journal entries yet.
          </div>
        ) : (
          entries.map((item) => {
            const moodObj = MOODS.find((m) => m.value === item.mood)
            const isSelected = item.entryDate === selectedDate
            return (
              <div
                key={item.id}
                onClick={() => setSelectedDate(item.entryDate)}
                className={`history-item ${isSelected ? 'selected' : ''}`}
              >
                <div className="history-top">
                  <span className="history-date">{item.entryDate}</span>
                  {moodObj && <span>{moodObj.icon}</span>}
                </div>
                {item.title && (
                  <div className="history-title">{item.title}</div>
                )}
                {item.content && (
                  <div className="history-snippet">{item.content}</div>
                )}
                <div className="history-footer">
                  <span>⚡ Energy {item.energy || 3}/5</span>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )

  // ---------- DIARY VIEW MODE ----------
  const currentEntry = sortedEntries[currentPageIndex]
  const prevEntry =
    currentPageIndex > 0 ? sortedEntries[currentPageIndex - 1] : null

  const renderDiaryMode = () => (
    <div className={`diary-wrapper diary-theme-${diaryTheme}`}>
      {/* Vintage Theme Selector Toolbar */}
      <div className="diary-theme-selector">
        <span className="diary-theme-title">Vintage Leather Binding:</span>
        <div className="diary-theme-chips">
          {DIARY_THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              className={`diary-theme-pill ${diaryTheme === theme.id ? 'active' : ''}`}
              onClick={() => handleThemeChange(theme.id)}
              title={theme.subtitle}
            >
              <span className="diary-theme-swatch" style={{ background: theme.previewBg }} />
              <span className="diary-theme-name">{theme.name}</span>
            </button>
          ))}
        </div>
      </div>

      {sortedEntries.length === 0 ? (
        <div className="diary-empty">
          <BookOpen size={48} strokeWidth={1} />
          <h3>Your diary is empty</h3>
          <p>Switch to Write mode and create your first journal entry.</p>
          <button
            className="btn btn-primary"
            onClick={() => setViewMode('write')}
          >
            <PenLine size={16} /> Start Writing
          </button>
        </div>
      ) : (
        <>
          {/* The Book */}
          <div className="diary-book">
            {/* Leather spine */}
            <div className="diary-spine" />

            {/* Book container */}
            <div className="diary-book-inner">
              {/* Left page (previous entry or cover) */}
              <div className="diary-page diary-page-left">
                <div className="diary-page-paper">
                  {prevEntry ? (
                    <>
                      <div className="diary-page-date-stamp">
                        {formatDateShort(prevEntry.entryDate)}
                      </div>
                      <div className="diary-page-lines">
                        {prevEntry.title && (
                          <div className="diary-handwritten diary-hw-title">
                            {prevEntry.title}
                          </div>
                        )}
                        <div className="diary-handwritten diary-hw-body">
                          {prevEntry.content || 'No entry recorded.'}
                        </div>
                      </div>
                      <div className="diary-page-footer">
                        {(() => {
                          const m = MOODS.find(
                            (x) => x.value === prevEntry.mood
                          )
                          return m ? `${m.icon} ${m.label}` : ''
                        })()}
                        {prevEntry.energy
                          ? ` · Energy ${prevEntry.energy}/5`
                          : ''}
                      </div>
                    </>
                  ) : (
                    <div className="diary-cover-page">
                      <div className="diary-cover-ornament">
                        {DIARY_THEMES.find((t) => t.id === diaryTheme)?.ornament || '❦'}
                      </div>
                      <div className="diary-cover-title">My Diary</div>
                      <div className="diary-cover-subtitle">
                        {DIARY_THEMES.find((t) => t.id === diaryTheme)?.name || 'Personal Journal'}
                      </div>
                      <div className="diary-cover-year">
                        {new Date().getFullYear()}
                      </div>
                    </div>
                  )}
                  <div className="diary-page-number">
                    {currentPageIndex > 0 ? currentPageIndex * 2 : ''}
                  </div>
                </div>
              </div>

              {/* Right page (current entry) — this is the one that flips */}
              <div
                className={`diary-page diary-page-right ${
                  isFlipping ? `flipping-${flipDirection}` : ''
                }`}
              >
                <div className="diary-page-paper">
                  <div className="diary-page-date-header">
                    <span className="diary-date-text">
                      {formatDateLong(currentEntry.entryDate)}
                    </span>
                  </div>
                  <div className="diary-page-lines">
                    {currentEntry.title && (
                      <div className="diary-handwritten diary-hw-title">
                        {currentEntry.title}
                      </div>
                    )}
                    <div className="diary-handwritten diary-hw-body">
                      {currentEntry.content || 'This page was left blank.'}
                    </div>
                  </div>
                  <div className="diary-page-footer">
                    {(() => {
                      const m = MOODS.find(
                        (x) => x.value === currentEntry.mood
                      )
                      return m ? `${m.icon} ${m.label}` : ''
                    })()}
                    {currentEntry.energy
                      ? ` · Energy ${currentEntry.energy}/5`
                      : ''}
                  </div>
                  <div className="diary-page-number">
                    {currentPageIndex * 2 + 1}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="diary-nav">
            <button
              className="diary-nav-btn"
              disabled={currentPageIndex <= 0 || isFlipping}
              onClick={() => goToPage('prev')}
            >
              <ChevronLeft size={20} />
              <span>Previous</span>
            </button>

            <div className="diary-nav-info">
              <span className="diary-nav-page">
                Page {currentPageIndex + 1} of {sortedEntries.length}
              </span>
              <span className="diary-nav-date">
                {formatDateShort(currentEntry.entryDate)}
              </span>
            </div>

            <button
              className="diary-nav-btn"
              disabled={
                currentPageIndex >= sortedEntries.length - 1 || isFlipping
              }
              onClick={() => goToPage('next')}
            >
              <span>Next</span>
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Quick-jump */}
          <div className="diary-timeline">
            {sortedEntries.map((entry, idx) => (
              <button
                key={entry.id}
                className={`diary-timeline-dot ${idx === currentPageIndex ? 'active' : ''}`}
                onClick={() => {
                  if (idx !== currentPageIndex && !isFlipping) {
                    setFlipDirection(idx > currentPageIndex ? 'next' : 'prev')
                    setIsFlipping(true)
                    setTimeout(() => {
                      setCurrentPageIndex(idx)
                      setIsFlipping(false)
                    }, 600)
                  }
                }}
                title={entry.entryDate}
              >
                <span>{formatDateShort(entry.entryDate)}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )

  return (
    <div className="journal-page">
      {/* Header */}
      <div className="journal-header">
        <div>
          <h1
            className="text-2xl font-semibold"
            style={{ letterSpacing: '-0.02em' }}
          >
            {viewMode === 'write'
              ? 'Daily Journal & Reflections'
              : 'My Personal Diary'}
          </h1>
          <p
            className="text-sm"
            style={{ color: 'var(--text-secondary)', marginTop: '4px' }}
          >
            {viewMode === 'write'
              ? 'Capture your thoughts, mindset, and daily observations.'
              : 'Flip through your diary entries like a real book.'}
          </p>
        </div>

        <div className="journal-header-actions">
          {viewMode === 'write' && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedDate(todayStr)}
            >
              <Calendar size={14} /> Go to Today
            </button>
          )}

          {viewMode === 'write' && sortedEntries.length > 0 && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setViewMode('diary')
                setCurrentPageIndex(0)
              }}
            >
              <Eye size={14} /> Read Diary
            </button>
          )}

          {viewMode === 'diary' && (
            <>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setViewMode('write')}
              >
                <PenLine size={14} /> Write Mode
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setViewMode('write')
                  setSelectedDate(todayStr)
                }}
              >
                <Plus size={14} /> New Entry
              </button>
            </>
          )}
        </div>
      </div>

      {viewMode === 'write' ? renderWriteMode() : renderDiaryMode()}
    </div>
  )
}
