/**
 * ChatGPT Proxy Service for Journal Transformation
 *
 * Sends requests through the Spring Boot backend which proxies
 * them to ChatGPT using the user's browser session token.
 */

import { api } from './api-client'
import type { ApiResponse } from '../types'

const JOURNAL_SYSTEM_PROMPT = `You are a professional diary ghostwriter. The user will give you raw, casual journal text — possibly in Hindi, Hinglish, or any other language. Your job:

1. **Translate** everything into elegant, polished English.
2. **Rewrite** it as a refined personal diary entry — first person, reflective, eloquent.
3. Keep the emotional tone and meaning intact. Don't add invented details.
4. Use beautiful prose: varied sentence structure, vivid but natural language.
5. Structure with short paragraphs. No bullet points or headers.
6. Keep it roughly the same length or slightly longer than the original.
7. Do NOT include any meta commentary — just output the diary text directly.`

// ---- Session Token Storage ----

const STORAGE_KEY = 'lifeos_chatgpt_session'

export function getSessionToken(): string | null {
  return localStorage.getItem(STORAGE_KEY)
}

export function setSessionToken(token: string): void {
  localStorage.setItem(STORAGE_KEY, token)
}

export function removeSessionToken(): void {
  localStorage.removeItem(STORAGE_KEY)
}

// Backward compat aliases
export const getOpenAIKey = getSessionToken
export const setOpenAIKey = setSessionToken
export const removeOpenAIKey = removeSessionToken

// ---- Types ----

interface ChatGptResponse {
  text: string
}

export interface TransformResult {
  success: boolean
  text?: string
  error?: string
}

// ---- Journal Transform ----

export async function transformJournalText(rawText: string): Promise<TransformResult> {
  const sessionToken = getSessionToken()

  if (!sessionToken) {
    return {
      success: false,
      error: 'No Groq API key configured. Go to Settings → AI Journal to add your key.',
    }
  }

  if (!rawText.trim()) {
    return { success: false, error: 'Nothing to transform — write something first.' }
  }

  try {
    const result = await api.post<ApiResponse<ChatGptResponse>>('/ai/chat', {
      sessionToken,
      systemPrompt: JOURNAL_SYSTEM_PROMPT,
      message: rawText,
    })

    if (!result.success || !result.data?.text) {
      return {
        success: false,
        error: result.message || 'Failed to get response from Groq AI.',
      }
    }

    return { success: true, text: result.data.text }
  } catch (err: any) {
    const msg = err?.data?.message || err?.message || 'Failed to connect to Groq AI.'
    return { success: false, error: msg }
  }
}

export interface ChatHistoryMessage {
  role: 'user' | 'assistant'
  content: string
}

// ---- Generic Chat (used by assistant) ----

export async function sendChatMessage(
  systemPrompt: string,
  userMessage: string,
  history?: ChatHistoryMessage[]
): Promise<TransformResult> {
  const sessionToken = getSessionToken()

  if (!sessionToken) {
    return {
      success: false,
      error: 'No Groq API key configured. Go to Settings → AI Journal to add your key.',
    }
  }

  try {
    const result = await api.post<ApiResponse<ChatGptResponse>>('/ai/chat', {
      sessionToken,
      systemPrompt,
      message: userMessage,
      history: history || [],
    })

    if (!result.success || !result.data?.text) {
      return {
        success: false,
        error: result.message || 'Failed to get response from Groq AI.',
      }
    }

    return { success: true, text: result.data.text }
  } catch (err: any) {
    const msg = err?.data?.message || err?.message || 'Failed to connect to Groq AI.'
    return { success: false, error: msg }
  }
}
