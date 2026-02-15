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
  // optional system/action fields (e.g., 'like', 'attachment', 'create_group')
  action?: string
  isSystemAction?: boolean
  actionTarget?: string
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
    const senderRaw = msgData.sender
    const sender = fixMojibake(senderRaw)

    // Check for media
    const isMedia = MEDIA_INDICATORS.some((indicator) => content.includes(indicator))

    // Check for deleted
    const isDeleted = DELETED_INDICATORS.some((indicator) => content.includes(indicator))

    // Check for edited
    let isEdited = content.includes(EDITED_INDICATOR) || content.includes(EDITED_INDICATOR_PT)
    if (isEdited) {
      content = content.replace(EDITED_INDICATOR, '').replace(EDITED_INDICATOR_PT, '').trim()
    }

    // Fix mojibake in content
    content = fixMojibake(content)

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

// --- Instagram export parsing ---
import JSZip from 'jszip'

/**
 * Lightweight helpers (used by Instagram parser)
 */
const IG_URL_PATTERN = /https?:\/\/(?:[-\w.]|(?:%[\da-fA-F]{2}))+[^\s]*/g
const IG_EMOJI_PATTERN = /\p{Emoji_Presentation}|\p{Emoji}\uFE0F|\p{Emoji_Modifier_Base}\p{Emoji_Modifier}?/gu

function igExtractEmojis(text: string): string[] {
  if (!text) return []
  const m = text.match(IG_EMOJI_PATTERN)
  return m || []
}

function igExtractWords(text: string): string[] {
  if (!text) return []
  const words = text.toLowerCase().match(/\b\w+\b/g) || []
  return words.filter((w) => w && !/^\d+$/.test(w))
}

function igCountLinks(text: string): number {
  if (!text) return 0
  const m = text.match(IG_URL_PATTERN) || []
  return m.length
}

/**
 * Detect Instagram-exported system messages that should be ignored.
 * Examples: "X sent an attachment.", "X created the group.", "a removed b from the group."
 */
function isInstagramSystemMessage(content: string, raw: any): boolean {
  if (!content) return false
  const lower = content.toLowerCase()

  // Common system phrases
  const systemPatterns = [
    'sent an attachment',
    'created the group',
    'created the chat',
    'created the conversation',
    'created the thread',
    'removed you from the group',
    'removed from the group',
    'removed', // will be checked with context
    'added',
    'left the group',
    'joined the group',
    'created the group.'
  ]

  for (const p of systemPatterns) {
    if (lower.includes(p)) return true
  }

  // Specific pattern: "<user> removed <user> from the group" or similar
  if (/removed\s+[_\w.-]+\s+from\s+the\s+group/.test(lower)) return true
  if (/added\s+[_\w.-]+\s+to\s+the\s+group/.test(lower)) return true

  // If there is no textual content but a share/attachment marker, treat as system/media
  if (!content.trim() && (raw?.share || raw?.photos || raw?.videos || raw?.attachments)) return true

  return false
}

/**
 * Attempt to fix common mojibake where UTF-8 bytes were decoded as Latin-1.
 * Converts the string's char codes back to bytes and decodes as UTF-8.
 */
function fixMojibake(s: string): string {
  if (!s) return s

  // Quick heuristic: if string looks ASCII-only, skip
  if (!/[\u00C0-\u00FF]|Ã|Â|ð/.test(s)) return s

  try {
    const bytes = new Uint8Array(Array.from(s).map((ch) => ch.charCodeAt(0) & 0xff))
    const decoded = new TextDecoder('utf-8').decode(bytes)
    return decoded
  } catch {
    try {
      // fallback for older environments
      // eslint-disable-next-line no-undef
      // @ts-ignore
      return decodeURIComponent(escape(s))
    } catch {
      return s
    }
  }
}

/**
 * Parse Instagram export ZIP and extract messages.
 * Accepts an ArrayBuffer of the ZIP file and returns parsed messages and participants.
 */
