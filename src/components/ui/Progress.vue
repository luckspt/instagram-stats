<script setup lang="ts">
import { cn } from '@/lib/utils'

interface Props {
  class?: string
  value: number
  max?: number
  showLabel?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  max: 100,
  showLabel: false,
})

const percentage = Math.min(100, Math.max(0, (props.value / props.max) * 100))
</script>

<template>
  <div class="relative">
    <div
      :class="cn(
        'relative h-3 w-full overflow-hidden rounded-full bg-secondary',
        props.class
      )"
    >
      <div
        class="h-full bg-gradient-to-r from-instagram to-instagram-dark rounded-full transition-all duration-1000 ease-out"
        :style="{ width: `${percentage}%` }"
      />
    </div>
    <span
      v-if="showLabel"
      class="absolute right-0 -top-6 text-sm font-medium text-muted-foreground"
    >
      {{ value.toFixed(1) }}%
    </span>
  </div>
</template>
