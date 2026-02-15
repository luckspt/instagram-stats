import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import './assets/index.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('./views/HomeView.vue'),
    },
    {
      path: '/analysis',
      name: 'analysis',
      component: () => import('./views/AnalysisView.vue'),
    },
  ],
})

const app = createApp(App)
app.use(router)
app.mount('#app')
