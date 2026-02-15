<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui'
import type { MonthActivity } from '@/types'
import type { EChartsOption } from 'echarts'

// Register ECharts components
use([LineChart, GridComponent, TooltipComponent, CanvasRenderer])

interface Props {
  data: MonthActivity[]
}

const props = defineProps<Props>()

const formatMonth = (m: string) => {
  const [year, month] = m.split('-')
  const date = new Date(parseInt(year), parseInt(month) - 1)
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
}

const chartOptions = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderColor: 'transparent',
    textStyle: {
      color: '#fff'
    },
    formatter: (params: any) => {
      const data = params[0]
      const monthData = props.data[data.dataIndex]
      return `<strong>${formatMonth(monthData.month)}</strong><br/>
              ${data.value.toLocaleString()} messages<br/>
              ${monthData.percentage.toFixed(1)}% of total`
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
    data: props.data.map(m => formatMonth(m.month)),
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
    type: 'line',
    data: props.data.map(m => m.count),
    smooth: 0.4,
    symbol: 'circle',
    symbolSize: 8,
    itemStyle: {
      color: 'hsl(339, 69%, 58%)',
      borderColor: '#fff',
      borderWidth: 2
    },
    lineStyle: {
      color: 'hsl(339, 69%, 58%)',
      width: 3
    },
    areaStyle: {
      color: 'hsla(339, 69%, 58%, 0.1)'
    },
    emphasis: {
      scale: true,
      symbolSize: 12
    }
  }],
  animationEasing: 'cubicOut',
  animationDuration: 1500
}))

// Calculate trend
const trend = computed(() => {
  if (props.data.length < 2) return 'stable'
  const firstHalf = props.data.slice(0, Math.floor(props.data.length / 2))
  const secondHalf = props.data.slice(Math.floor(props.data.length / 2))
  const firstAvg = firstHalf.reduce((a, b) => a + b.count, 0) / firstHalf.length
  const secondAvg = secondHalf.reduce((a, b) => a + b.count, 0) / secondHalf.length
  const change = ((secondAvg - firstAvg) / firstAvg) * 100
  if (change > 10) return 'increasing'
  if (change < -10) return 'decreasing'
  return 'stable'
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Monthly Activity</CardTitle>
      <p class="text-sm text-muted-foreground">
        Activity is 
        <span 
          :class="[
            'font-semibold',
            trend === 'increasing' ? 'text-instagram' : 
            trend === 'decreasing' ? 'text-orange-500' : 'text-blue-500'
          ]"
        >
          {{ trend }}
        </span>
        over time
      </p>
    </CardHeader>
    <CardContent>
      <div class="h-80">
        <VChart :option="chartOptions" autoresize />
      </div>
    </CardContent>
  </Card>
</template>
