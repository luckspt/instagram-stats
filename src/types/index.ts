export interface PersonStats {
  name: string
  message_count: number
  word_count: number
  letter_count: number
  emoji_count: number
  media_count: number
  link_count: number
  deleted_count: number
  edited_count: number
  percentage: number
  action_counts?: Record<string, number>
}

export interface MessageStats {
  total_messages: number
  total_words: number
  total_letters: number
  total_emojis: number
  total_media: number
  total_links: number
  total_deleted: number
  total_edited: number
  actions?: Record<string, number>
  by_person: PersonStats[]
  first_message_date: string
  last_message_date: string
  total_days: number
}

export interface ResponseTimeBucket {
  label: string
  count: number
  percentage: number
}

export interface PersonResponseTime {
  name: string
  average_minutes: number
  median_minutes: number
  buckets: ResponseTimeBucket[]
}

export interface ResponseTimeStats {
  by_person: PersonResponseTime[]
}

export interface ConversationStats {
  total_conversations: number
  avg_messages_per_conversation: number
  conversation_starters: Record<string, number>
  starter_percentages: Record<string, number>
}

export interface HourActivity {
  hour: number
  count: number
  percentage: number
}

export interface DayOfWeekActivity {
  day: string
  day_index: number
  count: number
  percentage: number
}

export interface DayActivity {
  date: string
  count: number
}

export interface MonthActivity {
  month: string
  count: number
  percentage: number
}

export interface TimeAnalysis {
  by_hour: HourActivity[]
  by_day_of_week: DayOfWeekActivity[]
  by_day: DayActivity[]
  by_month: MonthActivity[]
}

export interface HeatmapCell {
  day: number
  hour: number
  count: number
  intensity: number
}

export interface HeatmapData {
  cells: HeatmapCell[]
  max_count: number
}

export interface EmojiStat {
  emoji: string
  count: number
  percentage: number
  by_person: Record<string, number>
}

export interface EmojiStats {
  top_emojis: EmojiStat[]
  total_emojis: number
}

export interface WordStat {
  word: string
  count: number
  percentage: number
  by_person: Record<string, number>
}

export interface WordStats {
  top_words: WordStat[]
  total_words: number
}

export interface StreakInfo {
  length: number
  start_date: string
  end_date: string
}

export interface StreakBreak {
  last_message_date: string
  next_message_date: string
  gap_days: number
}

export interface StreakStats {
  current_streak: number
  longest_streak: StreakInfo
  all_streaks: StreakInfo[]
  streak_breaks: StreakBreak[]
  total_active_days: number
  average_messages_per_active_day: number
}

export interface MilestoneData {
  timeframe: string
  predicted_messages: number
  predicted_words: number
  predicted_days: number
}

export interface MilestonePrediction {
  current_rate_per_day: number
  predictions: MilestoneData[]
}

export interface AnalysisResult {
  message_stats: MessageStats
  response_times: ResponseTimeStats
  conversations: ConversationStats
  time_analysis: TimeAnalysis
  heatmap: HeatmapData
  emoji_stats: EmojiStats
  word_stats: WordStats
  streaks: StreakStats
  predictions: MilestonePrediction
  participants: string[]
}
