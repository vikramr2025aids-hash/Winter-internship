import { z } from 'zod'

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions'

const StreamChunkSchema = z.object({
  choices: z
    .array(
      z.object({
        delta: z.object({
          content: z.string().optional(),
        }),
      })
    )
    .min(1),
})

export function isGroqConfigured() {
  const key = import.meta.env.VITE_GROQ_API_KEY
  return typeof key === 'string' && key.trim().length > 0
}

/**
 * Safely streams workspace insights from the Groq Chat Completions API
 * with timeout, abort signal, and Zod chunk validation.
 */
export async function streamWorkspaceInsights(
  tasks,
  { model = 'openai/gpt-oss-20b', signal, onChunk } = {}
) {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Groq API key is not configured. Add VITE_GROQ_API_KEY to Frontend/.env.local.')
  }

  const taskSummary = tasks
    .map((t) => `- [${t.completed ? 'Done' : 'Open'}] (${t.priority}) ${t.title} — ${t.assignee}`)
    .join('\n')

  const timeoutController = new AbortController()
  const timeoutId = setTimeout(() => timeoutController.abort(), 20000)

  const onExternalAbort = () => timeoutController.abort()
  signal?.addEventListener('abort', onExternalAbort, { once: true })

  try {
    const response = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 400,
        stream: true,
        messages: [
          {
            role: 'system',
            content:
              'You are PulseWorks AI, a concise workspace productivity assistant. Give 3 short, actionable bullet points based on the user tasks. Format each as "- **Topic:** action".',
          },
          {
            role: 'user',
            content: `Here are the current workspace tasks:\n${taskSummary || 'No tasks yet.'}`,
          },
        ],
      }),
      signal: timeoutController.signal,
    })

    if (!response.ok) {
      let message = `Groq API error (${response.status})`
      try {
        const errBody = await response.json()
        if (errBody?.error?.message) message = errBody.error.message
      } catch {
        // ignore JSON parse error
      }
      throw new Error(message)
    }

    const reader = response.body?.getReader()
    if (!reader) {
      throw new Error('Streaming is not supported in this browser.')
    }

    const decoder = new TextDecoder()
    let buffer = ''
    let fullText = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || !trimmed.startsWith('data:')) continue
        const payload = trimmed.slice(5).trim()
        if (payload === '[DONE]') return fullText

        try {
          const parsed = StreamChunkSchema.safeParse(JSON.parse(payload))
          if (parsed.success) {
            const delta = parsed.data.choices[0].delta.content
            if (delta) {
              fullText += delta
              onChunk?.(fullText)
            }
          }
        } catch {
          // ignore malformed partial SSE line
        }
      }
    }

    return fullText
  } finally {
    clearTimeout(timeoutId)
    signal?.removeEventListener('abort', onExternalAbort)
  }
}
