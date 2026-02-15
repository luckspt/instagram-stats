<script setup lang="ts">
import { cn } from '@/lib/utils'

interface Props {
  class?: string
  text: string
  size?: 'sm' | 'md' | 'lg'
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
})

const sizeClasses = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-0.5 text-sm',
  lg: 'px-3 py-1 text-base',
}
</script>

<template>
  <span
    :class="cn(
      'inline-flex items-center rounded-full font-medium ring-1 ring-inset transition-all',
      sizeClasses[size],
      props.class
    )"
  >
    {{ text }}
  </span>
</template>
