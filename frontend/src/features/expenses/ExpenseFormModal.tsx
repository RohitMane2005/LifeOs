import { useState } from 'react'
import { X } from 'lucide-react'
import { transactionsApi } from '../../services/endpoints'
import type { TransactionResponse, CategoryResponse, CreateTransactionRequest } from '../../services/endpoints'

interface Props {
  transaction: TransactionResponse | null
  categories: CategoryResponse[]
  onClose: () => void
  onSave: () => void
}

const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Net Banking', 'Wallet', 'Other']

export default function ExpenseFormModal({ transaction, categories, onClose, onSave }: Props) {
  const isEditing = !!transaction
  const [type, setType] = useState<'INCOME' | 'EXPENSE'>(transaction?.transactionType || 'EXPENSE')
  const [amount, setAmount] = useState(transaction?.amount?.toString() || '')
  const [categoryId, setCategoryId] = useState<string>(transaction?.categoryId?.toString() || '')
  const [description, setDescription] = useState(transaction?.description || '')
  const [date, setDate] = useState(transaction?.transactionDate || new Date().toISOString().split('T')[0])
  const [paymentMethod, setPaymentMethod] = useState(transaction?.paymentMethod || '')
  const [notes, setNotes] = useState(transaction?.notes || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const filteredCategories = categories.filter(c => c.transactionType === type)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount')
      return
    }

    setSaving(true)
    setError(null)

    const data: CreateTransactionRequest = {
      transactionType: type,
      amount: parseFloat(amount),
      categoryId: categoryId ? parseInt(categoryId) : undefined,
      description: description || undefined,
      transactionDate: date,
      paymentMethod: paymentMethod || undefined,
      notes: notes || undefined,
    }

    try {
      if (isEditing) {
        await transactionsApi.update(transaction!.id, data)
      } else {
        await transactionsApi.create(data)
      }
      onSave()
    } catch {
      setError('Failed to save transaction')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{isEditing ? 'Edit Transaction' : 'Add Transaction'}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div className="form-error" style={{ marginBottom: 'var(--space-4)' }}>{error}</div>
          )}

          <div className="flex flex-col gap-4">
            {/* Type toggle */}
            <div className="form-group">
              <label className="form-label">Type</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  className={`btn btn-sm ${type === 'EXPENSE' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => { setType('EXPENSE'); setCategoryId('') }}
                >
                  Expense
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${type === 'INCOME' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => { setType('INCOME'); setCategoryId('') }}
                >
                  Income
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Amount (₹)</label>
              <input
                className="form-input"
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0"
                min="0"
                step="1"
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
              >
                <option value="">Select category</option>
                {filteredCategories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <input
                className="form-input"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="e.g., Lunch at cafe"
              />
            </div>

            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  className="form-input"
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <select
                  className="form-select"
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value)}
                >
                  <option value="">Select method</option>
                  {PAYMENT_METHODS.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea
                className="form-textarea"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Optional notes..."
                rows={2}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
