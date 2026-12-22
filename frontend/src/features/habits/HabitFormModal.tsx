import { useState } from 'react'
import { X } from 'lucide-react'
import { habitsApi } from '../../services/endpoints'
import type { Habit, CreateHabitRequest } from '../../types'

interface HabitFormModalProps {
  habit: Habit | null
  onClose: () => void
  onSave: () => void
}

const CATEGORIES = ['Health', 'Learning', 'Fitness', 'Personal', 'Work', 'Creative', 'Other']

export default function HabitFormModal({ habit, onClose, onSave }: HabitFormModalProps) {
  const isEditing = !!habit
  const [name, setName] = useState(habit?.name || '')
  const [description, setDescription] = useState(habit?.description || '')
  const [category, setCategory] = useState(habit?.category || '')
  const [trackingType, setTrackingType] = useState<'BOOLEAN' | 'COUNT' | 'DURATION'>(
    habit?.trackingType || 'BOOLEAN'
  )
  const [targetValue, setTargetValue] = useState(habit?.targetValue?.toString() || '')
  const [unit, setUnit] = useState(habit?.unit || '')
  const [frequency, setFrequency] = useState<'DAILY' | 'WEEKDAYS' | 'WEEKLY' | 'CUSTOM'>(
    habit?.frequency || 'DAILY'
  )
  const [scheduleDays, setScheduleDays] = useState(habit?.scheduleDays || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Name is required')
      return
    }

    setSaving(true)
    setError(null)

    const data: CreateHabitRequest = {
      name: name.trim(),
      description: description.trim() || undefined,
      category: category || undefined,
      trackingType,
      targetValue: targetValue ? parseFloat(targetValue) : undefined,
      unit: unit || undefined,
      frequency,
      scheduleDays: frequency === 'CUSTOM' ? scheduleDays : undefined,
    }

    try {
      if (isEditing) {
        await habitsApi.update(habit!.id, data)
      } else {
        await habitsApi.create(data)
      }
      onSave()
    } catch (err) {
      setError('Failed to save habit')
    } finally {
      setSaving(false)
    }
  }

  const weekDays = [
    { value: '1', label: 'Mon' },
    { value: '2', label: 'Tue' },
    { value: '3', label: 'Wed' },
    { value: '4', label: 'Thu' },
    { value: '5', label: 'Fri' },
    { value: '6', label: 'Sat' },
    { value: '7', label: 'Sun' },
  ]

  const toggleDay = (day: string) => {
    const current = scheduleDays ? scheduleDays.split(',') : []
    if (current.includes(day)) {
      setScheduleDays(current.filter(d => d !== day).join(','))
    } else {
      setScheduleDays([...current, day].sort().join(','))
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{isEditing ? 'Edit Habit' : 'New Habit'}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div className="form-error" style={{ marginBottom: 'var(--space-4)' }}>
              {error}
            </div>
          )}

          <div className="flex flex-col gap-4">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                className="form-input"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g., Morning exercise"
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Optional details..."
                rows={2}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={category}
                onChange={e => setCategory(e.target.value)}
              >
                <option value="">Select category</option>
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Tracking type</label>
              <select
                className="form-select"
                value={trackingType}
                onChange={e => setTrackingType(e.target.value as typeof trackingType)}
              >
                <option value="BOOLEAN">Yes / No</option>
                <option value="COUNT">Count (number)</option>
                <option value="DURATION">Duration (minutes)</option>
              </select>
            </div>

            {trackingType !== 'BOOLEAN' && (
              <div className="grid grid-cols-2">
                <div className="form-group">
                  <label className="form-label">Target</label>
                  <input
                    className="form-input"
                    type="number"
                    value={targetValue}
                    onChange={e => setTargetValue(e.target.value)}
                    placeholder="e.g., 30"
                    min="0"
                    step="any"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input
                    className="form-input"
                    value={unit}
                    onChange={e => setUnit(e.target.value)}
                    placeholder={trackingType === 'DURATION' ? 'minutes' : 'e.g., pages'}
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Frequency</label>
              <select
                className="form-select"
                value={frequency}
                onChange={e => setFrequency(e.target.value as typeof frequency)}
              >
                <option value="DAILY">Every day</option>
                <option value="WEEKDAYS">Weekdays (Mon–Fri)</option>
                <option value="WEEKLY">Weekly</option>
                <option value="CUSTOM">Custom days</option>
              </select>
            </div>

            {frequency === 'CUSTOM' && (
              <div className="form-group">
                <label className="form-label">Select days</label>
                <div className="flex gap-2">
                  {weekDays.map(d => (
                    <button
                      key={d.value}
                      type="button"
                      className={`btn btn-sm ${
                        scheduleDays.split(',').includes(d.value) ? 'btn-primary' : 'btn-secondary'
                      }`}
                      onClick={() => toggleDay(d.value)}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
