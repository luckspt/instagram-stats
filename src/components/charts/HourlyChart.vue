<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui'
import type { HourActivity } from '@/types'
import type { EChartsOption } from 'echarts'

// Register ECharts components
use([BarChart, GridComponent, TooltipComponent, CanvasRenderer])

interface Props {
  data: HourActivity[]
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
      const hourData = props.data[params.dataIndex]
      return `<strong>${hourData.hour}:00</strong><br/>
              ${params.value.toLocaleString()} messages<br/>
              ${hourData.percentage.toFixed(1)}% of total`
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
    data: props.data.map((h, i) => i % 3 === 0 ? `${h.hour}h` : ''),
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
    data: props.data.map(h => {
      const intensity = h.percentage / Math.max(...props.data.map(d => d.percentage))
      return {
        value: h.count,
        itemStyle: {
          color: `hsla(339, 69%, 58%, ${0.3 + intensity * 0.7})`,
          borderRadius: [4, 4, 0, 0]
        }
      }
    }),
    barWidth: '60%',
    animationDelay: (idx: number) => idx * 30,
  }],
  animationEasing: 'cubicOut',
  animationDuration: 1000
}))

// Find peak hours
const peakHour = computed(() => {
  const max = Math.max(...props.data.map(h => h.count))
  return props.data.find(h => h.count === max)
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Activity by Hour</CardTitle>
      <p class="text-sm text-muted-foreground">
        Peak activity at <span class="font-semibold text-instagram">{{ peakHour?.hour }}:00</span>
      </p>
    </CardHeader>
    <CardContent>
      <div class="h-64">
        <VChart :option="chartOptions" autoresize />
      </div>
    </CardContent>
  </Card>
</template>
