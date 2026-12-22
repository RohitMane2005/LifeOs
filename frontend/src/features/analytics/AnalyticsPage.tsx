import { useState, useEffect } from 'react'
import {
  TrendingUp,
  Flame,
  CheckCircle,
  Layers
} from 'lucide-react'
import {
  habitsApi,
  transactionsApi,
  tasksApi,
  goalsApi,
  type TransactionResponse,
  type MonthlySummary,
  type TaskResponse,
  type GoalResponse,
} from '../../services/endpoints'
import type { Habit } from '../../types'
import './AnalyticsPage.css'

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true)
  const [habits, setHabits] = useState<Habit[]>([])
  const [transactions, setTransactions] = useState<TransactionResponse[]>([])
  const [summary, setSummary] = useState<MonthlySummary | null>(null)
  const [tasks, setTasks] = useState<TaskResponse[]>([])
  const [goals, setGoals] = useState<GoalResponse[]>([])

  const today = new Date()
  const monthStart = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`
  const nextMonthStart = new Date(today.getFullYear(), today.getMonth() + 1, 1).toISOString().split('T')[0]

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        const [hRes, tRes, sumRes, taskRes, gRes] = await Promise.allSettled([
          habitsApi.getAll(false),
          transactionsApi.getAll(monthStart, nextMonthStart),
          transactionsApi.getSummary(monthStart, nextMonthStart),
          tasksApi.getAll(true),
          goalsApi.getAll(false),
        ])

        if (hRes.status === 'fulfilled') setHabits(hRes.value.data)
        if (tRes.status === 'fulfilled') setTransactions(tRes.value.data)
        if (sumRes.status === 'fulfilled') setSummary(sumRes.value.data)
        if (taskRes.status === 'fulfilled') setTasks(taskRes.value.data)
        if (gRes.status === 'fulfilled') setGoals(gRes.value.data)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [monthStart, nextMonthStart])

  // Category spending aggregation
  const expenses = transactions.filter((t) => t.transactionType === 'EXPENSE')
  const totalExpense = summary?.totalExpense || 0
  const categoryMap = new Map<string, number>()
  for (const exp of expenses) {
    const cat = exp.categoryName || 'Other'
    categoryMap.set(cat, (categoryMap.get(cat) || 0) + Number(exp.amount))
  }
  const categoryBreakdown = Array.from(categoryMap.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      pct: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount)

  // Habit metrics
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.longestStreak || 0), 0)
  const activeHabits = habits.filter((h) => h.status === 'ACTIVE')
  const completedTodayCount = habits.filter((h) => h.completedToday).length

  // Task metrics
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length
  const totalTasks = tasks.length
  const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: '400px' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  return (
    <div className="analytics-page">
      <div>
        <h1 className="text-2xl font-semibold" style={{ letterSpacing: '-0.02em' }}>
          Performance & Analytics
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
          Quantified metrics across your personal systems, productivity, and finance.
        </p>
      </div>

      <div className="analytics-grid">
        {/* Financial Flow Card */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <span className="analytics-card-title">
              <TrendingUp size={18} /> Financial Health
            </span>
            <span className="badge badge-secondary" style={{ fontSize: '11px' }}>
              Current Month
            </span>
          </div>

          <div className="stats-split-row">
            <div className="stat-split-col">
              <span className="stat-split-label">Savings Rate</span>
              <span className="stat-split-val" style={{ color: '#10b981' }}>
                {summary?.savingsRate || 0}%
              </span>
            </div>
            <div className="stat-split-col">
              <span className="stat-split-label">Net Saved</span>
              <span className="stat-split-val">
                ₹{(summary?.netSavings || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, textTransform: 'uppercase', marginBottom: 'var(--space-2)' }}>
              Top Spending Categories
            </div>
            {categoryBreakdown.length === 0 ? (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', padding: 'var(--space-2) 0' }}>
                No expense entries to analyze yet
              </div>
            ) : (
              <div className="breakdown-list">
                {categoryBreakdown.slice(0, 4).map((item) => (
                  <div key={item.category} className="breakdown-item">
                    <div className="breakdown-row">
                      <span style={{ fontWeight: 500 }}>{item.category}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        ₹{item.amount.toLocaleString('en-IN')} ({item.pct}%)
                      </span>
                    </div>
                    <div className="breakdown-bar-bg">
                      <div className="breakdown-bar-fill" style={{ width: `${item.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Habits Consistency Card */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <span className="analytics-card-title">
              <Flame size={18} /> Habit Consistency
            </span>
            <span className="badge badge-secondary" style={{ fontSize: '11px' }}>
              {activeHabits.length} Habits Active
            </span>
          </div>

          <div className="stats-split-row">
            <div className="stat-split-col">
              <span className="stat-split-label">Best Streak Record</span>
              <span className="stat-split-val">
                {bestStreak} days
              </span>
            </div>
            <div className="stat-split-col">
              <span className="stat-split-label">Today's Fulfillment</span>
              <span className="stat-split-val">
                {completedTodayCount} / {activeHabits.length}
              </span>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, textTransform: 'uppercase', marginBottom: 'var(--space-2)' }}>
              Habit Streaks Leaderboard
            </div>
            <div className="breakdown-list">
              {habits.slice(0, 5).map((h) => (
                <div key={h.id} className="breakdown-item">
                  <div className="breakdown-row">
                    <span style={{ fontWeight: 500 }}>{h.name}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Current: {h.currentStreak || 0}d • Longest: {h.longestStreak || 0}d
                    </span>
                  </div>
                  <div className="breakdown-bar-bg">
                    <div
                      className="breakdown-bar-fill"
                      style={{
                        width: `${Math.min(100, ((h.currentStreak || 0) / Math.max(1, bestStreak)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Task Completion Velocity Card */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <span className="analytics-card-title">
              <CheckCircle size={18} /> Task Velocity
            </span>
          </div>

          <div className="stats-split-row">
            <div className="stat-split-col">
              <span className="stat-split-label">Completion Rate</span>
              <span className="stat-split-val">
                {taskCompletionRate}%
              </span>
            </div>
            <div className="stat-split-col">
              <span className="stat-split-label">Completed vs Total</span>
              <span className="stat-split-val">
                {completedTasks} / {totalTasks}
              </span>
            </div>
          </div>

          <div className="breakdown-list">
            <div className="breakdown-item">
              <div className="breakdown-row">
                <span>Task Pipeline Efficiency</span>
                <span>{completedTasks} closed</span>
              </div>
              <div className="breakdown-bar-bg">
                <div className="breakdown-bar-fill" style={{ width: `${taskCompletionRate}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Goals Progress Card */}
        <div className="analytics-card">
          <div className="analytics-card-header">
            <span className="analytics-card-title">
              <Layers size={18} /> Goals Trajectory
            </span>
            <span className="badge badge-secondary" style={{ fontSize: '11px' }}>
              {goals.length} Goals
            </span>
          </div>

          <div className="breakdown-list">
            {goals.length === 0 ? (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', padding: 'var(--space-2) 0' }}>
                No goals tracked yet
              </div>
            ) : (
              goals.map((g) => (
                <div key={g.id} className="breakdown-item">
                  <div className="breakdown-row">
                    <span style={{ fontWeight: 500 }}>{g.title}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {g.progressPercent}% ({g.status})
                    </span>
                  </div>
                  <div className="breakdown-bar-bg">
                    <div className="breakdown-bar-fill" style={{ width: `${Math.min(100, g.progressPercent)}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
