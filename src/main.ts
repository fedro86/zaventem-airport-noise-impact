import { createApp } from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import 'leaflet/dist/leaflet.css'

// Foundations (layer 1): imported once, globally. Order matters: fonts → tokens → typography → themes.
import '@/foundations/fonts.css'
import '@/foundations/tokens.css'
import '@/foundations/typography.css'
import '@/foundations/themes.css'
import '@/foundations/nuxt-ui.css'

import App from './App.vue'
import { createAppRouter } from './router'

createApp(App).use(createAppRouter()).use(ui).mount('#app')
