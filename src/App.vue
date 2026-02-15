<template>
  <div class="min-h-screen bg-gradient-to-br from-background via-background to-muted/30">
    <!-- Background decoration -->
    <div class="fixed inset-0 overflow-hidden pointer-events-none">
      <div class="absolute -top-40 -right-40 w-80 h-80 bg-instagram/10 rounded-full blur-3xl animate-pulse-soft" />
      <div class="absolute -bottom-40 -left-40 w-80 h-80 bg-instagram/5 rounded-full blur-3xl animate-pulse-soft" style="animation-delay: 1s" />
    </div>
    
    <!-- Main content -->
    <div class="relative">
      <router-view v-slot="{ Component }">
        <transition 
          name="page" 
          mode="out-in"
          appear
        >
          <component :is="Component" />
        </transition>
      </router-view>
    </div>
  </div>
</template>

<style>
.page-enter-active,
.page-leave-active {
  transition: all 0.3s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}
</style>
