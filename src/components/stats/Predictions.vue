<script setup lang="ts">
import { TrendingUp, MessageCircle, Type, Calendar } from 'lucide-vue-next'
import { Card, CardHeader, CardTitle, CardContent, AnimatedNumber } from '@/components/ui'
import { formatNumber } from '@/lib/utils'
import type { MilestonePrediction, MessageStats } from '@/types'

interface Props {
  data: MilestonePrediction
  currentStats: MessageStats
}

defineProps<Props>()
</script>

<template>
  <div>
    <h2 class="text-2xl font-bold mb-6">Future Predictions</h2>
    
    <!-- Current Rate -->
    <Card class="mb-6">
      <CardContent class="p-6">
        <div class="flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl bg-instagram/10 flex items-center justify-center">
            <TrendingUp class="w-7 h-7 text-instagram" />
          </div>
          <div>
            <div class="text-3xl font-bold">
              {{ data.current_rate_per_day.toFixed(1) }}
            </div>
            <div class="text-muted-foreground">messages per day (average)</div>
          </div>
        </div>
      </CardContent>
    </Card>
    
    <!-- Predictions Grid -->
    <div class="grid md:grid-cols-3 gap-6 animate-stagger">
      <Card 
        v-for="prediction in data.predictions" 
        :key="prediction.timeframe"
        hoverable
        class="overflow-hidden"
      >
        <CardHeader class="pb-2">
          <CardTitle class="text-lg">In {{ prediction.timeframe }}</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="space-y-4">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-instagram/10 flex items-center justify-center">
                <MessageCircle class="w-5 h-5 text-instagram" />
              </div>
              <div>
                <div class="text-2xl font-bold">
                  <AnimatedNumber :value="prediction.predicted_messages" />
                </div>
                <div class="text-xs text-muted-foreground">Total Messages</div>
              </div>
            </div>
            
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Type class="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <div class="text-2xl font-bold">
                  <AnimatedNumber :value="prediction.predicted_words" />
                </div>
                <div class="text-xs text-muted-foreground">Total Words</div>
              </div>
            </div>
            
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <Calendar class="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <div class="text-2xl font-bold">
                  <AnimatedNumber :value="prediction.predicted_days" />
                </div>
                <div class="text-xs text-muted-foreground">Days Chatting</div>
              </div>
            </div>
          </div>
          
          <!-- Growth indicators -->
          <div class="mt-4 pt-4 border-t">
            <div class="text-xs text-muted-foreground">
              <span class="text-instagram font-medium">
                +{{ formatNumber(prediction.predicted_messages - currentStats.total_messages) }}
              </span>
              messages from now
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
    
    <Card class="mt-6">
      <CardContent class="p-6">
        <p class="text-sm text-muted-foreground">
          These predictions are based on your current messaging rate and assume 
          consistent activity. Actual results may vary based on your communication patterns.
        </p>
      </CardContent>
    </Card>
  </div>
</template>
