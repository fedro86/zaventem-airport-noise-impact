<script setup lang="ts">
import { useTheme } from '@/composables/useTheme'

// Apply the persisted / preferred theme as early as possible.
useTheme()
</script>

<template>
  <UApp>
    <RouterView />
  </UApp>
</template>

<style>
html,
body,
#app {
  height: 100%;
}
</style>
