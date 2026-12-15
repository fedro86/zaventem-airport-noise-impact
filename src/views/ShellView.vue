<script setup lang="ts">
/**
 * VIEW (layer 5) — parent route of app screens.
 * For this map-first one-surface product, HomeView renders CanvasLayout directly (AGENTS.md >
 * Pick the frame first), so ShellView stays a full-height router outlet without an extra sidebar.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
// @scaffold:nav (keep this marker for `npm run new -- view`)
</script>

<template>
  <div class="shell-root">
    <RouterView />
  </div>
</template>

<style scoped>
.shell-root {
  height: 100%;
}
</style>
