/**
 * WhatsApp chat export parser.
 * Handles parsing of WhatsApp chat export text files.
 */

export interface ParsedMessage {
  timestamp: Date
  sender: string
  content: string
  isMedia: boolean
  isDeleted: boolean
  isEdited: boolean
  wordCount: number
  letterCount: number
  emojiCount: number
  linkCount: number
  emojis: string[]
}

// Common WhatsApp message pattern
// Format: DD/MM/YY, HH:MM - Sender: Message or MM/DD/YY, HH:MM - Sender: Message
const MESSAGE_PATTERN = /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)\s*-\s*([^:]+):\s*(.*)$/i

// System message indicators (messages without a sender)
const SYSTEM_INDICATORS = [
  'Messages and calls are end-to-end encrypted',
  'created group',
  'added you',
  'removed you',
  'changed the subject',
  'changed this group',
  'changed the group',
  'left',
  'joined',
  'security code changed',
  'As mensagens e as chamadas são',
  'criou o grupo',
  'adicionou você',
  'foi adicionado/a',
  'removeu você',
  'alterou o assunto',
  'saiu',
  'entrou',
  'A aguardar pela mensagem',
]

// Media message indicators
const MEDIA_INDICATORS = [
  '<Media omitted>',
  '<Média omitida>',
  'image omitted',
  'video omitted',
  'audio omitted',
  'sticker omitted',
  'GIF omitted',
  'document omitted',
  'Contact card omitted',
  'Ficheiro não revelado',
]

// Deleted message indicators
const DELETED_INDICATORS = [
  'This message was deleted',
  'You deleted this message',
  'Esta mensagem foi apagada',
  'Você apagou esta mensagem',
  'Essa mensagem foi apagada',
]

// Edited message indicators
const EDITED_INDICATOR = '<This message was edited>'
const EDITED_INDICATOR_PT = '<Esta mensagem foi editada>'

// URL regex
const URL_PATTERN = /https?:\/\/(?:[-\w.]|(?:%[\da-fA-F]{2}))+[^\s]*/g

// Emoji regex - matches most common emojis including skin tones and compound emojis
const EMOJI_PATTERN = /\p{Emoji_Presentation}|\p{Emoji}\uFE0F|\p{Emoji_Modifier_Base}\p{Emoji_Modifier}?/gu

// Date format detection
type DateFormat = 'DD/MM/YYYY' | 'MM/DD/YYYY'

export class WhatsAppParser {
  private messages: ParsedMessage[] = []
  private participants: Set<string> = new Set()
  private dateFormat: DateFormat = 'DD/MM/YYYY'

  /**
   * Parse WhatsApp chat export content.
   */
  parse(content: string): { messages: ParsedMessage[]; participants: string[] } {
    this.messages = []
    this.participants = new Set()

    const lines = content.split('\n')

    // Detect date format before processing
    this.dateFormat = this.detectDateFormat(lines)
    let currentMessage: {
      timestamp: Date
      sender: string
      content: string
    } | null = null

    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line) continue

      const parsed = this.parseLine(line)