export async function parseInstagramZip(buffer: ArrayBuffer): Promise<{ messages: ParsedMessage[]; participants: string[] }> {
  const zip = await JSZip.loadAsync(buffer)

  // Collect candidate JSON files under any "messages" directory.
  const messageFiles: string[] = []
  for (const path of Object.keys(zip.files)) {
    const lower = path.toLowerCase()
    // Looking for .../your_instagram_activity/messages/.../message_*.json
    if (lower.includes('/messages/') && lower.endsWith('.json') && lower.includes('message')) {
      messageFiles.push(path)
    }
  }

  const messages: ParsedMessage[] = []
  const participantsSet: Set<string> = new Set()

  for (const filePath of messageFiles) {
    try {
      const file = zip.files[filePath]
      const text = await file.async('string')
      let parsed: any = null
      try {
        parsed = JSON.parse(text)
      } catch {
        // Some exports may be newline-delimited JSON arrays; try to robustly parse
        try {
          parsed = JSON.parse('[' + text.trim().split(/\r?\n/).filter(Boolean).join(',') + ']')
        } catch {
          parsed = null
        }
      }

      if (!parsed) continue

      // The file may be an object with "messages" array or a direct array
      const items: any[] = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.messages) ? parsed.messages : [])

      for (const item of items) {
        const msg = convertInstagramMessage(item)
        if (!msg) continue
        messages.push(msg)
        participantsSet.add(fixMojibake(msg.sender))
      }
    } catch (err) {
      // ignore faulty files but continue
      // eslint-disable-next-line no-console
      console.warn('Failed to parse', filePath, err)
    }
  }

  // sort messages by timestamp
  messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())

  return { messages, participants: Array.from(participantsSet).sort() }
}

/**
 * Convert a raw Instagram message object to ParsedMessage.
 * This is tolerant to multiple export shapes.
 */
