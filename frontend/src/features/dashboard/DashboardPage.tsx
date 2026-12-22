import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Circle,
  Flame,
  ArrowUpRight,
  TrendingDown,
  CheckSquare,
  Target,
  Sparkles,
  Plus,
  Clock,
  AlertCircle
} from 'lucide-react'
import {
  habitsApi,
  tasksApi,
  transactionsApi,
  goalsApi,
  type TaskResponse,
  type TransactionResponse,
  type MonthlySummary,
  type GoalResponse,
} from '../../services/endpoints'
import type { Habit } from '../../types'
import './DashboardPage.css'

export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [habits, setHabits] = useState<Habit[]>([])
  const [tasks, setTasks] = useState<TaskResponse[]>([])
  const [transactions, setTransactions] = useState<TransactionResponse[]>([])
  const [summary, setSummary] = useState<MonthlySummary | null>(null)
  const [goals, setGoals] = useState<GoalResponse[]>([])

  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  const currentMonthStart = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`
  const nextMonthStart = new Date(today.getFullYear(), today.getMonth() + 1, 1).toISOString().split('T')[0]

  const dateFormatted = today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  })

  const loadDashboardData = useCallback(async () => {
    setLoading(true)
    try {
      const [habitsRes, tasksRes, transRes, summaryRes, goalsRes] = await Promise.allSettled([
        habitsApi.getAll(true),
        tasksApi.getAll(false),
        transactionsApi.getAll(currentMonthStart, nextMonthStart),
        transactionsApi.getSummary(currentMonthStart, nextMonthStart),
        goalsApi.getAll(true),
      ])

      if (habitsRes.status === 'fulfilled') setHabits(habitsRes.value.data)
      if (tasksRes.status === 'fulfilled') setTasks(tasksRes.value.data)
      if (transRes.status === 'fulfilled') setTransactions(transRes.value.data)
      if (summaryRes.status === 'fulfilled') setSummary(summaryRes.value.data)
      if (goalsRes.status === 'fulfilled') setGoals(goalsRes.value.data)
    } finally {
      setLoading(false)
    }
  }, [currentMonthStart, nextMonthStart])

  useEffect(() => {
    loadDashboardData()
  }, [loadDashboardData])

  const handleToggleHabit = async (habit: Habit) => {
    try {
      await habitsApi.log(habit.id, {
        date: todayStr,
        completed: !habit.completedToday,
      })
      const res = await habitsApi.getAll(true)
      setHabits(res.data)
    } catch {
      // silently handle
    }
  }

  const handleToggleTask = async (task: TaskResponse) => {
    try {
      const newStatus = task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED'
      await tasksApi.update(task.id, { status: newStatus })
      const res = await tasksApi.getAll(false)
      setTasks(res.data)
    } catch {
      // silently handle
    }
  }

  // Calculations
  const completedHabitsCount = habits.filter((h) => h.completedToday).length
  const habitCompletionRate = habits.length > 0 ? Math.round((completedHabitsCount / habits.length) * 100) : 0

  const overdueTasksCount = tasks.filter((t) => t.isOverdue).length
  const todayTasks = tasks.filter((t) => t.dueDate === todayStr || t.isOverdue)
  const displayTasks = todayTasks.length > 0 ? todayTasks.slice(0, 5) : tasks.slice(0, 5)

  const activeGoalsAvg = goals.length > 0
    ? Math.round(goals.reduce((acc, g) => acc + (g.progressPercent || 0), 0) / goals.length)
    : 0

  const recentExpenses = transactions.filter(t => t.transactionType === 'EXPENSE').slice(0, 4)

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: '400px' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      {/* Editorial Header */}
      <div className="dashboard-header">
        <div>
          <div className="dashboard-date-eyebrow">{dateFormatted}</div>
          <h1 className="dashboard-title">Daily Command Center</h1>
          <p className="dashboard-subtitle">
            Overview of your daily rhythm, finances, and personal milestones.
          </p>
        </div>
        <div className="dashboard-quick-actions">
          <Link to="/habits" className="btn btn-secondary btn-sm">
            <Plus size={14} /> Habit
          </Link>
          <Link to="/expenses" className="btn btn-secondary btn-sm">
            <Plus size={14} /> Expense
          </Link>
          <Link to="/tasks" className="btn btn-primary btn-sm">
            <Plus size={14} /> Task
          </Link>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="dashboard-metrics-grid">
        {/* Habits KPI */}
        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-label">Habits Today</span>
            <div className="metric-icon-wrap"><Flame size={16} /></div>
          </div>
          <div>
            <div className="metric-value">
              {completedHabitsCount} <span style={{ fontSize: 'var(--text-base)', fontWeight: 400, color: 'var(--text-secondary)' }}>/ {habits.length}</span>
            </div>
            <div className="metric-subtext">
              <span>{habitCompletionRate}% fulfilled</span>
            </div>
          </div>
          <div className="metric-progress-bar">
            <div className="metric-progress-fill" style={{ width: `${habitCompletionRate}%` }} />
          </div>
        </div>

        {/* Expenses KPI */}
        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-label">Monthly Spending</span>
            <div className="metric-icon-wrap"><TrendingDown size={16} /></div>
          </div>
          <div>
            <div className="metric-value">
              ₹{(summary?.totalExpense || 0).toLocaleString('en-IN')}
            </div>
            <div className="metric-subtext">
              <span>Income: ₹{(summary?.totalIncome || 0).toLocaleString('en-IN')}</span>
            </div>
          </div>
          <div className="metric-progress-bar">
            <div
              className="metric-progress-fill"
              style={{
                width: `${Math.min(100, summary?.totalIncome ? ((summary.totalExpense / summary.totalIncome) * 100) : 40)}%`,
              }}
            />
          </div>
        </div>

        {/* Tasks KPI */}
        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-label">Tasks Pending</span>
            <div className="metric-icon-wrap"><CheckSquare size={16} /></div>
          </div>
          <div>
            <div className="metric-value">{tasks.length}</div>
            <div className="metric-subtext">
              {overdueTasksCount > 0 ? (
                <span style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {overdueTasksCount} overdue
                </span>
              ) : (
                <span>All deadlines on schedule</span>
              )}
            </div>
          </div>
          <div className="metric-progress-bar">
            <div className="metric-progress-fill" style={{ width: tasks.length === 0 ? '100%' : '30%' }} />
          </div>
        </div>

        {/* Goals KPI */}
        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-label">Goals Progress</span>
            <div className="metric-icon-wrap"><Target size={16} /></div>
          </div>
          <div>
            <div className="metric-value">{activeGoalsAvg}%</div>
            <div className="metric-subtext">
              <span>{goals.length} active objectives</span>
            </div>
          </div>
          <div className="metric-progress-bar">
            <div className="metric-progress-fill" style={{ width: `${activeGoalsAvg}%` }} />
          </div>
        </div>
      </div>

      {/* Main 2-Column Content Section */}
      <div className="dashboard-content-grid">
        {/* Left Column: Habits Routine + Tasks */}
        <div className="dashboard-column">
          {/* Today's Habits Section */}
          <div className="dashboard-section">
            <div className="dashboard-section-header">
              <div className="dashboard-section-title">
                <Flame size={18} /> Today's Routine
              </div>
              <Link to="/habits" className="dashboard-section-link">
                View all ({habits.length})
              </Link>
            </div>

            {habits.length === 0 ? (
              <div className="dash-empty-box">
                <Sparkles size={24} style={{ opacity: 0.5 }} />
                <span>No habits created yet</span>
                <Link to="/habits" className="btn btn-secondary btn-sm" style={{ marginTop: 'var(--space-2)' }}>
                  Create First Habit
                </Link>
              </div>
            ) : (
              <div className="dash-habit-list">
                {habits.map((habit) => (
                  <div key={habit.id} className="dash-habit-item">
                    <div className="dash-habit-left" onClick={() => handleToggleHabit(habit)}>
                      <button
                        className={`dash-habit-check ${habit.completedToday ? 'completed' : ''}`}
                        title={habit.completedToday ? 'Mark incomplete' : 'Mark completed'}
                      >
                        {habit.completedToday ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                      </button>
                      <span className={`dash-habit-name ${habit.completedToday ? 'completed' : ''}`}>
                        {habit.name}
                      </span>
                    </div>
                    <div className="dash-habit-streak">
                      <Flame size={12} style={{ color: habit.currentStreak > 0 ? '#f59e0b' : 'inherit' }} />
                      <span>{habit.currentStreak || 0}d</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tasks Focus Section */}
          <div className="dashboard-section">
            <div className="dashboard-section-header">
              <div className="dashboard-section-title">
                <CheckSquare size={18} /> Priority Tasks
              </div>
              <Link to="/tasks" className="dashboard-section-link">
                View all ({tasks.length})
              </Link>
            </div>

            {displayTasks.length === 0 ? (
              <div className="dash-empty-box">
                <CheckCircle2 size={24} style={{ opacity: 0.5 }} />
                <span>No pending tasks for today. You're all caught up!</span>
              </div>
            ) : (
              <div className="dash-task-list">
                {displayTasks.map((task) => (
                  <div key={task.id} className={`dash-task-item ${task.isOverdue ? 'overdue' : ''}`}>
                    <div className="dash-task-left" onClick={() => handleToggleTask(task)}>
                      <button className="dash-habit-check" title="Mark completed">
                        <Circle size={16} />
                      </button>
                      <span className="dash-task-title">{task.title}</span>
                    </div>
                    <div className="dash-task-meta">
                      {task.priority && (
                        <span className={`badge badge-${task.priority.toLowerCase()}`} style={{ fontSize: '10px' }}>
                          {task.priority}
                        </span>
                      )}
                      {task.dueDate && (
                        <span className="dash-habit-streak" style={{ fontSize: '11px' }}>
                          <Clock size={11} />
                          {task.dueDate}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Financial Snapshot + Goals */}
        <div className="dashboard-column">
          {/* Goals Snapshot */}
          <div className="dashboard-section">
            <div className="dashboard-section-header">
              <div className="dashboard-section-title">
                <Target size={18} /> Active Goals
              </div>
              <Link to="/goals" className="dashboard-section-link">
                View all ({goals.length})
              </Link>
            </div>

            {goals.length === 0 ? (
              <div className="dash-empty-box">
                <Target size={24} style={{ opacity: 0.5 }} />
                <span>No active goals defined yet</span>
                <Link to="/goals" className="btn btn-secondary btn-sm" style={{ marginTop: 'var(--space-2)' }}>
                  Set a Goal
                </Link>
              </div>
            ) : (
              <div className="dash-goals-list">
                {goals.slice(0, 3).map((goal) => (
                  <div key={goal.id} className="dash-goal-card">
                    <div className="dash-goal-header">
                      <span className="dash-goal-title">{goal.title}</span>
                      <span className="dash-goal-pct">{goal.progressPercent}%</span>
                    </div>
                    <div className="dash-goal-bar">
                      <div className="dash-goal-fill" style={{ width: `${Math.min(100, goal.progressPercent)}%` }} />
                    </div>
                    <div className="dash-goal-footer">
                      <span>{goal.category || 'General'}</span>
                      {goal.daysRemaining >= 0 && (
                        <span>{goal.daysRemaining} days left</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Expenses */}
          <div className="dashboard-section">
            <div className="dashboard-section-header">
              <div className="dashboard-section-title">
                <TrendingDown size={18} /> Recent Expenses
              </div>
              <Link to="/expenses" className="dashboard-section-link">
                View all <ArrowUpRight size={12} style={{ display: 'inline' }} />
              </Link>
            </div>

            {recentExpenses.length === 0 ? (
              <div className="dash-empty-box">
                <span>No recent expenses logged this month</span>
                <Link to="/expenses" className="btn btn-secondary btn-sm" style={{ marginTop: 'var(--space-2)' }}>
                  Log Expense
                </Link>
              </div>
            ) : (
              <div className="dash-trans-list">
                {recentExpenses.map((t) => (
                  <div key={t.id} className="dash-trans-item">
                    <div className="dash-trans-left">
                      <span className="dash-trans-desc">{t.description || t.categoryName || 'Expense'}</span>
                      <span className="dash-trans-meta">
                        {t.categoryName ? `${t.categoryName} • ` : ''}{t.transactionDate}
                      </span>
                    </div>
                    <span className="dash-trans-amount expense">
                      -₹{t.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
