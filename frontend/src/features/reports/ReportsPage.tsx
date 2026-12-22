import { useState, useEffect } from 'react'
import { Printer, Flame, TrendingDown } from 'lucide-react'
import {
  habitsApi,
  transactionsApi,
  tasksApi,
  type TransactionResponse,
  type MonthlySummary,
  type TaskResponse,
} from '../../services/endpoints'
import type { Habit } from '../../types'
import './ReportsPage.css'

export default function ReportsPage() {
  const [loading, setLoading] = useState(true)
  const [habits, setHabits] = useState<Habit[]>([])
  const [transactions, setTransactions] = useState<TransactionResponse[]>([])
  const [summary, setSummary] = useState<MonthlySummary | null>(null)
  const [tasks, setTasks] = useState<TaskResponse[]>([])

  const today = new Date()
  const monthName = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const monthStart = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`
  const nextMonthStart = new Date(today.getFullYear(), today.getMonth() + 1, 1).toISOString().split('T')[0]

  useEffect(() => {
    async function loadReport() {
      setLoading(true)
      try {
        const [hRes, tRes, sumRes, taskRes] = await Promise.allSettled([
          habitsApi.getAll(false),
          transactionsApi.getAll(monthStart, nextMonthStart),
          transactionsApi.getSummary(monthStart, nextMonthStart),
          tasksApi.getAll(true),
        ])

        if (hRes.status === 'fulfilled') setHabits(hRes.value.data)
        if (tRes.status === 'fulfilled') setTransactions(tRes.value.data)
        if (sumRes.status === 'fulfilled') setSummary(sumRes.value.data)
        if (taskRes.status === 'fulfilled') setTasks(taskRes.value.data)
      } finally {
        setLoading(false)
      }
    }
    loadReport()
  }, [monthStart, nextMonthStart])

  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length
  const expenses = transactions.filter((t) => t.transactionType === 'EXPENSE')

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: '400px' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  return (
    <div className="reports-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold" style={{ letterSpacing: '-0.02em' }}>
            Executive Reports
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
            Monthly synthesis and audit of personal performance.
          </p>
        </div>
        <button onClick={handlePrint} className="btn btn-secondary btn-sm">
          <Printer size={14} /> Print / Save PDF
        </button>
      </div>

      <div className="report-document">
        <div className="report-meta-header">
          <div>
            <div className="report-doc-title">Monthly Progress Audit</div>
            <div className="report-doc-subtitle">Report Period: {monthName}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span className="badge badge-primary" style={{ fontSize: '11px' }}>CONFIDENTIAL</span>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', marginTop: '4px' }}>
              LifeOS v0.1 • Personal Single Tenant
            </div>
          </div>
        </div>

        {/* 3 Main Highlights */}
        <div className="report-grid-summary">
          <div className="report-stat-box">
            <span className="report-stat-num" style={{ color: '#10b981' }}>
              {summary?.savingsRate || 0}%
            </span>
            <span className="report-stat-lbl">Savings Rate</span>
          </div>
          <div className="report-stat-box">
            <span className="report-stat-num">
              {completedTasks} / {tasks.length}
            </span>
            <span className="report-stat-lbl">Tasks Completed</span>
          </div>
          <div className="report-stat-box">
            <span className="report-stat-num">
              {habits.filter((h) => h.status === 'ACTIVE').length}
            </span>
            <span className="report-stat-lbl">Active Habits Tracked</span>
          </div>
        </div>

        {/* Financial Section */}
        <div className="report-block">
          <div className="report-block-title">
            <TrendingDown size={16} /> Financial Overview
          </div>
          <table className="report-table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>Amount</th>
                <th>Analysis</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Total Inflows (Income)</td>
                <td style={{ fontWeight: 600 }}>₹{(summary?.totalIncome || 0).toLocaleString('en-IN')}</td>
                <td style={{ color: 'var(--text-tertiary)' }}>Baseline revenue</td>
              </tr>
              <tr>
                <td>Total Outflows (Expenses)</td>
                <td style={{ fontWeight: 600 }}>₹{(summary?.totalExpense || 0).toLocaleString('en-IN')}</td>
                <td style={{ color: 'var(--text-tertiary)' }}>{expenses.length} transaction entries</td>
              </tr>
              <tr>
                <td>Net Capital Retained</td>
                <td style={{ fontWeight: 600, color: '#10b981' }}>
                  ₹{(summary?.netSavings || 0).toLocaleString('en-IN')}
                </td>
                <td style={{ color: 'var(--text-tertiary)' }}>
                  {summary && summary.netSavings >= 0 ? 'Surplus positive' : 'Deficit'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Habits Section */}
        <div className="report-block">
          <div className="report-block-title">
            <Flame size={16} /> Habit Discipline
          </div>
          <table className="report-table">
            <thead>
              <tr>
                <th>Habit Name</th>
                <th>Frequency</th>
                <th>Current Streak</th>
                <th>Best Streak</th>
              </tr>
            </thead>
            <tbody>
              {habits.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-tertiary)' }}>
                    No habits on record
                  </td>
                </tr>
              ) : (
                habits.map((h) => (
                  <tr key={h.id}>
                    <td style={{ fontWeight: 500 }}>{h.name}</td>
                    <td>{h.frequency}</td>
                    <td>{h.currentStreak || 0} days</td>
                    <td>{h.longestStreak || 0} days</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
