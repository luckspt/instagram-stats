<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { formatNumber } from '@/lib/utils'

interface Props {
  value: number
  duration?: number
  format?: boolean
  suffix?: string
  prefix?: string
}

const props = withDefaults(defineProps<Props>(), {
  duration: 1500,
  format: true,
  suffix: '',
  prefix: '',
})

const displayValue = ref(0)
const hasAnimated = ref(false)

const animateValue = () => {
  if (hasAnimated.value) return
  hasAnimated.value = true
  
  const startTime = performance.now()
  const startValue = 0
  const endValue = props.value
  
  const animate = (currentTime: number) => {
    const elapsed = currentTime - startTime
    const progress = Math.min(elapsed / props.duration, 1)
    
    // Easing function (ease-out-expo)
    const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress)
    
    displayValue.value = Math.round(startValue + (endValue - startValue) * eased)
    
    if (progress < 1) {
      requestAnimationFrame(animate)
    }
  }
  
  requestAnimationFrame(animate)
}

onMounted(() => {
  // Use Intersection Observer for animation on scroll
  animateValue()
})

watch(() => props.value, () => {
  hasAnimated.value = false
  animateValue()
})

const formattedValue = () => {
  if (props.format) {
    return formatNumber(displayValue.value)
  }
  return displayValue.value.toLocaleString()
}
</script>

<template>
  <span class="tabular-nums">
    {{ prefix }}{{ formattedValue() }}{{ suffix }}
  </span>
</template>
