<script setup lang="ts">
import { 
  MessageCircle, Type, Smile, Image, Link, Trash2, Edit3, Calendar, Video
} from 'lucide-vue-next'
import { Card, CardContent, AnimatedNumber } from '@/components/ui'
import type { MessageStats } from '@/types'

interface Props {
  stats: MessageStats
}

const props = defineProps<Props>()

const statCards = [
  { 
    label: 'Total Messages', 
    value: props.stats.total_messages, 
    icon: MessageCircle,
    color: 'text-instagram',
    bg: 'bg-instagram/10'
  },
  { 
    label: 'Total Words', 
    value: props.stats.total_words, 
    icon: Type,
    color: 'text-blue-500',
    bg: 'bg-blue-500/10'
  },
  { 
    label: 'Total Emojis', 
    value: props.stats.total_emojis, 
    icon: Smile,
    color: 'text-yellow-500',
    bg: 'bg-yellow-500/10'
  },
  { 
    label: 'Media Shared', 
    value: props.stats.total_media, 
    icon: Image,
    color: 'text-purple-500',
    bg: 'bg-purple-500/10'
  },
  { 
    label: 'Links Shared', 
    value: props.stats.total_links, 
    icon: Link,
    color: 'text-cyan-500',
    bg: 'bg-cyan-500/10'
  },
  {
    label: 'Reels Shared',
    value: (props.stats.actions && (props.stats.actions.reel || props.stats.actions.reels)) || 0,
    icon: Video,
    color: 'text-pink-500',
    bg: 'bg-pink-500/10'
  },
  {
    label: 'Posts Shared',
    value: (props.stats.actions && (props.stats.actions.post || props.stats.actions.p)) || 0,
    icon: Image,
    color: 'text-purple-600',
    bg: 'bg-purple-600/10'
  },
  { 
    label: 'Days Chatting', 
    value: props.stats.total_days, 
    icon: Calendar,
    color: 'text-orange-500',
    bg: 'bg-orange-500/10'
  },
]
</script>

<template>
  <div>
    <h2 class="text-2xl font-bold mb-6">Overview</h2>
    
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4 animate-stagger">
      <Card 
        v-for="stat in statCards" 
        :key="stat.label"
        hoverable
        class="overflow-hidden"
      >
        <CardContent class="p-4">
          <div class="flex items-start justify-between mb-3">
            <div :class="['w-10 h-10 rounded-xl flex items-center justify-center', stat.bg]">
              <component :is="stat.icon" :class="['w-5 h-5', stat.color]" />
            </div>
          </div>
          <div class="text-2xl font-bold mb-1">
            <AnimatedNumber :value="stat.value" />
          </div>
          <div class="text-sm text-muted-foreground">{{ stat.label }}</div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