function convertInstagramMessage(raw: any): ParsedMessage | null {
  if (!raw) return null

  // Timestamp detection
  let timestamp: Date | null = null
  if (typeof raw.timestamp_ms === 'number') {
    timestamp = new Date(raw.timestamp_ms)
  } else if (typeof raw.timestamp === 'number') {
    // Could be seconds
    timestamp = raw.timestamp > 1e12 ? new Date(raw.timestamp) : new Date(raw.timestamp * 1000)
  } else if (typeof raw.created_at === 'string') {
    const d = new Date(raw.created_at)
    if (!isNaN(d.getTime())) timestamp = d
  } else if (typeof raw.created_at === 'number') {
    timestamp = new Date(raw.created_at)
  }

  if (!timestamp) return null

  // Sender
  const rawSender = raw.sender_name || raw.sender || raw.from || 'Unknown'
  const sender = fixMojibake(String(rawSender))

  // Content detection
  let content = ''
  if (typeof raw.content === 'string') content = raw.content
  else if (typeof raw.text === 'string') content = raw.text
  else if (typeof raw.message === 'string') content = raw.message
  else if (typeof raw.body === 'string') content = raw.body
  else if (Array.isArray(raw.segments)) {
    // sometimes messages are segmented
    content = raw.segments.map((s: any) => (s?.text ?? '')).join('')
  }

  // Determine media
  const hasMedia = !!(raw.photos || raw.photos_count || raw.videos || raw.files || raw.media || raw.attachments || raw.sticker)

  const isDeleted = !!(raw.is_unsent || raw.deleted || raw.unsent)
  const isEdited = !!(raw.edited || raw.is_edited)

  // Fix mojibake in content
  content = fixMojibake(content)

  // Filter out system messages (e.g. "X sent an attachment.")
  const systemAction = isInstagramSystemMessage(content, raw)
  // If it's a system message, mark it as such and set an action instead of dropping it
  let actionType: string | undefined
  let actionTarget: string | undefined
  if (systemAction) {
    const lower = content.toLowerCase()
    if (lower.includes('sent an attachment') || lower.includes('sent an attachment.')) actionType = 'attachment'
    else if (lower.includes('created the group')) actionType = 'create_group'
    else if (lower.includes('created the chat') || lower.includes('created the conversation')) actionType = 'create_group'
    else if (lower.includes('removed you from the group') || lower.includes('removed from the group') || /removed\s+[_\w.-]+\s+from\s+the\s+group/.test(lower)) actionType = 'removed'
    else if (lower.includes('added') || /added\s+[_\w.-]+\s+to\s+the\s+group/.test(lower)) actionType = 'added'
    else if (lower.includes('liked')) actionType = 'like'
    else if (lower.includes('left the group') || lower.includes('left')) actionType = 'left'
    else actionType = 'system'
  }

  // Heuristics: detect reel shares in the raw payload (Instagram exports sometimes
  // represent shares/reels via `share`, `attachments`, `media` or `videos` entries).
  // If found, treat them as a distinct 'reel' action and capture a target/link when available.
  if (!actionType || actionType === 'attachment' || actionType === 'system') {
    try {
      // raw.share commonly exists for shared items
      const share = raw.share || raw.shared || null
      if (share) {
        // Prefer explicit link inspection when available (e.g. /reel/ vs /p/)
        const link = String(share.link || share.url || share.link_url || share.media_url || '')
        if (link) {
          const l = link.toLowerCase()
          if (l.includes('/reel/') || l.includes('/reels/')) {
            actionType = 'reel'
            parsedActionTarget(link)
          } else if (l.includes('/p/') || l.includes('/post/')) {
            actionType = 'post'
            parsedActionTarget(link)
          } else if (l.includes('/tv/') || l.includes('/igtv/')) {
            actionType = 'igtv'
            parsedActionTarget(link)
          } else if (l.includes('/stories/') || l.includes('/story/')) {
            actionType = 'story'
            parsedActionTarget(link)
          }
        }

        // Fallback to generic type hints if no link-based decision was possible
        if (!actionType) {
          const sType = String(share.share_type || share.type || share.media_type || '').toLowerCase()
          if (sType.includes('reel') || sType.includes('igtv') || sType.includes('video')) {
            actionType = 'reel'
            const target = share.url || share.link || share.media_url || share.uri || share.preview_url
            if (target) parsedActionTarget(target)
          }
        }

        // Capture original owner when available (useful metadata)
        if (share.original_content_owner && !actionTarget) {
          // try to construct a target-like value with owner when no link
          parsedActionTarget(String(share.original_content_owner))
        }
      }

      // attachments array may include typed entries
      if (!actionType && Array.isArray(raw.attachments)) {
        for (const att of raw.attachments) {
          const atype = String(att.type || att.media_type || att.mime_type || '').toLowerCase()
          if (atype.includes('reel') || atype.includes('video') || atype.includes('clip')) {
            actionType = 'reel'
            const target = att.url || att.secure_url || att.media_url || att.uri
            if (target) parsedActionTarget(target)
            break
          }
        }
      }

      // some exports expose media/videos objects with flags
      if (!actionType && raw.media) {
        const m = raw.media
        if (Array.isArray(m)) {
          for (const mi of m) {
            const mt = String(mi.type || mi.media_type || '').toLowerCase()
            if (mt.includes('reel') || mt.includes('video')) {
              actionType = 'reel'
              const target = mi.url || mi.uri || mi.media_url
              if (target) parsedActionTarget(target)
              break
            }
          }
        } else {
          const mt = String(m.type || m.media_type || '').toLowerCase()
          if (mt.includes('reel') || mt.includes('video')) {
            actionType = 'reel'
            const target = m.url || m.uri || m.media_url
            if (target) parsedActionTarget(target)
          }
        }
      }
    } catch (e) {
      // noop - heuristics only
    }
  }

  // helper to lazily attach actionTarget to the parsed object via closure
  function parsedActionTarget(t: any) {
    try {
      if (t && typeof t === 'string') {
        // normalize
        actionTarget = t
      }
    } catch { /* ignore */ }
  }

  const emojis = igExtractEmojis(content)
  const linkCount = igCountLinks(content)
  const words = igExtractWords(content)

  const parsed: ParsedMessage = {
    timestamp,
    sender: String(sender),
    content: content || (hasMedia ? '[media]' : ''),
    isMedia: hasMedia,
    isDeleted,
    isEdited,
    wordCount: hasMedia || isDeleted ? 0 : words.length,
    letterCount: hasMedia || isDeleted ? 0 : words.reduce((acc, w) => acc + w.length, 0),
    emojiCount: emojis.length,
    linkCount,
    emojis,
    action: actionType,
    actionTarget: actionTarget,
    isSystemAction: !!actionType,
  }

  return parsed
}

/**
 * Parse a single Instagram message JSON file content (string) and return messages.
 * Accepts JSON that is either an array or an object with `messages`.
 */
export function parseInstagramMessagesFromText(text: string): { messages: ParsedMessage[]; participants: string[] } {
  const messages: ParsedMessage[] = []
  const participants = new Set<string>()

  if (!text || !text.trim()) return { messages, participants: [] }

  let parsed: any = null
  try {
    parsed = JSON.parse(text)
  } catch {
    // try newline-delimited JSON
    try {
      parsed = JSON.parse('[' + text.trim().split(/\r?\n/).filter(Boolean).join(',') + ']')
    } catch {
      parsed = null
    }
  }

  if (!parsed) return { messages, participants: [] }

  const items: any[] = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.messages) ? parsed.messages : [])

  for (const item of items) {
    const msg = convertInstagramMessage(item)
    if (!msg) continue
    messages.push(msg)
    participants.add(fixMojibake(msg.sender))
  }

  messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())

  return { messages, participants: Array.from(participants).sort() }
}
