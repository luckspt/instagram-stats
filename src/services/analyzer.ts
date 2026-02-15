/**
 * Chat analysis service.
 * Performs statistical analysis on parsed WhatsApp messages.
 */

import type { ParsedMessage } from './parser'
import type {
  AnalysisResult,
  MessageStats,
  PersonStats,
  ResponseTimeStats,
  PersonResponseTime,
  ResponseTimeBucket,
  ConversationStats,
  TimeAnalysis,
  HourActivity,
  DayOfWeekActivity,
  DayActivity,
  MonthActivity,
  HeatmapData,
  HeatmapCell,
  EmojiStats,
  EmojiStat,
  WordStats,
  WordStat,
  StreakStats,
  StreakInfo,
  StreakBreak,
  MilestonePrediction,
  MilestoneData,
} from '@/types'

// Configuration
const CONFIG = {
  conversationGapHours: 4.0,
  topWordsCount: 50,
  topEmojisCount: 30,
  minWordLength: 3,
  stopWords: new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been',
    'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
    'could', 'should', 'may', 'might', 'must', 'shall', 'can', 'need',
    'it', 'its', 'this', 'that', 'these', 'those', 'i', 'you', 'he',
    'she', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'my', 'your',
    'his', 'our', 'their', 'what', 'which', 'who', 'whom', 'where',
    'when', 'why', 'how', 'all', 'each', 'every', 'both', 'few', 'more',
    'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'same',
    'so', 'than', 'too', 'very', 'just', 'also', 'now', 'here', 'there',
    'then', 'once', 'if', 'else', 'about', 'into', 'through', 'during',
    'before', 'after', 'above', 'below', 'between', 'under', 'again',
    'further', 'then', 'once', 'up', 'down', 'out', 'off', 'over',
    'own', 'porque', 'para', 'como', 'mais', 'uma', 'que', 'não', 'sim',
    'isso', 'com', 'por', 'mas', 'tem', 'ter', 'está', 'são', 'foi',
    'ser', 'ele', 'ela', 'eles', 'elas', 'nós', 'vocês', 'meu', 'teu',
  ]),
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const RESPONSE_TIME_BUCKETS: Array<{ limit: number; label: string }> = [
  { limit: 1, label: '<1 min' },
  { limit: 5, label: '1-5 min' },
  { limit: 30, label: '5-30 min' },
  { limit: 120, label: '30min-2h' },
  { limit: Infinity, label: '>2h' },
]

/**
 * Calculate median of an array of numbers.
 */
