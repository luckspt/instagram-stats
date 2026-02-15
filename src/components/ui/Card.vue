<script setup lang="ts">
import { cn } from '@/lib/utils'
import { HTMLAttributes } from 'vue';

interface Props {
  class?: HTMLAttributes['class']
  hoverable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  hoverable: false,
})
</script>

<template>
  <div
    :class="cn(
      'rounded-xl border bg-card text-card-foreground shadow-sm transition-all duration-300',
      hoverable && 'hover:shadow-lg hover:scale-[1.02] hover:border-primary/20',
      props.class
    )"
  >
    <slot />
  </div>
</template>
