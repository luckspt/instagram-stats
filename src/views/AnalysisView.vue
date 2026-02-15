<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { 
  ArrowLeft, MessageCircle, Users, Clock, Calendar, 
  Flame, TrendingUp, Type
} from 'lucide-vue-next'
import { Button } from '@/components/ui'
import { useAnalysis } from '@/composables/useAnalysis'
import { formatDate } from '@/lib/utils'

import OverviewStats from '@/components/stats/OverviewStats.vue'
import PersonBreakdown from '@/components/stats/PersonBreakdown.vue'
import ResponseTimeChart from '@/components/charts/ResponseTimeChart.vue'
import ConversationStats from '@/components/stats/ConversationStats.vue'
import HourlyChart from '@/components/charts/HourlyChart.vue'
import DayOfWeekChart from '@/components/charts/DayOfWeekChart.vue'
import MonthlyChart from '@/components/charts/MonthlyChart.vue'
import ActivityHeatmap from '@/components/charts/ActivityHeatmap.vue'
import TopEmojis from '@/components/stats/TopEmojis.vue'
import TopWords from '@/components/stats/TopWords.vue'
import StreakStats from '@/components/stats/StreakStats.vue'
import Predictions from '@/components/stats/Predictions.vue'

const router = useRouter()
const { analysisData, clearAnalysis, parsedChats, allAnalysisData, selectChat, unselectChat } = useAnalysis()

const activeSection = ref('overview')

const sections = [
  { id: 'overview', label: 'Overview', icon: MessageCircle },
  { id: 'people', label: 'People', icon: Users },
  { id: 'response', label: 'Response Times', icon: Clock },
  { id: 'time', label: 'Time Analysis', icon: Calendar },
  { id: 'content', label: 'Content', icon: Type },
  { id: 'streaks', label: 'Streaks', icon: Flame },
  { id: 'predictions', label: 'Predictions', icon: TrendingUp },
]

const goBack = () => {
  goBackToList();
  // clearAnalysis()
  // router.push('/')
}

// Redirect to home only if there's no analysis data and no parsed chats waiting for selection
if (!analysisData.value && !(parsedChats && parsedChats.value && parsedChats.value.length > 0)) {
  router.push('/')
}

const data = computed(() => analysisData.value)

// If parsedChats is non-empty, show a selector to choose which chat to analyze.
const hasMultipleChats = computed(() => parsedChats.value && parsedChats.value.length > 0)
const selectedChat = ref<string | null>(null)

const chooseChat = (id: string) => {
  const ok = selectChat(id)
  if (ok) {
    selectedChat.value = id
  }
}

const chatDisplayName = (chat: { participants: string[]; label: string }) => {
  const p = chat.participants || []
  if (p.length === 0) return chat.label || 'Chat'
  if (p.length === 1) return p[0]
  if (p.length === 2) return `${p[0]} & ${p[1]}`
  return `${p[0]} +${p.length - 1}`
}

const goBackToList = () => {
  unselectChat()
  // keep on the same view; show list
}

const PARTICIPANTS_LIMIT = 14
const participantsNames = computed(() => {
  if (data.value.participants.length <= PARTICIPANTS_LIMIT) {
    return data.value.participants.join(' & ')
  }

  return data.value.participants.slice(0, PARTICIPANTS_LIMIT).join(' & ') + ` +${data.value.participants.length - PARTICIPANTS_LIMIT} more`
})
</script>

