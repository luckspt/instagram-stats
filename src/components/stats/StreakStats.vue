<script setup lang="ts">
import { computed, ref } from 'vue'
import { Flame, Calendar, TrendingUp, Award, ChevronDown, ChevronUp, AlertCircle } from 'lucide-vue-next'
import { Card, CardHeader, CardTitle, CardContent, AnimatedNumber, Badge } from '@/components/ui'
import { formatDate } from '@/lib/utils'
import type { StreakStats as StreakStatsType } from '@/types'

interface Props {
  data: StreakStatsType
}

const props = defineProps<Props>()

const showAllStreaks = ref(false)
const showAllBreaks = ref(false)
const streakSortMode = ref<'length' | 'chronological'>('length')

const allStreaks = computed(() => props.data.all_streaks ?? [])
const streakBreaks = computed(() => props.data.streak_breaks ?? [])

const sortedStreaks = computed(() => {
  const streaks = [...allStreaks.value]
  if (streakSortMode.value === 'chronological') {
    return streaks.sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime())
  }
  // Already sorted by length from backend
  return streaks
})

const displayedStreaks = computed(() => 
  showAllStreaks.value ? sortedStreaks.value : sortedStreaks.value.slice(0, 10)
)
const displayedBreaks = computed(() =>
  showAllBreaks.value ? streakBreaks.value : streakBreaks.value.slice(0, 5)
)

const longestStreakLength = computed(() => props.data.longest_streak?.length ?? 1)
</script>