function median(arr: number[]): number {
  if (arr.length === 0) return 0
  const sorted = [...arr].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Calculate mean of an array of numbers.
 */
function mean(arr: number[]): number {
  if (arr.length === 0) return 0
  return arr.reduce((a, b) => a + b, 0) / arr.length
}

/**
 * Format a date as ISO date string (YYYY-MM-DD).
 */
function formatDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

/**
 * Format a date as month string (YYYY-MM).
 */
function formatMonth(date: Date): string {
  return date.toISOString().slice(0, 7)
}

export class ChatAnalyzer {
  private messages: ParsedMessage[]
  private participants: string[]

  constructor(messages: ParsedMessage[], participants: string[]) {
    // Sort messages by timestamp
    this.messages = [...messages].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
    this.participants = participants
  }

  /**
   * Perform complete analysis.
   */
  analyze(): AnalysisResult {
    return {
      message_stats: this.analyzeMessageStats(),
      response_times: this.analyzeResponseTimes(),
      conversations: this.analyzeConversations(),
      time_analysis: this.analyzeTime(),
      heatmap: this.generateHeatmap(),
      emoji_stats: this.analyzeEmojis(),
      word_stats: this.analyzeWords(),
      streaks: this.analyzeStreaks(),
      predictions: this.generatePredictions(),
      participants: this.participants,
    }
  }

  /**
   * Analyze message statistics.
   */
  private analyzeMessageStats(): MessageStats {
    const statsByPerson: Map<string, {
      messageCount: number
      wordCount: number
      letterCount: number
      emojiCount: number
      mediaCount: number
      linkCount: number
      deletedCount: number
      editedCount: number
      actionCounts?: Map<string, number>
    }> = new Map()

    const actionTotals: Map<string, number> = new Map()

    for (const msg of this.messages) {
      let stats = statsByPerson.get(msg.sender)
      if (!stats) {
        stats = {
          messageCount: 0,
          wordCount: 0,
          letterCount: 0,
          emojiCount: 0,
          mediaCount: 0,
          linkCount: 0,
          deletedCount: 0,
          editedCount: 0,
        }
        statsByPerson.set(msg.sender, stats)
      }

      stats.messageCount++
      stats.wordCount += msg.wordCount
      stats.letterCount += msg.letterCount
      stats.emojiCount += msg.emojiCount
      stats.linkCount += msg.linkCount
      if (msg.isMedia) stats.mediaCount++
      if (msg.isDeleted) stats.deletedCount++
      if (msg.isEdited) stats.editedCount++
      if (msg.action) {
        stats.actionCounts = stats.actionCounts || new Map()
        stats.actionCounts.set(msg.action, (stats.actionCounts.get(msg.action) || 0) + 1)
        actionTotals.set(msg.action, (actionTotals.get(msg.action) || 0) + 1)
      }
    }

    const totalMessages = this.messages.length
    const personStats: PersonStats[] = []

    for (const [name, stats] of statsByPerson) {
      personStats.push({
        name,
        message_count: stats.messageCount,
        word_count: stats.wordCount,
        letter_count: stats.letterCount,
        emoji_count: stats.emojiCount,
        media_count: stats.mediaCount,
        link_count: stats.linkCount,
        deleted_count: stats.deletedCount,
        edited_count: stats.editedCount,
        action_counts: stats.actionCounts ? Object.fromEntries(stats.actionCounts) : {},
        percentage: totalMessages > 0 ? Math.round((stats.messageCount / totalMessages) * 10000) / 100 : 0,
      })
    }

    // Sort by message count descending
    personStats.sort((a, b) => b.message_count - a.message_count)

    const firstDate = this.messages.length > 0 ? this.messages[0].timestamp : new Date()
    const lastDate = this.messages.length > 0 ? this.messages[this.messages.length - 1].timestamp : new Date()
    const totalDays = Math.floor((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24)) + 1

    return {
      total_messages: totalMessages,
      total_words: personStats.reduce((acc, s) => acc + s.word_count, 0),
      total_letters: personStats.reduce((acc, s) => acc + s.letter_count, 0),
      total_emojis: personStats.reduce((acc, s) => acc + s.emoji_count, 0),
      total_media: personStats.reduce((acc, s) => acc + s.media_count, 0),
      total_links: personStats.reduce((acc, s) => acc + s.link_count, 0),
      total_deleted: personStats.reduce((acc, s) => acc + s.deleted_count, 0),
      total_edited: personStats.reduce((acc, s) => acc + s.edited_count, 0),
      actions: Object.fromEntries(actionTotals),
      by_person: personStats,
      first_message_date: firstDate.toISOString(),
      last_message_date: lastDate.toISOString(),
      total_days: totalDays,
    }
  }

  /**
   * Analyze response times per person.
   */
  private analyzeResponseTimes(): ResponseTimeStats {
    // Track response times: time taken by person to respond to the other
    const responseTimes: Map<string, number[]> = new Map()

    for (let i = 1; i < this.messages.length; i++) {
      const prevMsg = this.messages[i - 1]
      const currMsg = this.messages[i]

      // Only count if different sender (it's a response)
      if (prevMsg.sender !== currMsg.sender) {
        const deltaMinutes = (currMsg.timestamp.getTime() - prevMsg.timestamp.getTime()) / (1000 * 60)

        // Only count responses within 24 hours (to exclude long gaps)
        if (deltaMinutes > 0 && deltaMinutes <= 24 * 60) {
          const times = responseTimes.get(currMsg.sender) || []
          times.push(deltaMinutes)
          responseTimes.set(currMsg.sender, times)
        }
      }
    }

    const personResponseTimes: PersonResponseTime[] = []

    for (const person of this.participants) {
      const times = responseTimes.get(person) || []

      let avgTime = 0
      let medianTime = 0
      let buckets: ResponseTimeBucket[]

      if (times.length > 0) {
        avgTime = mean(times)
        medianTime = median(times)

        // Calculate bucket distribution
        buckets = []
        let prevLimit = 0
        for (const { limit, label } of RESPONSE_TIME_BUCKETS) {
          const count = times.filter((t) => t > prevLimit && t <= limit).length
          const percentage = Math.round((count / times.length) * 10000) / 100
          buckets.push({ label, count, percentage })
          prevLimit = limit
        }
      } else {
        buckets = RESPONSE_TIME_BUCKETS.map(({ label }) => ({
          label,
          count: 0,
          percentage: 0,
        }))
      }

      personResponseTimes.push({
        name: person,
        average_minutes: Math.round(avgTime * 100) / 100,
        median_minutes: Math.round(medianTime * 100) / 100,
        buckets,
      })
    }

    return { by_person: personResponseTimes }
  }

  /**
   * Detect and analyze conversations.
   */
  private analyzeConversations(): ConversationStats {
    if (this.messages.length === 0) {
      return {
        total_conversations: 0,
        avg_messages_per_conversation: 0,
        conversation_starters: {},
        starter_percentages: {},
      }
    }

    const gapThresholdMs = CONFIG.conversationGapHours * 60 * 60 * 1000
    const conversations: ParsedMessage[][] = []
    let currentConvStart = 0
    const conversationStarters: Map<string, number> = new Map()

    for (let i = 1; i < this.messages.length; i++) {
      const timeDiff = this.messages[i].timestamp.getTime() - this.messages[i - 1].timestamp.getTime()

      if (timeDiff > gapThresholdMs) {
        // New conversation starts
        conversations.push(this.messages.slice(currentConvStart, i))
        currentConvStart = i
      }
    }

    // Add the last conversation
    conversations.push(this.messages.slice(currentConvStart))

    // Count conversation starters
    for (const conv of conversations) {
      if (conv.length > 0) {
        const starter = conv[0].sender
        conversationStarters.set(starter, (conversationStarters.get(starter) || 0) + 1)
      }
    }

    const totalConversations = conversations.length
    const totalMessages = this.messages.length

    const starterPercentages: Record<string, number> = {}
    const starterCounts: Record<string, number> = {}

    for (const [person, count] of conversationStarters) {
      starterCounts[person] = count
      starterPercentages[person] = Math.round((count / totalConversations) * 10000) / 100
    }

    return {
      total_conversations: totalConversations,
      avg_messages_per_conversation: totalConversations > 0
        ? Math.round((totalMessages / totalConversations) * 100) / 100
        : 0,
      conversation_starters: starterCounts,
      starter_percentages: starterPercentages,
    }
  }

  /**
   * Analyze activity by time dimensions.
   */
  private analyzeTime(): TimeAnalysis {
    const hourCounts: Map<number, number> = new Map()
    const dowCounts: Map<number, number> = new Map()
    const dayCounts: Map<string, number> = new Map()
    const monthCounts: Map<string, number> = new Map()

    for (const msg of this.messages) {
      const hour = msg.timestamp.getHours()
      const dow = msg.timestamp.getDay() === 0 ? 6 : msg.timestamp.getDay() - 1 // Convert to Monday=0
      const day = formatDate(msg.timestamp)
      const month = formatMonth(msg.timestamp)

      hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1)
      dowCounts.set(dow, (dowCounts.get(dow) || 0) + 1)
      dayCounts.set(day, (dayCounts.get(day) || 0) + 1)
      monthCounts.set(month, (monthCounts.get(month) || 0) + 1)
    }

    const total = this.messages.length

    // By hour
    const byHour: HourActivity[] = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      count: hourCounts.get(h) || 0,
      percentage: total > 0 ? Math.round(((hourCounts.get(h) || 0) / total) * 10000) / 100 : 0,
    }))

    // By day of week
    const byDayOfWeek: DayOfWeekActivity[] = Array.from({ length: 7 }, (_, d) => ({
      day: DAYS_OF_WEEK[d],
      day_index: d,
      count: dowCounts.get(d) || 0,
      percentage: total > 0 ? Math.round(((dowCounts.get(d) || 0) / total) * 10000) / 100 : 0,
    }))

    // By day (sorted)
    const byDay: DayActivity[] = Array.from(dayCounts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }))

    // By month (sorted)
    const byMonth: MonthActivity[] = Array.from(monthCounts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({
        month,
        count,
        percentage: total > 0 ? Math.round((count / total) * 10000) / 100 : 0,
      }))

    return {
      by_hour: byHour,
      by_day_of_week: byDayOfWeek,
      by_day: byDay,
      by_month: byMonth,
    }
  }

  /**
   * Generate activity heatmap (day of week x hour).
   */
  private generateHeatmap(): HeatmapData {
    const heatmap: Map<string, number> = new Map()

    for (const msg of this.messages) {
      const dow = msg.timestamp.getDay() === 0 ? 6 : msg.timestamp.getDay() - 1 // Convert to Monday=0
      const hour = msg.timestamp.getHours()
      const key = `${dow}-${hour}`
      heatmap.set(key, (heatmap.get(key) || 0) + 1)
    }

    const maxCount = Math.max(...Array.from(heatmap.values()), 1)

    const cells: HeatmapCell[] = []
    for (let day = 0; day < 7; day++) {
      for (let hour = 0; hour < 24; hour++) {
        const count = heatmap.get(`${day}-${hour}`) || 0
        cells.push({
          day,
          hour,
          count,
          intensity: Math.round((count / maxCount) * 10000) / 10000,
        })
      }
    }

    return { cells, max_count: maxCount }
  }

  /**
   * Analyze emoji usage.
   */
  private analyzeEmojis(): EmojiStats {
    const emojiCounts: Map<string, { total: number; byPerson: Map<string, number> }> = new Map()
    let totalEmojis = 0

    for (const msg of this.messages) {
      for (const emoji of msg.emojis) {
        let data = emojiCounts.get(emoji)
        if (!data) {
          data = { total: 0, byPerson: new Map() }
          emojiCounts.set(emoji, data)
        }
        data.total++
        data.byPerson.set(msg.sender, (data.byPerson.get(msg.sender) || 0) + 1)
        totalEmojis++
      }
    }

    // Sort by count and take top N
    const sortedEmojis = Array.from(emojiCounts.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, CONFIG.topEmojisCount)

    const topEmojis: EmojiStat[] = sortedEmojis.map(([emoji, data]) => ({
      emoji,
      count: data.total,
      percentage: totalEmojis > 0 ? Math.round((data.total / totalEmojis) * 10000) / 100 : 0,
      by_person: Object.fromEntries(data.byPerson),
    }))

    return { top_emojis: topEmojis, total_emojis: totalEmojis }
  }

  /**
   * Analyze word frequency.
   */
  private analyzeWords(): WordStats {
    const wordCounts: Map<string, { total: number; byPerson: Map<string, number> }> = new Map()
    let totalWords = 0

    const wordPattern = /\b\w+\b/g
    // Build a set of participant name tokens to exclude from top-words
    const participantTokens = new Set<string>()
    for (const p of this.participants) {
      const lower = p.toLowerCase()
      participantTokens.add(lower)
      for (const t of lower.split(/\W+/).filter(Boolean)) participantTokens.add(t)
    }

    for (const msg of this.messages) {
      // Exclude media and deleted messages and any message that contains a share (actionTarget)
      // — shares often contain long captions or usernames that should not pollute top-words.
      if (msg.isMedia || msg.isDeleted || (msg as any).actionTarget) continue

      const words = msg.content.toLowerCase().match(wordPattern) || []
      for (const word of words) {
        // Filter short words and stop words
        if (word.length >= CONFIG.minWordLength && !CONFIG.stopWords.has(word)) {
          // Exclude participant name tokens and likely usernames (contain underscore)
          if (participantTokens.has(word)) continue
          if (word.includes('_')) continue
          if (word.startsWith('http')) continue
          let data = wordCounts.get(word)
          if (!data) {
            data = { total: 0, byPerson: new Map() }
            wordCounts.set(word, data)
          }
          data.total++
          data.byPerson.set(msg.sender, (data.byPerson.get(msg.sender) || 0) + 1)
          totalWords++
        }
      }
    }

    // Sort by count and take top N
    const sortedWords = Array.from(wordCounts.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, CONFIG.topWordsCount)

    const topWords: WordStat[] = sortedWords.map(([word, data]) => ({
      word,
      count: data.total,
      percentage: totalWords > 0 ? Math.round((data.total / totalWords) * 10000) / 100 : 0,
      by_person: Object.fromEntries(data.byPerson),
    }))

    return { top_words: topWords, total_words: totalWords }
  }

  /**
   * Analyze chat streaks (consecutive days with messages).
   */
  private analyzeStreaks(): StreakStats {
    if (this.messages.length === 0) {
      return {
        current_streak: 0,
        longest_streak: { length: 0, start_date: '', end_date: '' },
        all_streaks: [],
        streak_breaks: [],
        total_active_days: 0,
        average_messages_per_active_day: 0,
      }
    }

    // Get unique dates with messages
    const activeDatesSet = new Set<string>()
    for (const msg of this.messages) {
      activeDatesSet.add(formatDate(msg.timestamp))
    }

    const activeDates = Array.from(activeDatesSet).sort()

    if (activeDates.length === 0) {
      return {
        current_streak: 0,
        longest_streak: { length: 0, start_date: '', end_date: '' },
        all_streaks: [],
        streak_breaks: [],
        total_active_days: 0,
        average_messages_per_active_day: 0,
      }
    }

    // Find all streaks and track breaks
    const streaks: Array<{ start: string; end: string; length: number }> = []
    const streakBreaks: StreakBreak[] = []
    let streakStart = activeDates[0]
    let streakEnd = activeDates[0]

    for (let i = 1; i < activeDates.length; i++) {
      const prevDate = new Date(activeDates[i - 1])
      const currDate = new Date(activeDates[i])
      const gapDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24))

      if (gapDays <= 1) {
        // Continue streak
        streakEnd = activeDates[i]
      } else {
        // Save current streak and record the break
        const startDate = new Date(streakStart)
        const endDate = new Date(streakEnd)
        const length = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1

        streaks.push({
          start: streakStart,
          end: streakEnd,
          length,
        })

        // Record the break (gap between streaks)
        streakBreaks.push({
          last_message_date: streakEnd,
          next_message_date: activeDates[i],
          gap_days: gapDays,
        })

        streakStart = activeDates[i]
        streakEnd = activeDates[i]
      }
    }

    // Don't forget the last streak
    const startDate = new Date(streakStart)
    const endDate = new Date(streakEnd)
    const lastStreakLength = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1

    streaks.push({
      start: streakStart,
      end: streakEnd,
      length: lastStreakLength,
    })

    // Find longest streak
    const longest = streaks.reduce((max, s) => (s.length > max.length ? s : max), streaks[0])

    // Check current streak (if the last active date is today or yesterday)
    const today = new Date()
    const lastStreak = streaks[streaks.length - 1]
    const lastStreakEndDate = new Date(lastStreak.end)
    const daysSinceLastMessage = Math.round((today.getTime() - lastStreakEndDate.getTime()) / (1000 * 60 * 60 * 24))

    let currentStreak = 0
    if (daysSinceLastMessage <= 1) {
      currentStreak = lastStreak.length
    }

    // Convert streaks to StreakInfo objects and sort by length descending
    const allStreaks: StreakInfo[] = streaks
      .map((s) => ({
        length: s.length,
        start_date: s.start,
        end_date: s.end,
      }))
      .sort((a, b) => b.length - a.length)

    // Sort breaks by gap size (largest gaps first)
    const streakBreaksSorted = [...streakBreaks].sort((a, b) => b.gap_days - a.gap_days)

    return {
      current_streak: currentStreak,
      longest_streak: {
        length: longest.length,
        start_date: longest.start,
        end_date: longest.end,
      },
      all_streaks: allStreaks,
      streak_breaks: streakBreaksSorted,
      total_active_days: activeDates.length,
      average_messages_per_active_day: Math.round((this.messages.length / activeDates.length) * 100) / 100,
    }
  }

  /**
   * Generate milestone predictions based on current rate.
   */
  private generatePredictions(): MilestonePrediction {
    if (this.messages.length === 0) {
      return {
        current_rate_per_day: 0,
        predictions: [],
      }
    }

    const firstDate = this.messages[0].timestamp
    const lastDate = this.messages[this.messages.length - 1].timestamp
    const totalDays = Math.max(Math.floor((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24)), 1)
    const totalMessages = this.messages.length
    const totalWords = this.messages.reduce((acc, m) => acc + m.wordCount, 0)

    const messagesPerDay = totalMessages / totalDays
    const wordsPerDay = totalWords / totalDays

    const timeframes: Array<{ label: string; days: number }> = [
      { label: '6 months', days: 180 },
      { label: '1 year', days: 365 },
      { label: '2 years', days: 730 },
    ]

    const predictions: MilestoneData[] = timeframes.map(({ label, days }) => ({
      timeframe: label,
      predicted_messages: totalMessages + Math.round(messagesPerDay * days),
      predicted_words: totalWords + Math.round(wordsPerDay * days),
      predicted_days: totalDays + days,
    }))

    return {
      current_rate_per_day: Math.round(messagesPerDay * 100) / 100,
      predictions,
    }
  }
}

/**
 * Analyze parsed WhatsApp messages.
 */
export function analyzeChat(
  messages: ParsedMessage[],
  participants: string[]
): AnalysisResult {
  const analyzer = new ChatAnalyzer(messages, participants)
  return analyzer.analyze()
}
