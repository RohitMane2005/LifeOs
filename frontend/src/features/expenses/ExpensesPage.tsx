import { useState, useEffect, useCallback, useMemo } from 'react'
import { Plus, ArrowUpRight, ArrowDownLeft, Trash2, Edit2 } from 'lucide-react'
import { transactionsApi } from '../../services/endpoints'
import type { TransactionResponse, CategoryResponse, MonthlySummary } from '../../services/endpoints'
import ExpenseFormModal from './ExpenseFormModal'
import './ExpensesPage.css'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

function getMonthRange(offset: number = 0): { start: string; end: string; label: string } {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0)
  const end = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`
  const label = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  return { start, end, label }
}

export default function ExpensesPage() {
  const [transactions, setTransactions] = useState<TransactionResponse[]>([])
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [summary, setSummary] = useState<MonthlySummary | null>(null)
  const [monthOffset, setMonthOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingTx, setEditingTx] = useState<TransactionResponse | null>(null)
  const [filter, setFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL')
  const [error, setError] = useState<string | null>(null)

  const { start, end, label: monthLabel } = useMemo(() => getMonthRange(monthOffset), [monthOffset])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [txRes, catRes, sumRes] = await Promise.all([
        transactionsApi.getAll(start, end),
        transactionsApi.getCategories(),
        transactionsApi.getSummary(start, end),
      ])
      setTransactions(txRes.data)
      setCategories(catRes.data)
      setSummary(sumRes.data)
      setError(null)
    } catch {
      setError('Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [start, end])

  useEffect(() => { fetchData() }, [fetchData])

  const handleDelete = async (id: number) => {
    try {
      await transactionsApi.delete(id)
      await fetchData()
    } catch {
      setError('Failed to delete transaction')
    }
  }

  const handleFormSave = async () => {
    setShowForm(false)
    setEditingTx(null)
    await fetchData()
  }

  const filteredTxs = filter === 'ALL'
    ? transactions
    : transactions.filter(t => t.transactionType === filter)

  // Group by date
  const grouped = useMemo(() => {
    const map = new Map<string, TransactionResponse[]>()
    filteredTxs.forEach(tx => {
      const key = tx.transactionDate
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(tx)
    })
    return Array.from(map.entries())
  }, [filteredTxs])

  const canGoForward = monthOffset < 0

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ padding: 'var(--space-16)' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  return (
    <div className="expenses-page">
      {/* Header */}
      <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-6)' }}>
        <h1 className="text-2xl font-semibold">Expenses</h1>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditingTx(null); setShowForm(true) }}>
          <Plus size={16} />
          Add Transaction
        </button>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 'var(--space-4)', padding: 'var(--space-3)' }}>
          <span className="text-sm">⚠ {error}</span>
        </div>
      )}

      {/* Month navigator */}
      <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-5)' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => setMonthOffset(m => m - 1)}>
          ← Previous
        </button>
        <span className="text-base font-semibold">{monthLabel}</span>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setMonthOffset(m => m + 1)}
          disabled={!canGoForward}
        >
          Next →
        </button>
      </div>

      {/* Summary cards */}
      {summary && (
        <div className="expenses-summary">
          <div className="summary-card">
            <span className="summary-label">Income</span>
            <span className="summary-value income">{formatCurrency(summary.totalIncome)}</span>
          </div>
          <div className="summary-card">
            <span className="summary-label">Expenses</span>
            <span className="summary-value expense">{formatCurrency(summary.totalExpense)}</span>
          </div>
          <div className="summary-card">
            <span className="summary-label">Net Savings</span>
            <span className={`summary-value ${summary.netSavings >= 0 ? 'income' : 'expense'}`}>
              {formatCurrency(summary.netSavings)}
            </span>
          </div>
          <div className="summary-card">
            <span className="summary-label">Savings Rate</span>
            <span className="summary-value">{summary.savingsRate}%</span>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="expenses-filter">
        {(['ALL', 'EXPENSE', 'INCOME'] as const).map(f => (
          <button
            key={f}
            className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setFilter(f)}
          >
            {f === 'ALL' ? 'All' : f === 'EXPENSE' ? 'Expenses' : 'Income'}
          </button>
        ))}
      </div>

      {/* Transaction list */}
      {filteredTxs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">💰</div>
          <div className="empty-state-title">No transactions this month</div>
          <p className="empty-state-text">
            Add your first transaction to start tracking.
          </p>
        </div>
      ) : (
        <div className="transactions-list">
          {grouped.map(([date, txs]) => (
            <div key={date} className="transactions-group">
              <div className="transactions-date">{formatDate(date)}</div>
              {txs.map(tx => (
                <div key={tx.id} className="transaction-row">
                  <div className={`transaction-icon ${tx.transactionType.toLowerCase()}`}>
                    {tx.transactionType === 'INCOME'
                      ? <ArrowDownLeft size={16} />
                      : <ArrowUpRight size={16} />}
                  </div>
                  <div className="transaction-info">
                    <div className="transaction-desc">
                      {tx.description || tx.categoryName || 'Transaction'}
                    </div>
                    <div className="text-xs text-muted">
                      {tx.categoryName}
                      {tx.paymentMethod && ` · ${tx.paymentMethod}`}
                    </div>
                  </div>
                  <div className={`transaction-amount ${tx.transactionType.toLowerCase()}`}>
                    {tx.transactionType === 'INCOME' ? '+' : '−'}
                    {formatCurrency(tx.amount)}
                  </div>
                  <div className="transaction-actions">
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => { setEditingTx(tx); setShowForm(true) }}
                      aria-label="Edit"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDelete(tx.id)}
                      aria-label="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showForm && (
        <ExpenseFormModal
          transaction={editingTx}
          categories={categories}
          onClose={() => { setShowForm(false); setEditingTx(null) }}
          onSave={handleFormSave}
        />
      )}
    </div>
  )
}
