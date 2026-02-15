<script setup lang="ts">
import { computed } from 'vue'
import { Card, CardHeader, CardTitle, CardContent, AnimatedNumber, Badge } from '@/components/ui'
import { getPersonColor, getPersonTextColor } from '@/lib/utils'
import type { WordStats } from '@/types'

interface Props {
  data: WordStats
  participants: string[]
}

const props = defineProps<Props>()

const topWords = computed(() => props.data.top_words.slice(0, 20))
const maxCount = computed(() => Math.max(...props.data.top_words.map(w => w.count)))

// Sort by_person entries by count descending
const sortedByPerson = (byPerson: Record<string, number>) => {
  return Object.entries(byPerson).sort((a, b) => b[1] - a[1])
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="flex items-center gap-2">
        <span class="text-2xl">💬</span>
        Top Words
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div class="mb-4 text-sm text-muted-foreground">
        Total words analyzed: <span class="font-semibold">{{ data.total_words.toLocaleString() }}</span>
      </div>
      
      <div class="space-y-3">
        <div 
          v-for="(word) in topWords" 
          :key="word.word"
          class="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors"
        >
          <div class="flex items-center gap-3 min-w-0 flex-1">
            <span class="font-mono font-semibold text-lg min-w-[80px]">{{ word.word }}</span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="font-semibold">
                  <AnimatedNumber :value="word.count" :duration="800" />
                </span>
                <Badge 
                  :text="`${word.percentage.toFixed(1)}%`" 
                  size="sm"
                  class="bg-muted text-muted-foreground ring-0"
                />
              </div>
              <div class="flex gap-2 mt-1 flex-wrap">
                <span 
                  v-for="[person, count] in sortedByPerson(word.by_person)"
                  :key="person"
                  class="text-xs px-2 py-0.5 rounded-full"
                  :class="[getPersonTextColor(person, participants)]"
                  :style="{ backgroundColor: getPersonColor(person, participants) + '20' }"
                >
                  {{ person }}: {{ count }}
                </span>
              </div>
            </div>
          </div>
          
          <!-- Bar visualization -->
          <div class="w-24 h-2 bg-muted rounded-full overflow-hidden flex-shrink-0">
            <div 
              class="h-full bg-gradient-to-r from-blue-400 to-purple-400 rounded-full transition-all duration-1000"
              :style="{ width: `${(word.count / maxCount) * 100}%` }"
            />
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
