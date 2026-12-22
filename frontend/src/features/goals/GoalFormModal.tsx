import { useState } from 'react'
import { X } from 'lucide-react'
import { goalsApi, type GoalResponse, type CreateGoalRequest } from '../../services/endpoints'

interface Props {
  goal: GoalResponse | null
  onClose: () => void
  onSave: () => void
}

const CATEGORIES = ['Health', 'Finance', 'Career', 'Learning', 'Personal', 'Fitness', 'Social', 'Other']

export default function GoalFormModal({ goal, onClose, onSave }: Props) {
  const isEditing = !!goal
  const [title, setTitle] = useState(goal?.title || '')
  const [description, setDescription] = useState(goal?.description || '')
  const [type, setType] = useState(goal?.type || 'NUMERIC')
  const [targetValue, setTargetValue] = useState(goal?.targetValue?.toString() || '')
  const [currentValue, setCurrentValue] = useState(goal?.currentValue?.toString() || '0')
  const [unit, setUnit] = useState(goal?.unit || '')
  const [targetDate, setTargetDate] = useState(goal?.targetDate || '')
  const [category, setCategory] = useState(goal?.category || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Title is required')
      return
    }

    setSaving(true)
    setError(null)

    try {
      if (isEditing) {
        await goalsApi.update(goal!.id, {
          title: title.trim(),
          description: description.trim() || undefined,
          targetValue: targetValue ? parseFloat(targetValue) : undefined,
          currentValue: currentValue ? parseFloat(currentValue) : undefined,
          unit: unit || undefined,
          targetDate: targetDate || undefined,
          category: category || undefined,
        })
      } else {
        const data: CreateGoalRequest = {
          title: title.trim(),
          description: description.trim() || undefined,
          type: type as any,
          targetValue: targetValue ? parseFloat(targetValue) : undefined,
          unit: unit || undefined,
          targetDate: targetDate || undefined,
          category: category || undefined,
        }
        await goalsApi.create(data)
      }
      onSave()
    } catch {
      setError('Failed to save goal')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{isEditing ? 'Edit Goal' : 'New Goal'}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div className="form-error" style={{ marginBottom: 'var(--space-4)' }}>{error}</div>
          )}

          <div className="flex flex-col gap-4">
            <div className="form-group">
              <label className="form-label">Title</label>
              <input
                className="form-input"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g., Save ₹1,00,000"
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Why is this goal important?"
                rows={2}
              />
            </div>

            {!isEditing && (
              <div className="form-group">
                <label className="form-label">Type</label>
                <div className="flex gap-2">
                  {(['NUMERIC', 'BOOLEAN', 'MILESTONE'] as const).map(t => (
                    <button
                      key={t}
                      type="button"
                      className={`btn btn-sm ${type === t ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setType(t)}
                    >
                      {t === 'NUMERIC' ? 'Numeric' : t === 'BOOLEAN' ? 'Yes/No' : 'Milestone'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(type === 'NUMERIC') && (
              <div className="grid grid-cols-2">
                <div className="form-group">
                  <label className="form-label">Target Value</label>
                  <input
                    className="form-input"
                    type="number"
                    value={targetValue}
                    onChange={e => setTargetValue(e.target.value)}
                    placeholder="100000"
                  />
                </div>
                {isEditing && (
                  <div className="form-group">
                    <label className="form-label">Current Value</label>
                    <input
                      className="form-input"
                      type="number"
                      value={currentValue}
                      onChange={e => setCurrentValue(e.target.value)}
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input
                    className="form-input"
                    value={unit}
                    onChange={e => setUnit(e.target.value)}
                    placeholder="e.g., ₹, km, books"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input
                  className="form-input"
                  type="date"
                  value={targetDate}
                  onChange={e => setTargetDate(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  <option value="">No category</option>
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
