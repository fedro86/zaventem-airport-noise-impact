<script setup lang="ts">
import { useHead } from '@unhead/vue'

useHead({
  title: 'EBBR Zaventem — Aircraft Noise Impact Dashboard',
  htmlAttrs: {
    class: 'dark'
  },
  meta: [
    { name: 'theme-color', content: '#09090b' }
  ]
})
</script>

<template>
  <Suspense>
    <UApp>
      <RouterView />
    </UApp>
  </Suspense>
</template>
