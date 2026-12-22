import { useState, useEffect, useCallback } from 'react'
import { Plus, Target, Trophy, TrendingUp, Edit2, Trash2 } from 'lucide-react'
import { goalsApi, type GoalResponse } from '../../services/endpoints'
import GoalFormModal from './GoalFormModal'
import './GoalsPage.css'

function formatProgress(goal: GoalResponse): string {
  if (goal.type === 'BOOLEAN') {
    return goal.status === 'COMPLETED' ? 'Achieved' : 'In Progress'
  }
  if (goal.type === 'NUMERIC' && goal.targetValue) {
    return `${goal.currentValue || 0} / ${goal.targetValue} ${goal.unit || ''}`
  }
  return `${goal.progressPercent}%`
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<GoalResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingGoal, setEditingGoal] = useState<GoalResponse | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchGoals = useCallback(async () => {
    setLoading(true)
    try {
      const res = await goalsApi.getAll(!showAll)
      setGoals(res.data)
      setError(null)
    } catch {
      setError('Failed to load goals')
    } finally {
      setLoading(false)
    }
  }, [showAll])

  useEffect(() => { fetchGoals() }, [fetchGoals])

  const handleDelete = async (id: number) => {
    try {
      await goalsApi.delete(id)
      await fetchGoals()
    } catch {
      setError('Failed to delete goal')
    }
  }

  const handleFormSave = async () => {
    setShowForm(false)
    setEditingGoal(null)
    await fetchGoals()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ padding: 'var(--space-16)' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  return (
    <div className="goals-page">
      <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 className="text-2xl font-semibold">Goals</h1>
          <p className="text-sm text-muted" style={{ marginTop: 'var(--space-1)' }}>
            {goals.filter(g => g.status === 'ACTIVE').length} active goals
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            className={`btn btn-sm ${showAll ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? 'Active only' : 'Show all'}
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => { setEditingGoal(null); setShowForm(true) }}>
            <Plus size={16} />
            New Goal
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 'var(--space-4)', padding: 'var(--space-3)' }}>
          <span className="text-sm">⚠ {error}</span>
        </div>
      )}

      {goals.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🎯</div>
          <div className="empty-state-title">No goals yet</div>
          <p className="empty-state-text">Set a goal to start tracking your progress.</p>
        </div>
      ) : (
        <div className="goals-grid">
          {goals.map(goal => (
            <div key={goal.id} className={`goal-card ${goal.status.toLowerCase()}`}>
              <div className="goal-header">
                <div className="goal-icon">
                  {goal.status === 'COMPLETED' ? <Trophy size={18} /> :
                   goal.type === 'NUMERIC' ? <TrendingUp size={18} /> :
                   <Target size={18} />}
                </div>
                <div className="goal-actions">
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => { setEditingGoal(goal); setShowForm(true) }}
                    aria-label="Edit"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDelete(goal.id)}
                    aria-label="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="goal-title">{goal.title}</div>
              {goal.description && (
                <div className="goal-desc">{goal.description}</div>
              )}
              {goal.category && (
                <span className="goal-category">{goal.category}</span>
              )}

              {/* Progress bar */}
              {goal.type === 'NUMERIC' && (
                <div className="goal-progress">
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.min(goal.progressPercent, 100)}%` }}
                    />
                  </div>
                  <div className="progress-text">{formatProgress(goal)}</div>
                </div>
              )}

              {/* Footer */}
              <div className="goal-footer">
                <span className={`goal-status ${goal.status.toLowerCase()}`}>
                  {goal.status === 'COMPLETED' ? '✓ Completed' :
                   goal.status === 'PAUSED' ? '⏸ Paused' :
                   goal.status === 'ABANDONED' ? '✕ Abandoned' : 'Active'}
                </span>
                {goal.daysRemaining >= 0 && goal.status === 'ACTIVE' && (
                  <span className="goal-days">
                    {goal.daysRemaining === 0 ? 'Due today' :
                     goal.daysRemaining < 0 ? `${Math.abs(goal.daysRemaining)}d overdue` :
                     `${goal.daysRemaining}d left`}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <GoalFormModal
          goal={editingGoal}
          onClose={() => { setShowForm(false); setEditingGoal(null) }}
          onSave={handleFormSave}
        />
      )}
    </div>
  )
}
