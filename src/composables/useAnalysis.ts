import { ref } from 'vue'
import type { AnalysisResult } from '@/types'
import { parseWhatsAppChat, analyzeChat, parseInstagramMessagesFromText } from '@/services'

const analysisData = ref<AnalysisResult | null>(null)
const allAnalysisData = ref<AnalysisResult | null>(null)
const isLoading = ref(false)
const error = ref<string | null>(null)
const parsedChats = ref<Array<{ id: string; label: string; messageCount: number; participants: string[]; messages: any[] }>>([])

export function useAnalysis() {
  /**
   * Read a file as text.
   */
  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsText(file)
    })
  }

  /**
   * Upload and analyze a WhatsApp chat export file.
   * All processing is done locally in the browser.
   */
  const uploadAndAnalyze = async (file: File): Promise<boolean> => {
    isLoading.value = true
    error.value = null

    try {
      // Read the file content
      const content = await readFileAsText(file)

      if (!content.trim()) {
        throw new Error('The file appears to be empty')
      }

      // Parse the WhatsApp chat export
      const { messages, participants } = parseWhatsAppChat(content)

      if (messages.length === 0) {
        throw new Error(
          'No messages found in the file. Please make sure you uploaded a valid WhatsApp chat export.'
        )
      }

      if (participants.length === 0) {
        throw new Error('No participants found in the chat')
      }

      // Analyze the parsed messages
      analysisData.value = analyzeChat(messages, participants)

      return true
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'An error occurred while analyzing the chat'
      return false
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Upload and analyze an Instagram export ZIP using a streaming worker.
   * This reads only message JSON files and avoids loading the whole ZIP into memory.
   */
  const uploadAndAnalyzeZip = async (file: File): Promise<boolean> => {
    isLoading.value = true
    error.value = null

    try {
      // Create worker that streams entries
      const worker = new Worker(new URL('../workers/zipReaderWorker.ts', import.meta.url), { type: 'module' })

      // collect messages per chatKey
      const chats: Map<string, { messages: any[]; participants: Set<string>; filenames: Set<string> }> = new Map()

      return await new Promise<boolean>((resolve) => {
        worker.addEventListener('message', (ev: MessageEvent) => {
          const data = ev.data
          if (!data) return

          if (data.type === 'entry') {
            // parse text into messages and merge into the corresponding chat
            const chatKey = data.chatKey || 'unknown'
            try {
              const { messages, participants } = parseInstagramMessagesFromText(data.text)
              let entry = chats.get(chatKey)
              if (!entry) {
                entry = { messages: [], participants: new Set(), filenames: new Set() }
                chats.set(chatKey, entry)
              }
              entry.messages.push(...messages)
              participants.forEach((p: string) => entry!.participants.add(p))
              entry.filenames.add(data.filename)
            } catch (e: any) {
              // ignore malformed entry but warn
              // eslint-disable-next-line no-console
              console.warn('Failed to parse entry', data.filename, e)
            }
          } else if (data.type === 'entry-error') {
            // log and continue
            // eslint-disable-next-line no-console
            console.warn('Entry error', data.filename, data.message)
          } else if (data.type === 'error') {
            error.value = data.message || 'Worker error'
            worker.terminate()
            isLoading.value = false
            resolve(false)
          } else if (data.type === 'done') {
            worker.terminate()

            if (chats.size === 0) {
              error.value = 'No message JSON files found in the ZIP.'
              isLoading.value = false
              resolve(false)
              return
            }

            // Build parsedChats array
            const parsed: Array<{ id: string; label: string; messageCount: number; participants: string[]; messages: any[] }> = []
            for (const [id, val] of chats) {
              // sort messages in each chat
              val.messages.sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
              const label = id.replace(/\//g, ' / ')
              parsed.push({ id, label, messageCount: val.messages.length, participants: Array.from(val.participants).sort(), messages: val.messages })
            }

            // If only one chat, analyze it immediately
            if (parsed.length === 1) {
              const p = parsed[0]
              analysisData.value = analyzeChat(p.messages, p.participants)
              isLoading.value = false
              resolve(true)
              return
            }

            // multiple chats -> expose parsedChats for selection in UI (sorted by size)
            parsed.sort((a, b) => b.messageCount - a.messageCount)
            parsedChats.value = parsed

            // Also compute combined analysis across all chats so users can view global stats
            const combinedMessages: any[] = []
            const combinedParticipantsSet: Set<string> = new Set()
            for (const p of parsed) {
              combinedMessages.push(...p.messages)
              p.participants.forEach((x) => combinedParticipantsSet.add(x))
            }
            // sort combined messages
            combinedMessages.sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
            allAnalysisData.value = analyzeChat(combinedMessages, Array.from(combinedParticipantsSet).sort())
            isLoading.value = false
            resolve(true)
          }
        })

        // Post the file to the worker
        worker.postMessage({ file })
      })
    } catch (err: any) {
      error.value = err?.message || String(err)
      isLoading.value = false
      return false
    }
  }

  /**
   * Clear the current analysis data.
   */
  const clearAnalysis = () => {
    analysisData.value = null
    error.value = null
    parsedChats.value = []
  }

  const selectChat = (chatId: string) => {
    if (chatId === 'ALL_CHATS') {
      if (!allAnalysisData.value) return false
      analysisData.value = allAnalysisData.value
      return true
    }

    const found = parsedChats.value.find((c) => c.id === chatId)
    if (!found) return false
    analysisData.value = analyzeChat(found.messages, found.participants)
    return true
  }

  const unselectChat = () => {
    // go back to the parsed chats list without clearing them
    analysisData.value = null
    return true
  }

  return {
    analysisData,
    parsedChats,
    allAnalysisData,
    isLoading,
    error,
    uploadAndAnalyze,
    uploadAndAnalyzeZip,
    selectChat,
    unselectChat,
    clearAnalysis,
  }
}
