<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { PieChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { MessageSquare, Users } from 'lucide-vue-next'
import { Card, CardHeader, CardTitle, CardContent, AnimatedNumber } from '@/components/ui'
import { getPersonColor } from '@/lib/utils'
import type { ConversationStats as ConversationStatsType } from '@/types'
import type { EChartsOption } from 'echarts'

// Register ECharts components
use([PieChart, TooltipComponent, CanvasRenderer])

interface Props {
  data: ConversationStatsType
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
      const percentage = props.data.starter_percentages[params.name]?.toFixed(1) || '0'
      return `<strong>${params.name}</strong><br/>
              ${params.value} conversations<br/>
              ${percentage}%`
    }
  },
  series: [{
    type: 'pie',
    radius: ['40%', '65%'],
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
      scaleSize: 8
    },
    data: Object.entries(props.data.conversation_starters).map(([name, count]) => ({
      value: count,
      name: name,
      itemStyle: {
        color: getPersonColor(name, props.participants)
      }
    }))
  }],
  animationType: 'scale',
  animationEasing: 'cubicOut',
  animationDuration: 1000
}))
</script>

<template>
  <div>
    <h2 class="text-2xl font-bold mb-6">Conversations</h2>
    
    <div class="grid md:grid-cols-3 gap-6">
      <!-- Stats Cards -->
      <Card hoverable>
        <CardContent class="p-6">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 rounded-xl bg-instagram/10 flex items-center justify-center">
              <MessageSquare class="w-6 h-6 text-instagram" />
            </div>
            <div>
              <div class="text-3xl font-bold">
                <AnimatedNumber :value="data.total_conversations" />
              </div>
              <div class="text-sm text-muted-foreground">Total Conversations</div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card hoverable>
        <CardContent class="p-6">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Users class="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <div class="text-3xl font-bold">
                <AnimatedNumber :value="data.avg_messages_per_conversation" :format="false" />
              </div>
              <div class="text-sm text-muted-foreground">Avg Messages/Conversation</div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <!-- Who Starts Chart -->
      <Card class="md:row-span-2">
        <CardHeader>
          <CardTitle>Who Starts Conversations?</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="h-48 relative">
            <VChart :option="chartOptions" autoresize />
          </div>
          
          <!-- Legend -->
          <div class="space-y-2 mt-4">
            <div 
              v-for="(count, person) in data.conversation_starters" 
              :key="person"
              class="flex items-center justify-between"
            >
              <div class="flex items-center gap-2">
                <div 
                  class="w-3 h-3 rounded-full" 
                  :style="{ backgroundColor: getPersonColor(person as string, participants) }"
                />
                <span class="text-sm">{{ person }}</span>
              </div>
              <div class="text-sm font-medium">
                {{ count }} ({{ data.starter_percentages[person as string]?.toFixed(1) }}%)
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <!-- Info -->
      <Card class="md:col-span-2">
        <CardContent class="p-6">
          <p class="text-muted-foreground">
            A conversation is detected when there's a gap of 4+ hours between messages. 
            The person who sends the first message after the gap is considered the conversation starter.
          </p>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
