<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Upload, MessageCircle, BarChart3, Clock, Sparkles } from 'lucide-vue-next'
import { Button, Card, CardContent } from '@/components/ui'
import { useAnalysis } from '@/composables/useAnalysis'

const router = useRouter()
const { uploadAndAnalyze, uploadAndAnalyzeZip, isLoading, error } = useAnalysis()

const isDragging = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

const handleDragOver = (e: DragEvent) => {
  e.preventDefault()
  isDragging.value = true
}

const handleDragLeave = () => {
  isDragging.value = false
}

const handleDrop = async (e: DragEvent) => {
  e.preventDefault()
  isDragging.value = false
  
  const files = e.dataTransfer?.files
  if (files && files.length > 0) {
    await processFile(files[0])
  }
}

const handleFileSelect = async (e: Event) => {
  const target = e.target as HTMLInputElement
  const files = target.files
  if (files && files.length > 0) {
    await processFile(files[0])
  }
}

const processFile = async (file: File) => {
  if (file.name.toLowerCase().endsWith('.zip')) {
    // Instagram export ZIP — stream and parse in a worker to avoid memory crashes
    const success = await uploadAndAnalyzeZip(file)
    if (success) router.push('/analysis')
    return
  }


  const success = await uploadAndAnalyze(file)
  if (success) {
    router.push('/analysis')
  }
}

const openFileDialog = () => {
  fileInput.value?.click()
}

const features = [
  {
    icon: MessageCircle,
    title: 'Message Statistics',
    description: 'Total messages, words, emojis, media and more per person',
  },
  {
    icon: Clock,
    title: 'Response Analysis',
    description: 'Who responds faster? Average and median response times',
  },
  {
    icon: BarChart3,
    title: 'Activity Patterns',
    description: 'When are you most active? Hourly and daily breakdowns',
  },
  {
    icon: Sparkles,
    title: 'Insights & Predictions',
    description: 'Streaks, top words, emojis, and future projections',
  },
]
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <!-- Header -->
    <header class="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
      <div class="container mx-auto px-4 h-16 flex items-center justify-between">
          <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-instagram/10 flex items-center justify-center">
            <MessageCircle class="w-5 h-5 text-instagram" />
          </div>
          <span class="font-bold text-xl">Instagram Activity Analyzer</span>
        </div>
      </div>
    </header>

    <!-- Hero Section -->
    <main class="flex-1">
      <div class="container mx-auto px-4 py-16 md:py-24">
        <div class="text-center max-w-3xl mx-auto mb-16 animate-fade-up">
          <h1 class="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-foreground via-foreground to-instagram bg-clip-text text-transparent">
            Analyze Your Instagram Activity
          </h1>
          <p class="text-lg md:text-xl text-muted-foreground mb-8">
            Upload your chat export and get beautiful visualizations of your messaging patterns, 
            response times, and conversation insights.
          </p>
        </div>

        <!-- Upload Area -->
        <div class="max-w-2xl mx-auto mb-20">
          <Card 
            :class="[
              'transition-all duration-300 cursor-pointer',
              isDragging ? 'scale-[1.02] border-instagram border-2 shadow-lg shadow-instagram/20' : 'hover:border-instagram/50'
            ]"
            @dragover="handleDragOver"
            @dragleave="handleDragLeave"
            @drop="handleDrop"
            @click="openFileDialog"
          >
            <CardContent class="p-12">
              <div class="flex flex-col items-center text-center">
                <div 
                  :class="[
                    'w-20 h-20 rounded-2xl flex items-center justify-center mb-6 transition-all duration-300',
                    isDragging ? 'bg-instagram/20 scale-110' : 'bg-muted',
                    isLoading && 'animate-pulse'
                  ]"
                >
                  <Upload 
                    :class="[
                      'w-10 h-10 transition-colors',
                      isDragging ? 'text-instagram' : 'text-muted-foreground'
                    ]" 
                  />
                </div>
                
                <h3 class="text-xl font-semibold mb-2">
                  {{ isLoading ? 'Analyzing...' : 'Drop your chat export here' }}
                </h3>
                <p class="text-muted-foreground mb-6">
                  {{ isLoading ? 'This may take a moment' : 'or click to browse for a .txt file' }}
                </p>
                
                <Button 
                  :disabled="isLoading"
                  class="bg-instagram hover:bg-instagram-dark"
                >
                  <Upload class="w-4 h-4 mr-2" />
                  {{ isLoading ? 'Processing...' : 'Select File' }}
                </Button>
                
                <input
                  ref="fileInput"
                  type="file"
                  accept=".zip"
                  class="hidden"
                  @change="handleFileSelect"
                />
                
                <p v-if="error" class="mt-4 text-destructive text-sm">
                  {{ error }}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <!-- Features -->
        <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-6 animate-stagger">
          <Card 
            v-for="feature in features" 
            :key="feature.title"
            hoverable
            class="group"
          >
            <CardContent class="p-6">
                <div class="w-12 h-12 rounded-xl bg-instagram/10 flex items-center justify-center mb-4 group-hover:bg-instagram/20 transition-colors">
                <component :is="feature.icon" class="w-6 h-6 text-instagram" />
              </div>
              <h3 class="font-semibold mb-2">{{ feature.title }}</h3>
              <p class="text-sm text-muted-foreground">{{ feature.description }}</p>
            </CardContent>
          </Card>
        </div>

        <!-- How to Export -->
        <div class="mt-20 max-w-2xl mx-auto">
          <Card>
            <CardContent class="p-8">
              <h3 class="text-lg font-semibold mb-4 text-center">How to Export Your Chat</h3>
              <ol class="space-y-3 text-muted-foreground">
                <li class="flex gap-3">
                  <span class="flex-shrink-0 w-6 h-6 rounded-full bg-instagram/10 text-instagram text-sm font-medium flex items-center justify-center">1</span>
                  <span>Download your Instagram data (messages) and upload the ZIP here</span>
                </li>
                <li class="flex gap-3">
                  <span class="flex-shrink-0 w-6 h-6 rounded-full bg-instagram/10 text-instagram text-sm font-medium flex items-center justify-center">2</span>
                  <span>Tap the three dots menu (Android) or chat name (iOS)</span>
                </li>
                <li class="flex gap-3">
                  <span class="flex-shrink-0 w-6 h-6 rounded-full bg-instagram/10 text-instagram text-sm font-medium flex items-center justify-center">3</span>
                  <span>Select "More" → "Export chat" → "Without media"</span>
                </li>
                <li class="flex gap-3">
                  <span class="flex-shrink-0 w-6 h-6 rounded-full bg-instagram/10 text-instagram text-sm font-medium flex items-center justify-center">4</span>
                  <span>Save or share the .txt file and upload it here</span>
                </li>
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>

    <!-- Footer -->
    <footer class="border-t py-6">
      <div class="container mx-auto px-4 text-center text-sm text-muted-foreground">
        <p>Your data stays private - all analysis happens locally in your browser's connection to the server.</p>
      </div>
    </footer>
  </div>
</template>
