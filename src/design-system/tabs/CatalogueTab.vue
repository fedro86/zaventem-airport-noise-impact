<script setup lang="ts">
/**
 * CATALOGUE — Nuxt UI beyond what the app uses, in the project's look (the saved tokens of
 * src/foundations/, mapped onto Nuxt UI in nuxt-ui.css). Each entry says whether the project
 * already uses the component; the samples at the end show them assembled. The code in
 * ../catalogue/ is meant to be copied: short, typed, idiomatic Nuxt UI v4.
 */
import { projectUsage } from '../catalogue/projectUsage'
import InputFamily from '../catalogue/InputFamily.vue'
import ActionsFamily from '../catalogue/ActionsFamily.vue'
import DataFamily from '../catalogue/DataFamily.vue'
import FeedbackFamily from '../catalogue/FeedbackFamily.vue'
import OverlaysFamily from '../catalogue/OverlaysFamily.vue'
import NavigationFamily from '../catalogue/NavigationFamily.vue'
import SampleSettingsForm from '../catalogue/SampleSettingsForm.vue'
import SampleDataTable from '../catalogue/SampleDataTable.vue'
import SampleCanvas from '../catalogue/SampleCanvas.vue'
import SampleReading from '../catalogue/SampleReading.vue'

const usedCount = Object.keys(projectUsage).length
</script>

<template>
  <div>
    <p class="catalogue-intro">
      The range of Nuxt UI, in this project's look: colors, fonts, radius and density come from the
      saved tokens in <code>src/foundations/</code>. The Components tab shows the handful the app
      uses ({{ usedCount }} so far, marked <em>In use</em> below); pick more from here. Changes
      previewed in Setup stay in its own column: save in Setup to see your choices here. Agents:
      copy from <code>src/design-system/catalogue/</code> rather than writing from memory: every
      example is type-checked against the installed version.
    </p>

    <InputFamily />
    <ActionsFamily />
    <DataFamily />
    <FeedbackFamily />
    <OverlaysFamily />
    <NavigationFamily />

    <section class="ds-section">
      <h2>Composed samples</h2>
      <p class="ds-muted">
        Nuxt UI and tokens only, with the project's own PanelState pattern and CanvasLayout: what
        the system looks like assembled.
      </p>

      <h3>Settings form with validation</h3>
      <div class="catalogue-sample"><SampleSettingsForm /></div>

      <h3>Data table in its four states</h3>
      <div class="catalogue-sample"><SampleDataTable /></div>

      <h3>Working surface with a side panel</h3>
      <div class="ds-frame catalogue-sample--canvas"><SampleCanvas /></div>

      <h3>Reading page</h3>
      <div class="catalogue-sample"><SampleReading /></div>
    </section>
  </div>
</template>

<style scoped>
.catalogue-intro {
  max-width: 72ch;
  margin: 0 0 var(--space-8);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}
.catalogue-sample {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.catalogue-sample--canvas {
  height: 480px;
}
</style>
