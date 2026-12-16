import ThemePicker from '@/patterns/ThemePicker.vue'
import { defineCases } from '../../cases'

export default defineCases(ThemePicker, {
  description:
    "Light or dark, chosen by looking: each option is a miniature of the app painted with that theme's tokens, whatever the board's theme. A native radio group (arrows, Space); v-model.",
  cases: [
    { name: 'light selected', props: { modelValue: 'light', name: 'ds-theme-light' } },
    { name: 'dark selected', props: { modelValue: 'dark', name: 'ds-theme-dark' } },
  ],
})
