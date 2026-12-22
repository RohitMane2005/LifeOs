import { useState, useRef, useEffect, useCallback } from 'react'
import {
  MessageCircle,
  X,
  Send,
  Bot,
  User,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Loader2,
} from 'lucide-react'
import { parseAssistantCommand, type AssistantAction } from '../../services/assistant'
import { getOpenAIKey } from '../../services/openai'
import {
  transactionsApi,
  tasksApi,
  goalsApi,
  habitsApi,
  journalApi,
  type CreateTransactionRequest,
  type CreateTaskRequest,
  type CreateGoalRequest,
  type SaveJournalRequest,
} from '../../services/endpoints'
import type { CreateHabitRequest } from '../../types'
import './AssistantBot.css'

interface ChatMessage {
  id: string
  role: 'user' | 'bot'
  text: string
  status?: 'success' | 'error' | 'info'
  timestamp: Date
}

const GREETING_MESSAGES = [
  "Hey! 👋 I'm your LifeOS assistant. Just tell me what you need — add expenses, tasks, goals, habits, or journal entries. I understand Hindi, Hinglish, and English!",
]

const ACTION_LABELS: Record<string, string> = {
  add_expense: '💸 Expense Added',
  add_income: '💰 Income Added',
  add_task: '✅ Task Created',
  add_goal: '🎯 Goal Created',
  add_habit: '🔄 Habit Created',
  add_journal: '📓 Journal Entry Saved',
}

const EXAMPLES = [
  'Add expense ₹500 for groceries',
  'Create task: finish report by Friday',
  'Set goal to read 20 books',
  'Add daily habit: meditate 10min',
  'Journal: Had a great day today',
  'Income 50000 salary',
]

