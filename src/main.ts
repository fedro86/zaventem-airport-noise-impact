import './assets/css/main.css'

import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import { routes, handleHotUpdate } from 'vue-router/auto-routes'
import { createHead } from '@unhead/vue/client'
import ui from '@nuxt/ui/vue-plugin'

import App from './App.vue'

const app = createApp(App)

const head = createHead()
// Hash history: the preview host serves static files without rewrites, so deep
// links must not hit the server. Unknown routes fall back to the dashboard.
const router = createRouter({
  routes: [...routes, { path: '/:pathMatch(.*)*', redirect: '/' }],
  history: createWebHashHistory()
})

app.use(head)
app.use(router)
app.use(ui)

app.mount('#app')

if (import.meta.hot) {
  handleHotUpdate(router)
}
