import { ref } from 'vue'
import type { AnalysisResult } from '@/types'
import { parseWhatsAppChat, analyzeChat } from '@/services'

const analysisData = ref<AnalysisResult | null>(null)
const isLoading = ref(false)
const error = ref<string | null>(null)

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
   * Clear the current analysis data.
   */
  const clearAnalysis = () => {
    analysisData.value = null
    error.value = null
  }

  return {
    analysisData,
    isLoading,
    error,
    uploadAndAnalyze,
    clearAnalysis,
  }
}