<template>
  <div v-if="data || hasMultipleChats" class="min-h-screen">
    <!-- Header -->
    <header class="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
      <div class="container mx-auto px-4 h-16 flex items-center justify-between">
        <div class="flex items-center gap-4">
          <Button variant="ghost" size="icon" @click="goBack">
            <ArrowLeft class="w-5 h-5" />
          </Button>
          <div>
            <h1 class="font-bold text-lg">Chat Analysis</h1>
            <p class="text-xs text-muted-foreground">
              <span v-if="data">{{ participantsNames }} · {{ formatDate(data.message_stats.first_message_date) }} - {{ formatDate(data.message_stats.last_message_date) }}</span>
              <span v-else-if="hasMultipleChats">Multiple chats parsed — select one to analyze</span>
              <span v-else>No data</span>
            </p>
          </div>
        </div>
        
        <Button variant="outline" @click="goBack">
          Analyze Another
        </Button>
      </div>
    </header>

    <!-- Navigation -->
    <nav class="border-b bg-background/50 backdrop-blur-sm sticky top-16 z-40 overflow-x-auto">
      <div class="container mx-auto px-4">
        <div class="flex gap-1 py-2">
          <button
            v-for="section in sections"
            :key="section.id"
            :class="[
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap',
              activeSection === section.id 
                ? 'bg-instagram/10 text-instagram' 
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            ]"
            @click="activeSection = section.id"
          >
            <component :is="section.icon" class="w-4 h-4" />
            {{ section.label }}
          </button>
        </div>
      </div>
    </nav>

    <!-- Main Content -->
    <main class="container mx-auto px-4 py-8">
      <!-- If we have parsedChats but no analysis data yet, show selector/instruction area -->
      <div v-if="!data && hasMultipleChats" class="space-y-6 text-center py-12">
        <h2 class="text-xl font-semibold">Multiple chats found</h2>
        <p class="text-muted-foreground">Please select a chat from the header dropdown to analyze one of the parsed chats.</p>
        <div class="mt-4 flex flex-col items-center gap-2">
          <div v-for="chat in parsedChats" :key="chat.id" class="w-full max-w-xl">
            <div class="flex items-center justify-between p-3 border rounded">
              <div class="text-sm">
                <div class="font-medium">{{ chatDisplayName(chat) }}</div>
                <div class="text-xs text-muted-foreground">{{ chat.participants.join(' & ') }} · {{ chat.messageCount }} messages</div>
              </div>
              <div>
                <button class="px-3 py-1 rounded bg-instagram text-white" @click="chooseChat(chat.id)">Analyze</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <transition v-else name="section" mode="out-in">
        <!-- Overview Section -->
        <div v-if="activeSection === 'overview'" key="overview" class="space-y-8">
          <OverviewStats :stats="data!.message_stats" />
          
          <div class="grid lg:grid-cols-2 gap-6">
            <HourlyChart :data="data!.time_analysis.by_hour" />
            <DayOfWeekChart :data="data!.time_analysis.by_day_of_week" />
          </div>
          
          <ActivityHeatmap :data="data!.heatmap" />
        </div>

        <!-- People Section -->
        <div v-else-if="activeSection === 'people'" key="people" class="space-y-8">
          <PersonBreakdown :stats="data!.message_stats" :participants="data!.participants" />
        </div>

        <!-- Response Times Section -->
        <div v-else-if="activeSection === 'response'" key="response" class="space-y-8">
          <ResponseTimeChart :data="data!.response_times" :participants="data!.participants" />
          <ConversationStats :data="data!.conversations" :participants="data!.participants" />
        </div>

        <!-- Time Analysis Section -->
        <div v-else-if="activeSection === 'time'" key="time" class="space-y-8">
          <div class="grid lg:grid-cols-2 gap-6">
            <HourlyChart :data="data!.time_analysis.by_hour" />
            <DayOfWeekChart :data="data!.time_analysis.by_day_of_week" />
          </div>
          <MonthlyChart :data="data!.time_analysis.by_month" />
          <ActivityHeatmap :data="data!.heatmap" />
        </div>

        <!-- Content Section -->
        <div v-else-if="activeSection === 'content'" key="content" class="space-y-8">
          <div class="grid lg:grid-cols-2 gap-6">
            <TopEmojis :data="data!.emoji_stats" :participants="data!.participants" />
            <TopWords :data="data!.word_stats" :participants="data!.participants" />
          </div>
        </div>

        <!-- Streaks Section -->
        <div v-else-if="activeSection === 'streaks'" key="streaks" class="space-y-8">
          <StreakStats :data="data!.streaks" />
        </div>

        <!-- Predictions Section -->
        <div v-else-if="activeSection === 'predictions'" key="predictions" class="space-y-8">
          <Predictions :data="data!.predictions" :current-stats="data!.message_stats" />
        </div>
      </transition>
    </main>
  </div>
</template>

<style scoped>
.section-enter-active,
.section-leave-active {
  transition: all 0.3s ease;
}

.section-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.section-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}
</style>
