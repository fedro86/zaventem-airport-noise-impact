<script setup lang="ts">
import { useHead } from '@unhead/vue'

useHead({
  title: 'Zaventem aircraft noise',
  meta: [{ name: 'theme-color', content: '#09090b' }]
})
</script>

<template>
  <Suspense>
    <UApp>
      <RouterView />
    </UApp>
  </Suspense>
</template>
