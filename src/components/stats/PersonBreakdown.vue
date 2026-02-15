<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { PieChart } from 'echarts/charts'
import { TooltipComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { Card, CardHeader, CardTitle, CardContent, AnimatedNumber, Progress, Badge } from '@/components/ui'
import { getPersonColor, getPersonBgColor, getPersonTextColor, formatNumber } from '@/lib/utils'
import type { MessageStats } from '@/types'
import type { EChartsOption } from 'echarts'

// Register ECharts components
use([PieChart, TooltipComponent, LegendComponent, CanvasRenderer])

interface Props {
  stats: MessageStats
  participants: string[]
}

const props = defineProps<Props>()

const chartOptions = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'item',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderColor: 'transparent',
    textStyle: {
      color: '#fff'
    },
    formatter: (params: any) => {
      return `<strong>${params.name}</strong><br/>
              ${formatNumber(params.value)} messages<br/>
              ${params.percent.toFixed(1)}%`
    }
  },
  series: [{
    type: 'pie',
    radius: ['45%', '70%'],
    center: ['50%', '50%'],
    avoidLabelOverlap: false,
    itemStyle: {
      borderRadius: 4,
      borderColor: '#fff',
      borderWidth: 2
    },
    label: {
      show: false
    },
    emphasis: {
      scale: true,
      scaleSize: 10
    },
    data: props.stats.by_person.map(p => ({
      value: p.message_count,
      name: p.name,
      itemStyle: {
        color: getPersonColor(p.name, props.participants)
      }
    }))
  }],
  animationType: 'scale',
  animationEasing: 'cubicOut',
  animationDuration: 1000
}))

// const metrics = [
//   { key: 'message_count', label: 'Messages' },
//   { key: 'word_count', label: 'Words' },
//   { key: 'emoji_count', label: 'Emojis' },
//   { key: 'media_count', label: 'Media' },
//   { key: 'link_count', label: 'Links' },
// ]
</script>

<template>
  <div>
    <h2 class="text-2xl font-bold mb-6">People</h2>
    
    <div class="grid lg:grid-cols-3 gap-6">
      <!-- Chart -->
      <Card class="lg:col-span-1">
        <CardHeader>
          <CardTitle>Message Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="h-64 relative">
            <VChart :option="chartOptions" autoresize />
            <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div class="text-center">
                <div class="text-3xl font-bold">
                  <AnimatedNumber :value="stats.total_messages" />
                </div>
                <div class="text-sm text-muted-foreground">Total</div>
              </div>
            </div>
          </div>
          
          <!-- Legend -->
          <div class="flex flex-wrap justify-center gap-4 mt-4">
            <div 
              v-for="person in stats.by_person" 
              :key="person.name"
              class="flex items-center gap-2"
            >
              <div 
                class="w-3 h-3 rounded-full" 
                :style="{ backgroundColor: getPersonColor(person.name, participants) }"
              />
              <span class="text-sm">{{ person.name }}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Detailed Stats -->
      <Card class="lg:col-span-2">
        <CardHeader>
          <CardTitle>Detailed Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="space-y-6">
            <div 
              v-for="person in stats.by_person" 
              :key="person.name"
              class="p-4 rounded-xl transition-all hover:bg-muted/50"
              :class="getPersonBgColor(person.name, participants)"
            >
              <div class="flex items-center justify-between mb-4">
                <div class="flex items-center gap-3">
                  <div 
                    class="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                    :style="{ backgroundColor: getPersonColor(person.name, participants) }"
                  >
                    {{ person.name.charAt(0).toUpperCase() }}
                  </div>
                  <div>
                    <h4 class="font-semibold">{{ person.name }}</h4>
                    <p class="text-sm text-muted-foreground">
                      {{ person.percentage.toFixed(1) }}% of messages
                    </p>
                  </div>
                </div>
                <div class="text-right">
                  <div class="text-2xl font-bold" :class="getPersonTextColor(person.name, participants)">
                    <AnimatedNumber :value="person.message_count" />
                  </div>
                  <div class="text-sm text-muted-foreground">messages</div>
                </div>
              </div>
              
              <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <div class="text-muted-foreground">Words</div>
                  <div class="font-semibold">
                    <AnimatedNumber :value="person.word_count" />
                  </div>
                </div>
                <div>
                  <div class="text-muted-foreground">Emojis</div>
                  <div class="font-semibold">
                    <AnimatedNumber :value="person.emoji_count" />
                  </div>
                </div>
                <div>
                  <div class="text-muted-foreground">Media</div>
                  <div class="font-semibold">
                    <AnimatedNumber :value="person.media_count" />
                  </div>
                </div>
                <div>
                  <div class="text-muted-foreground">Links</div>
                  <div class="font-semibold">
                    <AnimatedNumber :value="person.link_count" />
                  </div>
                </div>
              </div>

              <div class="mt-3">
                <div class="text-sm text-muted-foreground mb-2">Actions</div>
                <div class="flex gap-2 flex-wrap">
                  <template v-if="person.action_counts">
                    <span v-for="([action, cnt]) in Object.entries(person.action_counts).sort((a,b)=>b[1]-a[1])" :key="action" class="flex items-center gap-2 text-xs px-2 py-1 rounded-full bg-muted/40">
                      <span class="font-medium capitalize">{{ action.replace(/_/g,' ') }}</span>
                      <AnimatedNumber :value="cnt as number" :duration="600" />
                    </span>
                  </template>
                  <span v-else class="text-xs text-muted-foreground">No actions</span>
                </div>

                <div class="mt-3">
                  <Progress :value="person.percentage" :max="100" />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
