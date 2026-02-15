<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui'
import { formatDuration, getPersonColor } from '@/lib/utils'
import type { ResponseTimeStats } from '@/types'
import type { EChartsOption } from 'echarts'

// Register ECharts components
use([BarChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])

interface Props {
  data: ResponseTimeStats
  participants: string[]
}

const props = defineProps<Props>()

// Sort by average response time (fastest responder first)
const sortedByPerson = computed(() => 
  [...props.data.by_person].sort((a, b) => a.average_minutes - b.average_minutes)
)

const chartOptions = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'item',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderColor: 'transparent',
    textStyle: {
      color: '#fff'
    },
    formatter: (params: any) => {
      return `<strong>${params.seriesName}</strong><br/>
              ${params.name}: ${params.value.toFixed(1)}%`
    }
  },
  legend: {
    top: 0,
    data: sortedByPerson.value.map(p => p.name),
    itemStyle: {
      borderWidth: 0
    }
  },
  grid: {
    left: '3%',
    right: '3%',
    top: '12%',
    bottom: '10%',
    containLabel: true
  },
  xAxis: {
    type: 'category',
    data: props.data.by_person[0]?.buckets.map(b => b.label) || [],
    axisTick: {
      show: false
    },
    axisLine: {
      show: false
    }
  },
  yAxis: {
    type: 'value',
    max: 100,
    axisLabel: {
      formatter: '{value}%'
    },
    splitLine: {
      lineStyle: {
        color: 'rgba(0, 0, 0, 0.05)'
      }
    },
    axisLine: {
      show: false
    },
    axisTick: {
      show: false
    }
  },
  series: sortedByPerson.value.map(person => ({
    name: person.name,
    type: 'bar',
    data: person.buckets.map(b => b.percentage),
    itemStyle: {
      color: getPersonColor(person.name, props.participants),
      borderRadius: [6, 6, 0, 0]
    },
    barGap: '10%'
  })),
  animationEasing: 'cubicOut',
  animationDuration: 1200
}))
</script>

<template>
  <div>
    <h2 class="text-2xl font-bold mb-6">Response Times</h2>
    
    <!-- Summary Cards -->
    <div class="grid md:grid-cols-2 gap-4 mb-6 animate-stagger">
      <Card 
        v-for="person in sortedByPerson" 
        :key="person.name"
        hoverable
      >
        <CardContent class="p-6">
          <div class="flex items-center gap-4">
            <div 
              class="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg"
              :style="{ backgroundColor: getPersonColor(person.name, participants) }"
            >
              {{ person.name.charAt(0).toUpperCase() }}
            </div>
            <div class="flex-1">
              <h4 class="font-semibold">{{ person.name }}</h4>
              <div class="grid grid-cols-2 gap-4 mt-2">
                <div>
                  <div class="text-2xl font-bold" :style="{ color: getPersonColor(person.name, participants) }">
                    {{ formatDuration(person.average_minutes) }}
                  </div>
                  <div class="text-xs text-muted-foreground">Average</div>
                </div>
                <div>
                  <div class="text-2xl font-bold" :style="{ color: getPersonColor(person.name, participants) }">
                    {{ formatDuration(person.median_minutes) }}
                  </div>
                  <div class="text-xs text-muted-foreground">Median</div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
    
    <!-- Chart -->
    <Card>
      <CardHeader>
        <CardTitle>Response Time Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <div class="h-80">
          <VChart :option="chartOptions" autoresize />
        </div>
      </CardContent>
    </Card>
  </div>
</template>
