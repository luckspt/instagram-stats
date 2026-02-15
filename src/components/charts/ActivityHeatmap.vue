<script setup lang="ts">
import { computed, ref } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui'
import type { HeatmapData } from '@/types'

interface Props {
  data: HeatmapData
}

const props = defineProps<Props>()

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hours = Array.from({ length: 24 }, (_, i) => i)

const hoveredCell = ref<{ day: number; hour: number } | null>(null)

const getCellData = (day: number, hour: number) => {
  return props.data.cells.find(c => c.day === day && c.hour === hour) || {
    day,
    hour,
    count: 0,
    intensity: 0,
  }
}

const getColor = (intensity: number) => {
  if (intensity === 0) return 'bg-muted'
  if (intensity < 0.25) return 'bg-instagram/20'
  if (intensity < 0.5) return 'bg-instagram/40'
  if (intensity < 0.75) return 'bg-instagram/60'
  return 'bg-instagram'
}

const hoveredData = computed(() => {
  if (!hoveredCell.value) return null
  return getCellData(hoveredCell.value.day, hoveredCell.value.hour)
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Activity Heatmap</CardTitle>
      <p class="text-sm text-muted-foreground">
        Message activity by day of week and hour
      </p>
    </CardHeader>
    <CardContent>
      <div class="overflow-x-auto">
        <div class="min-w-[600px]">
          <!-- Hour labels -->
          <div class="flex mb-2 ml-12">
            <div 
              v-for="hour in hours" 
              :key="hour"
              class="flex-1 text-center text-xs text-muted-foreground"
            >
              {{ hour % 6 === 0 ? `${hour}h` : '' }}
            </div>
          </div>
          
          <!-- Grid -->
          <div class="space-y-1">
            <div 
              v-for="(day, dayIndex) in days" 
              :key="day"
              class="flex items-center gap-2"
            >
              <div class="w-10 text-xs text-muted-foreground text-right">
                {{ day }}
              </div>
              <div class="flex-1 flex gap-0.5">
                <div
                  v-for="hour in hours"
                  :key="hour"
                  :class="[
                    'flex-1 aspect-square rounded-sm cursor-pointer transition-all duration-200',
                    getColor(getCellData(dayIndex, hour).intensity),
                    hoveredCell?.day === dayIndex && hoveredCell?.hour === hour 
                      ? 'ring-2 ring-foreground ring-offset-1 scale-125 z-10' 
                      : 'hover:scale-110'
                  ]"
                  @mouseenter="hoveredCell = { day: dayIndex, hour }"
                  @mouseleave="hoveredCell = null"
                />
              </div>
            </div>
          </div>
          
          <!-- Legend -->
          <div class="flex items-center justify-between mt-6">
            <div class="flex items-center gap-2">
              <span class="text-xs text-muted-foreground">Less</span>
              <div class="flex gap-0.5">
                <div class="w-4 h-4 rounded-sm bg-muted" />
                <div class="w-4 h-4 rounded-sm bg-instagram/20" />
                <div class="w-4 h-4 rounded-sm bg-instagram/40" />
                <div class="w-4 h-4 rounded-sm bg-instagram/60" />
                <div class="w-4 h-4 rounded-sm bg-instagram" />
              </div>
              <span class="text-xs text-muted-foreground">More</span>
            </div>
            
            <!-- Tooltip -->
            <div 
              v-if="hoveredData"
              class="text-sm animate-fade-in"
            >
              <span class="font-semibold">{{ days[hoveredData.day] }} {{ hoveredData.hour }}:00</span>
              <span class="text-muted-foreground"> - </span>
              <span class="text-instagram font-semibold">{{ hoveredData.count.toLocaleString() }}</span>
              <span class="text-muted-foreground"> messages</span>
            </div>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
