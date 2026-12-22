export interface Habit {
  id: number
  name: string
  description: string | null
  category: string | null
  trackingType: 'BOOLEAN' | 'COUNT' | 'DURATION'
  targetValue: number | null
  unit: string | null
  frequency: 'DAILY' | 'WEEKDAYS' | 'WEEKLY' | 'CUSTOM'
  scheduleDays: string | null
  startDate: string
  endDate: string | null
  status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED'
  sortOrder: number
  currentStreak: number
  longestStreak: number
  completionRate: number
  totalCompleted: number
  completedToday: boolean
}

export interface HabitLog {
  id: number
  habitId: number
  scheduledDate: string
  value: number | null
  completed: boolean
  note: string | null
}

export interface CreateHabitRequest {
  name: string
  description?: string
  category?: string
  trackingType?: 'BOOLEAN' | 'COUNT' | 'DURATION'
  targetValue?: number
  unit?: string
  frequency: 'DAILY' | 'WEEKDAYS' | 'WEEKLY' | 'CUSTOM'
  scheduleDays?: string
  startDate?: string
  endDate?: string
}

export interface LogHabitRequest {
  date: string
  completed: boolean
  value?: number
  note?: string
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  message: string | null
  timestamp: string
}

export interface Transaction {
  id: number
  type: 'INCOME' | 'EXPENSE'
  amount: number
  categoryId: number | null
  categoryName?: string
  description: string | null
  transactionDate: string
  paymentMethod: string | null
  notes: string | null
}

export interface Task {
  id: number
  title: string
  description: string | null
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  dueDate: string | null
  projectId: number | null
  category: string | null
  isRecurring: boolean
  completedAt: string | null
}

export interface Goal {
  id: number
  title: string
  description: string | null
  startDate: string
  targetDate: string | null
  status: 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' | 'ARCHIVED'
  targetValue: number | null
  currentValue: number
  unit: string | null
}
