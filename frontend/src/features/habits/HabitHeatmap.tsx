import { useState, useEffect } from 'react'
import { habitsApi } from '../../services/endpoints'
import type { Habit, HabitLog } from '../../types'
import './HabitHeatmap.css'

interface HabitHeatmapProps {
  habit: Habit
}

export default function HabitHeatmap({ habit }: HabitHeatmapProps) {
  const [logs, setLogs] = useState<HabitLog[]>([])
  const [loading, setLoading] = useState(true)
  const [monthOffset, setMonthOffset] = useState(0)

  const now = new Date()
  const viewDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1)
  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()

  const monthName = viewDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

  useEffect(() => {
    async function fetchLogs() {
      setLoading(true)
      const start = new Date(year, month, 1)
      const end = new Date(year, month + 1, 0)

      const startStr = formatDate(start)
      const endStr = formatDate(end)

      try {
        const res = await habitsApi.getLogs(habit.id, startStr, endStr)
        setLogs(res.data)
      } catch {
        setLogs([])
      } finally {
        setLoading(false)
      }
    }
    fetchLogs()
  }, [habit.id, year, month])

  // Build calendar grid
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const daysInMonth = lastDay.getDate()

  // Monday = 0, Sunday = 6
  const startDow = (firstDay.getDay() + 6) % 7

  const logMap = new Map<string, HabitLog>()
  logs.forEach(l => logMap.set(l.scheduledDate, l))

  const today = new Date()
  const todayStr = formatDate(today)

  const weeks: (number | null)[][] = []
  let week: (number | null)[] = Array(startDow).fill(null)

  for (let d = 1; d <= daysInMonth; d++) {
    week.push(d)
    if (week.length === 7) {
      weeks.push(week)
      week = []
    }
  }
  if (week.length > 0) {
    while (week.length < 7) week.push(null)
    weeks.push(week)
  }

  const canGoForward = monthOffset < 0

  return (
    <div className="heatmap-container">
      <div className="heatmap-header">
        <h3 className="text-md font-semibold">{habit.name} — Calendar</h3>
        <div className="flex items-center gap-2">
          <button className="btn btn-ghost btn-sm" onClick={() => setMonthOffset(m => m - 1)}>
            ←
          </button>
          <span className="text-sm font-medium">{monthName}</span>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setMonthOffset(m => m + 1)}
            disabled={!canGoForward}
          >
            →
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center" style={{ padding: 'var(--space-6)' }}>
          <div className="loading-spinner" />
        </div>
      ) : (
        <div className="heatmap-grid">
          {/* Day labels */}
          <div className="heatmap-day-labels">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
              <div key={d} className="heatmap-day-label">{d}</div>
            ))}
          </div>

          {/* Calendar */}
          {weeks.map((weekDays, wi) => (
            <div key={wi} className="heatmap-week">
              {weekDays.map((day, di) => {
                if (day === null) {
                  return <div key={di} className="heatmap-cell empty" />
                }

                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                const log = logMap.get(dateStr)
                const isFuture = dateStr > todayStr
                const isToday = dateStr === todayStr

                let cellClass = 'heatmap-cell'
                if (isFuture) {
                  cellClass += ' future'
                } else if (log?.completed) {
                  cellClass += ' completed'
                } else if (log && !log.completed) {
                  cellClass += ' missed'
                } else {
                  cellClass += ' none'
                }
                if (isToday) cellClass += ' today'

                return (
                  <div key={di} className={cellClass} title={dateStr}>
                    <span className="heatmap-day-num">{day}</span>
                  </div>
                )
              })}
            </div>
          ))}

          {/* Legend */}
          <div className="heatmap-legend">
            <div className="heatmap-legend-item">
              <div className="heatmap-cell-sample completed" /> Completed
            </div>
            <div className="heatmap-legend-item">
              <div className="heatmap-cell-sample missed" /> Missed
            </div>
            <div className="heatmap-legend-item">
              <div className="heatmap-cell-sample none" /> No log
            </div>
          </div>
        </div>
      )}

      {/* Stats row */}
      <div className="heatmap-stats">
        <div className="metric">
          <span className="metric-label">Current Streak</span>
          <span className="metric-value text-xl">{habit.currentStreak}</span>
        </div>
        <div className="metric">
          <span className="metric-label">Longest Streak</span>
          <span className="metric-value text-xl">{habit.longestStreak}</span>
        </div>
        <div className="metric">
          <span className="metric-label">Completion Rate</span>
          <span className="metric-value text-xl">{habit.completionRate}%</span>
        </div>
        <div className="metric">
          <span className="metric-label">Total Completed</span>
          <span className="metric-value text-xl">{habit.totalCompleted}</span>
        </div>
      </div>
    </div>
  )
}

function formatDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
