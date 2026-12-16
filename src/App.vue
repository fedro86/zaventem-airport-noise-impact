<script setup lang="ts">
import { useHead } from '@unhead/vue'

useHead({
  title: 'Zaventem aircraft noise',
  meta: [{ name: 'theme-color', content: '#09090b' }]
})
</script>

<template>
  <UApp>
    <RouterView />
  </UApp>
</template>
