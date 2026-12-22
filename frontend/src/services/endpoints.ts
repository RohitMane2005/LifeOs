import { api } from './api-client'
import type { ApiResponse, Habit, HabitLog, CreateHabitRequest, LogHabitRequest } from '../types'

export const habitsApi = {
  getAll(activeOnly = true) {
    return api.get<ApiResponse<Habit[]>>('/habits', { activeOnly })
  },
  getById(id: number) {
    return api.get<ApiResponse<Habit>>(`/habits/${id}`)
  },
  create(data: CreateHabitRequest) {
    return api.post<ApiResponse<Habit>>('/habits', data)
  },
  update(id: number, data: Partial<CreateHabitRequest> & { status?: string }) {
    return api.patch<ApiResponse<Habit>>(`/habits/${id}`, data)
  },
  log(id: number, data: LogHabitRequest) {
    return api.post<ApiResponse<HabitLog>>(`/habits/${id}/logs`, data)
  },
  getLogs(id: number, start: string, end: string) {
    return api.get<ApiResponse<HabitLog[]>>(`/habits/${id}/logs`, { start, end })
  },
}

// ---- Expenses / Transactions ----

export interface TransactionResponse {
  id: number
  transactionType: 'INCOME' | 'EXPENSE'
  amount: number
  categoryId: number | null
  categoryName: string | null
  description: string | null
  transactionDate: string
  paymentMethod: string | null
  notes: string | null
  isRecurring: boolean
}

export interface CreateTransactionRequest {
  transactionType: 'INCOME' | 'EXPENSE'
  amount: number
  categoryId?: number
  description?: string
  transactionDate?: string
  paymentMethod?: string
  notes?: string
}

export interface CategoryResponse {
  id: number
  name: string
  icon: string | null
  transactionType: 'INCOME' | 'EXPENSE'
}

export interface MonthlySummary {
  totalIncome: number
  totalExpense: number
  netSavings: number
  savingsRate: number
}

export const transactionsApi = {
  getAll(start?: string, end?: string) {
    return api.get<ApiResponse<TransactionResponse[]>>('/transactions', { start, end })
  },
  create(data: CreateTransactionRequest) {
    return api.post<ApiResponse<TransactionResponse>>('/transactions', data)
  },
  update(id: number, data: Partial<CreateTransactionRequest>) {
    return api.patch<ApiResponse<TransactionResponse>>(`/transactions/${id}`, data)
  },
  delete(id: number) {
    return api.delete<void>(`/transactions/${id}`)
  },
  getSummary(start: string, end: string) {
    return api.get<ApiResponse<MonthlySummary>>('/transactions/summary', { start, end })
  },
  getCategories() {
    return api.get<ApiResponse<CategoryResponse[]>>('/categories')
  },
}

// ---- Tasks ----

export interface TaskResponse {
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
  sortOrder: number
  isOverdue: boolean
}

export interface CreateTaskRequest {
  title: string
  description?: string
  priority?: string
  dueDate?: string
  category?: string
  projectId?: number
}

export const tasksApi = {
  getAll(includeCompleted = false) {
    return api.get<ApiResponse<TaskResponse[]>>('/tasks', { includeCompleted })
  },
  create(data: CreateTaskRequest) {
    return api.post<ApiResponse<TaskResponse>>('/tasks', data)
  },
  update(id: number, data: Partial<CreateTaskRequest> & { status?: string }) {
    return api.patch<ApiResponse<TaskResponse>>(`/tasks/${id}`, data)
  },
  delete(id: number) {
    return api.delete<void>(`/tasks/${id}`)
  },
}

// ---- Goals ----

export interface GoalResponse {
  id: number
  title: string
  description: string | null
  type: 'NUMERIC' | 'BOOLEAN' | 'MILESTONE'
  targetValue: number | null
  currentValue: number | null
  unit: string | null
  startDate: string | null
  targetDate: string | null
  status: 'ACTIVE' | 'COMPLETED' | 'ABANDONED' | 'PAUSED'
  category: string | null
  progressPercent: number
  daysRemaining: number
}

export interface CreateGoalRequest {
  title: string
  description?: string
  type: string
  targetValue?: number
  unit?: string
  targetDate?: string
  category?: string
}

export const goalsApi = {
  getAll(activeOnly = true) {
    return api.get<ApiResponse<GoalResponse[]>>('/goals', { activeOnly })
  },
  create(data: CreateGoalRequest) {
    return api.post<ApiResponse<GoalResponse>>('/goals', data)
  },
  update(id: number, data: Record<string, any>) {
    return api.patch<ApiResponse<GoalResponse>>(`/goals/${id}`, data)
  },
  delete(id: number) {
    return api.delete<void>(`/goals/${id}`)
  },
}

// ---- Journal ----

export interface JournalResponse {
  id: number
  entryDate: string
  title: string | null
  content: string | null
  mood: string | null
  energy: number | null
  goalId: number | null
  projectId: number | null
  createdAt: string
  updatedAt: string
}

export interface SaveJournalRequest {
  entryDate: string
  title?: string
  content?: string
  mood?: string
  energy?: number
  goalId?: number
  projectId?: number
}

export const journalApi = {
  getAll(start?: string, end?: string) {
    return api.get<ApiResponse<JournalResponse[]>>('/journal', { start, end })
  },
  getByDate(date: string) {
    return api.get<ApiResponse<JournalResponse | null>>('/journal/by-date', { date })
  },
  save(data: SaveJournalRequest) {
    return api.post<ApiResponse<JournalResponse>>('/journal', data)
  },
  delete(id: number) {
    return api.delete<void>(`/journal/${id}`)
  },
}

