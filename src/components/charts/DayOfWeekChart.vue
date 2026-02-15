<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui'
import type { DayOfWeekActivity } from '@/types'
import type { EChartsOption } from 'echarts'

// Register ECharts components
use([BarChart, GridComponent, TooltipComponent, CanvasRenderer])

interface Props {
  data: DayOfWeekActivity[]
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
      const dayData = props.data[params.dataIndex]
      return `<strong>${dayData.day}</strong><br/>
              ${params.value.toLocaleString()} messages<br/>
              ${dayData.percentage.toFixed(1)}% of total`
    }
  },
  grid: {
    left: '3%',
    right: '3%',
    top: '5%',
    bottom: '10%',
    containLabel: true
  },
  xAxis: {
    type: 'category',
    data: props.data.map(d => d.day.slice(0, 3)),
    axisTick: {
      show: false
    },
    axisLine: {
      show: false
    }
  },
  yAxis: {
    type: 'value',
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
  series: [{
    type: 'bar',
    data: props.data.map(d => {
      const intensity = d.percentage / Math.max(...props.data.map(x => x.percentage))
      return {
        value: d.count,
        itemStyle: {
          color: `hsla(262, 83%, 58%, ${0.3 + intensity * 0.7})`,
          borderRadius: [6, 6, 0, 0]
        }
      }
    }),
    barWidth: '60%',
    animationDelay: (idx: number) => idx * 100,
  }],
  animationEasing: 'cubicOut',
  animationDuration: 1000
}))

// Find most active day
const mostActiveDay = computed(() => {
  const max = Math.max(...props.data.map(d => d.count))
  return props.data.find(d => d.count === max)
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Activity by Day of Week</CardTitle>
      <p class="text-sm text-muted-foreground">
        Most active on <span class="font-semibold text-purple-500">{{ mostActiveDay?.day }}s</span>
      </p>
    </CardHeader>
    <CardContent>
      <div class="h-64">
        <VChart :option="chartOptions" autoresize/>
      </div>
    </CardContent>
  </Card>
</template>