<template>
  <div>
    <h2 class="text-2xl font-bold mb-6">Streaks & Activity</h2>
    
    <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-6 animate-stagger">
      <!-- Current Streak -->
      <Card hoverable class="overflow-hidden">
        <CardContent class="p-6">
          <div class="flex items-center gap-4 mb-4">
            <div class="w-14 h-14 rounded-2xl bg-orange-500/10 flex items-center justify-center">
              <Flame class="w-7 h-7 text-orange-500" />
            </div>
          </div>
          <div class="text-4xl font-bold text-orange-500 mb-1">
            <AnimatedNumber :value="data.current_streak" />
            <span class="text-lg font-normal text-muted-foreground ml-1">days</span>
          </div>
          <div class="text-sm text-muted-foreground">Current Streak</div>
        </CardContent>
      </Card>

      <!-- Longest Streak -->
      <Card hoverable class="overflow-hidden">
        <CardContent class="p-6">
          <div class="flex items-center gap-4 mb-4">
            <div class="w-14 h-14 rounded-2xl bg-instagram/10 flex items-center justify-center">
              <Award class="w-7 h-7 text-instagram" />
            </div>
          </div>
          <div class="text-4xl font-bold text-instagram mb-1">
            <AnimatedNumber :value="data.longest_streak.length" />
            <span class="text-lg font-normal text-muted-foreground ml-1">days</span>
          </div>
          <div class="text-sm text-muted-foreground">Longest Streak</div>
          <div v-if="data.longest_streak.start_date" class="text-xs text-muted-foreground mt-2">
            {{ formatDate(data.longest_streak.start_date) }} - {{ formatDate(data.longest_streak.end_date) }}
          </div>
        </CardContent>
      </Card>

      <!-- Total Active Days -->
      <Card hoverable class="overflow-hidden">
        <CardContent class="p-6">
          <div class="flex items-center gap-4 mb-4">
            <div class="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center">
              <Calendar class="w-7 h-7 text-blue-500" />
            </div>
          </div>
          <div class="text-4xl font-bold text-blue-500 mb-1">
            <AnimatedNumber :value="data.total_active_days" />
          </div>
          <div class="text-sm text-muted-foreground">Active Days</div>
        </CardContent>
      </Card>

      <!-- Average Per Day -->
      <Card hoverable class="overflow-hidden">
        <CardContent class="p-6">
          <div class="flex items-center gap-4 mb-4">
            <div class="w-14 h-14 rounded-2xl bg-purple-500/10 flex items-center justify-center">
              <TrendingUp class="w-7 h-7 text-purple-500" />
            </div>
          </div>
          <div class="text-4xl font-bold text-purple-500 mb-1">
            {{ data.average_messages_per_active_day.toFixed(1) }}
          </div>
          <div class="text-sm text-muted-foreground">Avg Messages/Day</div>
        </CardContent>
      </Card>
    </div>
    
    <!-- All Streaks List -->
    <Card class="mt-6">
      <CardHeader class="flex flex-row items-center justify-between">
        <CardTitle class="flex items-center gap-2">
          <Flame class="w-5 h-5 text-orange-500" />
          All Streaks
          <Badge 
            :text="`${allStreaks.length} total`"
            size="sm"
            class="bg-muted text-muted-foreground ring-0 ml-2"
          />
        </CardTitle>
        
        <!-- Sort Toggle -->
        <div class="flex items-center gap-2">
          <button
            class="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-colors"
            :class="streakSortMode === 'length' ? 'bg-instagram/10 text-instagram' : 'bg-muted text-muted-foreground hover:text-foreground'"
            @click="streakSortMode = 'length'"
          >
            <Award class="w-4 h-4" />
            By Length
          </button>
          <button
            class="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-colors"
            :class="streakSortMode === 'chronological' ? 'bg-instagram/10 text-instagram' : 'bg-muted text-muted-foreground hover:text-foreground'"
            @click="streakSortMode = 'chronological'"
          >
            <Calendar class="w-4 h-4" />
            By Date
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <div class="space-y-2">
          <div 
            v-for="(streak, index) in displayedStreaks" 
            :key="`${streak.start_date}-${streak.end_date}`"
            class="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors"
            :class="{ 'bg-instagram/5 border border-instagram/20': streak.length === longestStreakLength }"
          >
            <!-- Rank -->
            <div 
              class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
              :class="streak.length === longestStreakLength ? 'bg-instagram/20 text-instagram' : 'bg-muted text-muted-foreground'"
            >
              {{ index + 1 }}
            </div>
            
            <!-- Streak Info -->
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <span class="font-semibold text-lg">
                  {{ streak.length }} day{{ streak.length !== 1 ? 's' : '' }}
                </span>
                <Badge 
                  v-if="streak.length === longestStreakLength"
                  text="Longest"
                  size="sm"
                  class="bg-instagram/10 text-instagram ring-0"
                />
                <Badge 
                  v-if="streak.start_date === allStreaks[allStreaks.length - 1]?.start_date && data.current_streak > 0"
                  text="Current"
                  size="sm"
                  class="bg-orange-500/10 text-orange-500 ring-0"
                />
              </div>
              <div class="text-sm text-muted-foreground">
                {{ formatDate(streak.start_date) }} — {{ formatDate(streak.end_date) }}
              </div>
            </div>
            
            <!-- Visual bar -->
            <div class="w-32 h-2 bg-muted rounded-full overflow-hidden flex-shrink-0 hidden sm:block">
              <div 
                class="h-full rounded-full transition-all duration-1000"
                :class="streak.length === longestStreakLength ? 'bg-instagram' : 'bg-orange-400'"
                :style="{ width: `${(streak.length / longestStreakLength) * 100}%` }"
              />
            </div>
          </div>
        </div>
        
        <!-- Show More/Less Button -->
        <button
          v-if="allStreaks.length > 10"
          class="w-full mt-4 py-2 text-sm text-muted-foreground hover:text-foreground flex items-center justify-center gap-1 transition-colors"
          @click="showAllStreaks = !showAllStreaks"
        >
          <template v-if="showAllStreaks">
            <ChevronUp class="w-4 h-4" />
            Show less
          </template>
          <template v-else>
            <ChevronDown class="w-4 h-4" />
            Show all {{ allStreaks.length }} streaks
          </template>
        </button>
      </CardContent>
    </Card>
    
    <!-- Streak Breaks (Gaps) -->
    <Card v-if="streakBreaks.length > 0" class="mt-6">
      <CardHeader>
        <CardTitle class="flex items-center gap-2">
          <AlertCircle class="w-5 h-5 text-red-500" />
          Streak Breaks
          <Badge 
            :text="`${streakBreaks.length} gap${streakBreaks.length !== 1 ? 's' : ''}`"
            size="sm"
            class="bg-red-500/10 text-red-500 ring-0 ml-2"
          />
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p class="text-sm text-muted-foreground mb-4">
          Days where no messages were sent, breaking the streak (sorted by longest gap first):
        </p>
        <div class="space-y-2">
          <div 
            v-for="(breakInfo, index) in displayedBreaks" 
            :key="`${breakInfo.last_message_date}-${breakInfo.next_message_date}`"
            class="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors"
            :class="{ 'bg-red-500/5 border border-red-500/20': index === 0 }"
          >
            <!-- Gap days -->
            <div 
              class="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
              :class="index === 0 ? 'bg-red-500/20 text-red-500' : 'bg-muted text-muted-foreground'"
            >
              {{ breakInfo.gap_days }}d
            </div>
            
            <!-- Break Info -->
            <div class="flex-1 min-w-0">
              <div class="font-medium">
                {{ breakInfo.gap_days }} day{{ breakInfo.gap_days !== 1 ? 's' : '' }} without messages
              </div>
              <div class="text-sm text-muted-foreground">
                Last message: <span class="font-medium">{{ formatDate(breakInfo.last_message_date) }}</span>
                <span class="mx-2">→</span>
                Next message: <span class="font-medium">{{ formatDate(breakInfo.next_message_date) }}</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Show More/Less Button for Breaks -->
        <button
          v-if="streakBreaks.length > 5"
          class="w-full mt-4 py-2 text-sm text-muted-foreground hover:text-foreground flex items-center justify-center gap-1 transition-colors"
          @click="showAllBreaks = !showAllBreaks"
        >
          <template v-if="showAllBreaks">
            <ChevronUp class="w-4 h-4" />
            Show less
          </template>
          <template v-else>
            <ChevronDown class="w-4 h-4" />
            Show all {{ streakBreaks.length }} breaks
          </template>
        </button>
      </CardContent>
    </Card>
  </div>
</template>
