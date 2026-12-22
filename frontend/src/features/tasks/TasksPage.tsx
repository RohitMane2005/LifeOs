import { useState, useEffect, useCallback } from 'react'
import { Plus, Check, AlertTriangle, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { tasksApi, type TaskResponse } from '../../services/endpoints'
import TaskFormModal from './TaskFormModal'
import './TasksPage.css'

const PRIORITY_CONFIG = {
  URGENT: { label: 'Urgent', color: '#dc2626', icon: '🔴' },
  HIGH: { label: 'High', color: '#f59e0b', icon: '🟠' },
  MEDIUM: { label: 'Medium', color: '#6b7280', icon: '⚪' },
  LOW: { label: 'Low', color: '#9ca3af', icon: '🔵' },
}

function formatDueDate(dateStr: string | null): string {
  if (!dateStr) return ''
  const d = new Date(dateStr + 'T00:00:00')
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = Math.floor((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff < 0) return `${Math.abs(diff)}d overdue`
  if (diff <= 7) return `In ${diff}d`
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null)
  const [showCompleted, setShowCompleted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    try {
      const res = await tasksApi.getAll(showCompleted)
      setTasks(res.data)
      setError(null)
    } catch {
      setError('Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [showCompleted])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const handleToggleComplete = async (task: TaskResponse) => {
    try {
      const newStatus = task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED'
      await tasksApi.update(task.id, { status: newStatus })
      await fetchTasks()
    } catch {
      setError('Failed to update task')
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await tasksApi.delete(id)
      await fetchTasks()
    } catch {
      setError('Failed to delete task')
    }
  }

  const handleFormSave = async () => {
    setShowForm(false)
    setEditingTask(null)
    await fetchTasks()
  }

  const activeTasks = tasks.filter(t => t.status !== 'COMPLETED' && t.status !== 'CANCELLED')
  const completedTasks = tasks.filter(t => t.status === 'COMPLETED')

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ padding: 'var(--space-16)' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  return (
    <div className="tasks-page">
      <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 className="text-2xl font-semibold">Tasks</h1>
          <p className="text-sm text-muted" style={{ marginTop: 'var(--space-1)' }}>
            {activeTasks.length} active · {completedTasks.length} completed
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditingTask(null); setShowForm(true) }}>
          <Plus size={16} />
          Add Task
        </button>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 'var(--space-4)', padding: 'var(--space-3)' }}>
          <span className="text-sm">⚠ {error}</span>
        </div>
      )}

      {/* Active tasks */}
      {activeTasks.length === 0 && !showCompleted ? (
        <div className="empty-state">
          <div className="empty-state-icon">✅</div>
          <div className="empty-state-title">All clear!</div>
          <p className="empty-state-text">No active tasks. Add one to get started.</p>
        </div>
      ) : (
        <div className="task-list">
          {activeTasks.map(task => (
            <div key={task.id} className={`task-row ${task.isOverdue ? 'overdue' : ''}`}>
              <button
                className={`task-check ${task.status === 'COMPLETED' ? 'completed' : ''}`}
                onClick={() => handleToggleComplete(task)}
                aria-label="Toggle complete"
              >
                {task.status === 'COMPLETED' ? <Check size={14} /> : null}
              </button>
              <div className="task-info" onClick={() => { setEditingTask(task); setShowForm(true) }}>
                <div className="task-title">{task.title}</div>
                <div className="task-meta">
                  {task.priority && (
                    <span className="task-priority" style={{ color: PRIORITY_CONFIG[task.priority]?.color }}>
                      {PRIORITY_CONFIG[task.priority]?.icon} {PRIORITY_CONFIG[task.priority]?.label}
                    </span>
                  )}
                  {task.category && <span className="task-category">{task.category}</span>}
                  {task.dueDate && (
                    <span className={`task-due ${task.isOverdue ? 'overdue' : ''}`}>
                      {task.isOverdue && <AlertTriangle size={12} />}
                      {formatDueDate(task.dueDate)}
                    </span>
                  )}
                </div>
              </div>
              <button
                className="btn btn-ghost btn-sm task-delete"
                onClick={() => handleDelete(task.id)}
                aria-label="Delete"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Completed section toggle */}
      {completedTasks.length > 0 && (
        <div className="completed-section">
          <button
            className="completed-toggle"
            onClick={() => setShowCompleted(!showCompleted)}
          >
            {showCompleted ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            <span>Completed ({completedTasks.length})</span>
          </button>
          {showCompleted && (
            <div className="task-list">
              {completedTasks.map(task => (
                <div key={task.id} className="task-row completed">
                  <button
                    className="task-check completed"
                    onClick={() => handleToggleComplete(task)}
                    aria-label="Mark incomplete"
                  >
                    <Check size={14} />
                  </button>
                  <div className="task-info">
                    <div className="task-title">{task.title}</div>
                  </div>
                  <button
                    className="btn btn-ghost btn-sm task-delete"
                    onClick={() => handleDelete(task.id)}
                    aria-label="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showForm && (
        <TaskFormModal
          task={editingTask}
          onClose={() => { setShowForm(false); setEditingTask(null) }}
          onSave={handleFormSave}
        />
      )}
    </div>
  )
}
