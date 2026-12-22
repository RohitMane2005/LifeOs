import { useState, useEffect, useCallback } from 'react'
import { Plus, Check, Flame, MoreHorizontal } from 'lucide-react'
import { habitsApi } from '../../services/endpoints'
import type { Habit } from '../../types'
import HabitFormModal from './HabitFormModal'
import HabitHeatmap from './HabitHeatmap'
import './HabitsPage.css'

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)
  const [selectedHabit, setSelectedHabit] = useState<Habit | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchHabits = useCallback(async () => {
    try {
      setLoading(true)
      const res = await habitsApi.getAll(!showArchived)
      setHabits(res.data)
      setError(null)
    } catch (err) {
      setError('Failed to load habits')
    } finally {
      setLoading(false)
    }
  }, [showArchived])

  useEffect(() => {
    fetchHabits()
  }, [fetchHabits])

  const handleToggleComplete = async (habit: Habit) => {
    const today = new Date().toISOString().split('T')[0]
    try {
      await habitsApi.log(habit.id, {
        date: today,
        completed: !habit.completedToday,
      })
      await fetchHabits()
    } catch (err) {
      setError('Failed to log habit')
    }
  }

  const handleLogValue = async (habit: Habit, value: number) => {
    const today = new Date().toISOString().split('T')[0]
    try {
      await habitsApi.log(habit.id, {
        date: today,
        completed: habit.targetValue ? value >= Number(habit.targetValue) : true,
        value,
      })
      await fetchHabits()
    } catch (err) {
      setError('Failed to log habit')
    }
  }

  const handleCreate = () => {
    setEditingHabit(null)
    setShowForm(true)
  }

  const handleEdit = (habit: Habit) => {
    setEditingHabit(habit)
    setShowForm(true)
  }

  const handleFormClose = () => {
    setShowForm(false)
    setEditingHabit(null)
  }

  const handleFormSave = async () => {
    setShowForm(false)
    setEditingHabit(null)
    await fetchHabits()
  }

  const handleArchive = async (habit: Habit) => {
    try {
      await habitsApi.update(habit.id, { status: 'ARCHIVED' })
      await fetchHabits()
    } catch (err) {
      setError('Failed to archive habit')
    }
  }

  const handlePause = async (habit: Habit) => {
    const newStatus = habit.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED'
    try {
      await habitsApi.update(habit.id, { status: newStatus })
      await fetchHabits()
    } catch (err) {
      setError('Failed to update habit')
    }
  }

  const todayHabits = habits.filter(h => h.status === 'ACTIVE')
  const completedCount = todayHabits.filter(h => h.completedToday).length
  const totalCount = todayHabits.length

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ padding: 'var(--space-16)' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  return (
    <div className="habits-page">
      {/* Header */}
      <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 className="text-2xl font-semibold">Habits</h1>
          {totalCount > 0 && (
            <p className="text-sm text-muted" style={{ marginTop: 'var(--space-1)' }}>
              {completedCount} of {totalCount} completed today
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setShowArchived(!showArchived)}
          >
            {showArchived ? 'Hide archived' : 'Show all'}
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleCreate}>
            <Plus size={16} />
            New Habit
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 'var(--space-4)', padding: 'var(--space-3)' }}>
          <span className="text-sm">⚠ {error}</span>
        </div>
      )}

      {/* Today's progress */}
      {totalCount > 0 && (
        <div className="habits-progress" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="habits-progress-bar">
            <div
              className="habits-progress-fill"
              style={{ width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%` }}
            />
          </div>
          <span className="text-xs text-muted">
            {totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0}%
          </span>
        </div>
      )}

      {/* Habits list */}
      {habits.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🎯</div>
          <div className="empty-state-title">No habits yet</div>
          <p className="empty-state-text">
            Create your first habit to start building consistency.
          </p>
          <button
            className="btn btn-primary"
            style={{ marginTop: 'var(--space-4)' }}
            onClick={handleCreate}
          >
            <Plus size={16} />
            Create Habit
          </button>
        </div>
      ) : (
        <div className="habits-list">
          {habits.map(habit => (
            <HabitCard
              key={habit.id}
              habit={habit}
              onToggle={() => handleToggleComplete(habit)}
              onLogValue={(v) => handleLogValue(habit, v)}
              onEdit={() => handleEdit(habit)}
              onPause={() => handlePause(habit)}
              onArchive={() => handleArchive(habit)}
              onSelect={() => setSelectedHabit(selectedHabit?.id === habit.id ? null : habit)}
              isSelected={selectedHabit?.id === habit.id}
            />
          ))}
        </div>
      )}

      {/* Heatmap for selected habit */}
      {selectedHabit && (
        <div style={{ marginTop: 'var(--space-6)' }}>
          <HabitHeatmap habit={selectedHabit} />
        </div>
      )}

      {/* Modal */}
      {showForm && (
        <HabitFormModal
          habit={editingHabit}
          onClose={handleFormClose}
          onSave={handleFormSave}
        />
      )}
    </div>
  )
}

// ---- Habit Card Component ----

interface HabitCardProps {
  habit: Habit
  onToggle: () => void
  onLogValue: (value: number) => void
  onEdit: () => void
  onPause: () => void
  onArchive: () => void
  onSelect: () => void
  isSelected: boolean
}

function HabitCard({
  habit,
  onToggle,
  onLogValue,
  onEdit,
  onPause,
  onArchive,
  onSelect,
  isSelected,
}: HabitCardProps) {
  const [showMenu, setShowMenu] = useState(false)
  const [inputValue, setInputValue] = useState('')

  const isPaused = habit.status === 'PAUSED'
  const isArchived = habit.status === 'ARCHIVED'

  const handleValueSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const num = parseFloat(inputValue)
    if (!isNaN(num) && num >= 0) {
      onLogValue(num)
      setInputValue('')
    }
  }

  return (
    <div className={`habit-card ${isSelected ? 'selected' : ''} ${isPaused ? 'paused' : ''} ${isArchived ? 'archived' : ''}`}>
      <div className="habit-card-main">
        {/* Checkbox / Toggle */}
        {habit.trackingType === 'BOOLEAN' ? (
          <button
            className={`habit-check ${habit.completedToday ? 'checked' : ''}`}
            onClick={onToggle}
            disabled={isPaused || isArchived}
            aria-label={habit.completedToday ? 'Mark incomplete' : 'Mark complete'}
          >
            {habit.completedToday && <Check size={14} strokeWidth={3} />}
          </button>
        ) : (
          <div className="habit-check-placeholder" />
        )}

        {/* Info */}
        <div className="habit-card-info" onClick={onSelect} style={{ cursor: 'pointer' }}>
          <div className="habit-card-name">
            {habit.name}
            {isPaused && <span className="badge" style={{ marginLeft: 'var(--space-2)' }}>Paused</span>}
            {isArchived && <span className="badge" style={{ marginLeft: 'var(--space-2)' }}>Archived</span>}
          </div>
          {habit.category && (
            <span className="text-xs text-muted">{habit.category}</span>
          )}
        </div>

        {/* Value input for COUNT/DURATION */}
        {habit.trackingType !== 'BOOLEAN' && !isPaused && !isArchived && (
          <form className="habit-value-form" onSubmit={handleValueSubmit}>
            <input
              type="number"
              className="habit-value-input"
              placeholder={habit.targetValue ? `/${habit.targetValue}` : '0'}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              min="0"
              step="any"
            />
            {habit.unit && <span className="text-xs text-muted">{habit.unit}</span>}
          </form>
        )}

        {/* Stats */}
        <div className="habit-card-stats">
          {habit.currentStreak > 0 && (
            <span className="habit-streak" title="Current streak">
              <Flame size={14} />
              {habit.currentStreak}
            </span>
          )}
          <span className="text-xs text-muted tabular-nums">
            {habit.completionRate}%
          </span>
        </div>

        {/* Menu */}
        <div className="habit-menu-wrapper">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setShowMenu(!showMenu)}
            aria-label="Habit options"
          >
            <MoreHorizontal size={16} />
          </button>
          {showMenu && (
            <>
              <div className="habit-menu-overlay" onClick={() => setShowMenu(false)} />
              <div className="habit-menu">
                <button onClick={() => { onEdit(); setShowMenu(false); }}>
                  Edit
                </button>
                <button onClick={() => { onPause(); setShowMenu(false); }}>
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
                <button onClick={() => { onArchive(); setShowMenu(false); }}>
                  Archive
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