      if (parsed) {
        // Save previous message if exists
        if (currentMessage) {
          this.finalizeMessage(currentMessage)
        }
        currentMessage = parsed
      } else if (currentMessage) {
        // Multi-line message continuation
        currentMessage.content += '\n' + line
      }
    }

    // Don't forget the last message
    if (currentMessage) {
      this.finalizeMessage(currentMessage)
    }

    return {
      messages: this.messages,
      participants: Array.from(this.participants).sort(),
    }
  }

  /**
   * Detect the date format used in the chat export.
   * Scans messages to determine if DD/MM/YYYY or MM/DD/YYYY is used.
   */
  private detectDateFormat(lines: string[]): DateFormat {
    let ddmmScore = 0
    let mmddScore = 0
    let samplesChecked = 0
    const maxSamples = 100 // Check up to 100 messages for reliable detection

    for (const rawLine of lines) {
      if (samplesChecked >= maxSamples) break

      const line = rawLine.trim()
      if (!line) continue

      const match = MESSAGE_PATTERN.exec(line)
      if (!match) continue

      const [, dateStr] = match
      const dateParts = dateStr.trim().split('/')
      if (dateParts.length !== 3) continue

      const first = parseInt(dateParts[0], 10)
      const second = parseInt(dateParts[1], 10)

      // If first number > 12, it must be a day (DD/MM/YYYY)
      if (first > 12 && first <= 31) {
        ddmmScore += 10 // Strong evidence
      }
      // If second number > 12, it must be a day (MM/DD/YYYY)
      if (second > 12 && second <= 31) {
        mmddScore += 10 // Strong evidence
      }

      samplesChecked++
    }

    // If we have clear evidence for one format, use it
    if (ddmmScore > mmddScore) {
      return 'DD/MM/YYYY'
    } else if (mmddScore > ddmmScore) {
      return 'MM/DD/YYYY'
    }

    // Default to DD/MM/YYYY (more common internationally and for WhatsApp)
    return 'DD/MM/YYYY'
  }

  /**
   * Try to parse a line as a new message.
   */
  private parseLine(line: string): { timestamp: Date; sender: string; content: string } | null {
    const match = MESSAGE_PATTERN.exec(line)
    if (!match) return null

    const [, dateStr, timeStr, sender, content] = match

    // Skip system messages
    if (this.isSystemMessage(sender, content)) {
      return null
    }

    const timestamp = this.parseDateTime(dateStr, timeStr)
    if (!timestamp) return null

    return {
      timestamp,
      sender: sender.trim(),
      content,
    }
  }

  /**
   * Parse date and time strings into Date object.
   */
  private parseDateTime(dateStr: string, timeStr: string): Date | null {
    try {
      const cleanDateStr = dateStr.trim()
      let cleanTimeStr = timeStr.trim().toUpperCase()

      // Handle AM/PM
      const isPM = cleanTimeStr.includes('PM')
      const isAM = cleanTimeStr.includes('AM')
      cleanTimeStr = cleanTimeStr.replace(/AM|PM/g, '').trim()

      // Parse date parts
      const dateParts = cleanDateStr.split('/')
      if (dateParts.length !== 3) return null

      // Parse based on detected format
      let day: number
      let month: number
      let year = parseInt(dateParts[2], 10)

      if (this.dateFormat === 'MM/DD/YYYY') {
        month = parseInt(dateParts[0], 10) - 1 // 0-indexed
        day = parseInt(dateParts[1], 10)
      } else {
        // DD/MM/YYYY (default)
        day = parseInt(dateParts[0], 10)
        month = parseInt(dateParts[1], 10) - 1 // 0-indexed
      }

      // If year is 2 digits, assume 20xx
      if (year < 100) {
        year += 2000
      }

      // Parse time parts
      const timeParts = cleanTimeStr.split(':')
      let hour = parseInt(timeParts[0], 10)
      const minute = parseInt(timeParts[1], 10)
      const second = timeParts.length > 2 ? parseInt(timeParts[2], 10) : 0

      // Handle AM/PM conversion
      if (isPM && hour < 12) {
        hour += 12
      } else if (isAM && hour === 12) {
        hour = 0
      }

      const date = new Date(year, month, day, hour, minute, second)

      // Validate the date is valid
      if (isNaN(date.getTime())) return null

      return date
    } catch {
      return null
    }
  }

  /**
   * Check if this is a system message.
   */
  private isSystemMessage(sender: string, content: string): boolean {
    const fullText = `${sender}: ${content}`
    return SYSTEM_INDICATORS.some((indicator) => fullText.includes(indicator))
  }

  /**
   * Finalize and store a message.
   */
  private finalizeMessage(msgData: { timestamp: Date; sender: string; content: string }): void {
    let content = msgData.content
    const sender = msgData.sender

    // Check for media
    const isMedia = MEDIA_INDICATORS.some((indicator) => content.includes(indicator))

    // Check for deleted
    const isDeleted = DELETED_INDICATORS.some((indicator) => content.includes(indicator))

    // Check for edited
    let isEdited = content.includes(EDITED_INDICATOR) || content.includes(EDITED_INDICATOR_PT)
    if (isEdited) {
      content = content.replace(EDITED_INDICATOR, '').replace(EDITED_INDICATOR_PT, '').trim()
    }

    // Count links
    const links = content.match(URL_PATTERN) || []
    const linkCount = links.length

    // Extract emojis
    const emojis = this.extractEmojis(content)

    // Count words and letters (excluding media/deleted messages)
    let wordCount = 0
    let letterCount = 0

    if (!isMedia && !isDeleted) {
      // Remove URLs for word/letter counting
      const cleanContent = content.replace(URL_PATTERN, '')
      const words = this.extractWords(cleanContent)
      wordCount = words.length
      letterCount = words.reduce((acc, w) => acc + w.length, 0)
    }

    const message: ParsedMessage = {
      timestamp: msgData.timestamp,
      sender,
      content,
      isMedia,
      isDeleted,
      isEdited,
      wordCount,
      letterCount,
      emojiCount: emojis.length,
      linkCount,
      emojis,
    }

    this.messages.push(message)
    this.participants.add(sender)
  }

  /**
   * Extract all emojis from text.
   */
  private extractEmojis(text: string): string[] {
    const matches = text.match(EMOJI_PATTERN)
    return matches || []
  }

  /**
   * Extract words from text.
   */
  private extractWords(text: string): string[] {
    const words = text.toLowerCase().match(/\b\w+\b/g) || []
    return words.filter((w) => w && !/^\d+$/.test(w))
  }
}

/**
 * Parse WhatsApp chat export file content.
 */
export function parseWhatsAppChat(content: string): {
  messages: ParsedMessage[]
  participants: string[]
} {
  const parser = new WhatsAppParser()
  return parser.parse(content)
}