export default function AssistantBot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [hasApiKey, setHasApiKey] = useState(false)
  const [showPulse, setShowPulse] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setHasApiKey(!!getOpenAIKey())
  }, [isOpen])

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          id: 'greeting',
          role: 'bot',
          text: GREETING_MESSAGES[0],
          status: 'info',
          timestamp: new Date(),
        },
      ])
    }
  }, [isOpen, messages.length])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (isOpen) {
      setShowPulse(false)
      setTimeout(() => inputRef.current?.focus(), 200)
    }
  }, [isOpen])

  const addMessage = useCallback(
    (role: 'user' | 'bot', text: string, status?: 'success' | 'error' | 'info') => {
      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-${Math.random()}`, role, text, status, timestamp: new Date() },
      ])
    },
    []
  )

  const executeAction = async (action: AssistantAction): Promise<string> => {
    const today = new Date().toISOString().split('T')[0]

    switch (action.action) {
      case 'add_expense': {
        const req: CreateTransactionRequest = {
          transactionType: 'EXPENSE',
          amount: action.amount,
          description: action.description,
          transactionDate: action.transactionDate || today,
          paymentMethod: action.paymentMethod,
          notes: action.notes,
        }
        await transactionsApi.create(req)
        return `Expense of ₹${action.amount} for "${action.description}" added.`
      }

      case 'add_income': {
        const req: CreateTransactionRequest = {
          transactionType: 'INCOME',
          amount: action.amount,
          description: action.description,
          transactionDate: action.transactionDate || today,
        }
        await transactionsApi.create(req)
        return `Income of ₹${action.amount} — "${action.description}" recorded.`
      }

      case 'add_task': {
        const req: CreateTaskRequest = {
          title: action.title,
          description: action.description,
          priority: action.priority || 'MEDIUM',
          dueDate: action.dueDate,
          category: action.category,
        }
        await tasksApi.create(req)
        return `Task "${action.title}" created${action.dueDate ? ` (due ${action.dueDate})` : ''}.`
      }

      case 'add_goal': {
        const req: CreateGoalRequest = {
          title: action.title,
          description: action.description,
          type: action.type || 'BOOLEAN',
          targetValue: action.targetValue,
          unit: action.unit,
          targetDate: action.targetDate,
          category: action.category,
        }
        await goalsApi.create(req)
        return `Goal "${action.title}" created${action.targetDate ? ` (target: ${action.targetDate})` : ''}.`
      }

      case 'add_habit': {
        const req: CreateHabitRequest = {
          name: action.name,
          description: action.description,
          frequency: action.frequency || 'DAILY',
          trackingType: action.trackingType || 'BOOLEAN',
          targetValue: action.targetValue,
          unit: action.unit,
        }
        await habitsApi.create(req)
        return `Habit "${action.name}" created (${action.frequency || 'daily'}).`
      }

      case 'add_journal': {
        const req: SaveJournalRequest = {
          entryDate: action.entryDate || today,
          title: action.title,
          content: action.content,
          mood: action.mood || 'GOOD',
          energy: action.energy || 3,
        }
        await journalApi.save(req)
        return `Journal entry "${action.title || 'Untitled'}" saved for ${action.entryDate || today}.`
      }

      case 'chat':
        return action.message || "I'm here to help!"

      default:
        return `Unknown action: ${action.action}`
    }
  }

  const handleSend = async () => {
    const text = input.trim()
    if (!text || isProcessing) return

    setInput('')
    addMessage('user', text)
    setIsProcessing(true)

    if (!hasApiKey) {
      addMessage(
        'bot',
        '🔑 No API key found. Go to **Settings → AI Journal** and add your Groq API key first.',
        'error'
      )
      setIsProcessing(false)
      return
    }

    try {
      // Build conversation history from recent messages (excluding initial greeting)
      const history = messages
        .filter((m) => m.id !== 'greeting')
        .slice(-10)
        .map((m) => ({
          role: (m.role === 'bot' ? 'assistant' : 'user') as 'assistant' | 'user',
          content: m.text,
        }))

      const result = await parseAssistantCommand(text, history)

      if (!result.success || !result.parsed) {
        addMessage('bot', result.error || 'Something went wrong. Try again.', 'error')
        setIsProcessing(false)
        return
      }

      const action = result.parsed

      if (action.action === 'chat') {
        addMessage('bot', action.message || "I'm here to help!", 'info')
      } else {
        try {
          const confirmMsg = await executeAction(action)
          const label = ACTION_LABELS[action.action] || '✓ Done'
          addMessage('bot', `${label}\n${confirmMsg}`, 'success')
        } catch (apiErr: any) {
          addMessage(
            'bot',
            `I understood your request, but failed to save it:\n${apiErr?.message || 'API error'}`,
            'error'
          )
        }
      }
    } catch (err: any) {
      addMessage('bot', `Error: ${err?.message || 'Something went wrong.'}`, 'error')
    }

    setIsProcessing(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <>
      {/* Floating Action Button */}
      <button
        className={`assistant-fab ${isOpen ? 'open' : ''} ${showPulse ? 'pulse' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title="LifeOS Assistant"
      >
        {isOpen ? <X size={22} /> : <MessageCircle size={22} />}
      </button>

      {/* Chat Panel */}
      {isOpen && (
        <div className="assistant-panel">
          {/* Panel Header */}
          <div className="assistant-header">
            <div className="assistant-header-left">
              <div className="assistant-avatar">
                <Bot size={18} />
              </div>
              <div>
                <div className="assistant-header-title">LifeOS Assistant</div>
                <div className="assistant-header-status">
                  <span className="status-dot" />
                  Online · Ready to help
                </div>
              </div>
            </div>
            <button className="assistant-close" onClick={() => setIsOpen(false)}>
              <X size={16} />
            </button>
          </div>

          {/* Messages */}
          <div className="assistant-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`assistant-msg assistant-msg-${msg.role}`}>
                <div className="assistant-msg-icon">
                  {msg.role === 'bot' ? (
                    <Bot size={14} />
                  ) : (
                    <User size={14} />
                  )}
                </div>
                <div className={`assistant-msg-bubble ${msg.status ? `msg-${msg.status}` : ''}`}>
                  {msg.status === 'success' && (
                    <CheckCircle2 size={14} className="msg-status-icon msg-success-icon" />
                  )}
                  {msg.status === 'error' && (
                    <AlertCircle size={14} className="msg-status-icon msg-error-icon" />
                  )}
                  <span className="msg-text">{msg.text}</span>
                </div>
              </div>
            ))}

            {isProcessing && (
              <div className="assistant-msg assistant-msg-bot">
                <div className="assistant-msg-icon">
                  <Bot size={14} />
                </div>
                <div className="assistant-msg-bubble msg-typing">
                  <Loader2 size={14} className="spinning" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Actions */}
          {messages.length <= 1 && (
            <div className="assistant-examples">
              <div className="assistant-examples-label">
                <Sparkles size={12} /> Try saying:
              </div>
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  className="assistant-example-chip"
                  onClick={() => {
                    setInput(ex)
                    setTimeout(() => inputRef.current?.focus(), 50)
                  }}
                >
                  {ex}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="assistant-input-bar">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a command or ask anything..."
              className="assistant-input"
              disabled={isProcessing}
            />
            <button
              className="assistant-send-btn"
              onClick={handleSend}
              disabled={!input.trim() || isProcessing}
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
