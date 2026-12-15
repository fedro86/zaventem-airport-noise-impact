<script setup lang="ts">
import { shellViews, viewPreviews } from '../mocks/views'
</script>

<template>
  <div>
    <section class="ds-section">
      <h2>Views</h2>
      <p class="ds-muted">
        Views are the only layer wired to stores and services. Here they run against the real
        services (Open-Meteo; OpenSky is replaced by the bundled sample). Each preview is an iframe
        of the real route, so layouts and media queries behave as in the app; drag the corner to
        resize.
      </p>
    </section>

    <section class="ds-section">
      <h3>Shell</h3>
      <div v-for="shell in shellViews" :key="shell.name" class="ds-card">
        <strong>{{ shell.name }}</strong>
        <p class="ds-muted">{{ shell.description }}</p>
      </div>
    </section>

    <section v-for="view in viewPreviews" :key="view.name" class="ds-section">
      <h3>
        {{ view.name }} —
        <RouterLink :to="view.path">open {{ view.path }}</RouterLink>
      </h3>
      <p class="ds-muted">{{ view.description }}</p>
      <iframe
        class="ds-frame preview"
        :src="`${view.query ?? ''}#${view.path}`"
        :title="`${view.name} preview`"
        loading="lazy"
      />
    </section>
  </div>
</template>

<style scoped>
.preview {
  display: block;
  width: 100%;
  height: 560px;
  background: var(--color-bg);
}
</style>
