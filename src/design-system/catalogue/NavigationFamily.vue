<script setup lang="ts">
import { ref } from 'vue'
import CatalogueItem from './CatalogueItem.vue'
import { crumbs, publishSteps, topNav } from '../mocks/catalogue'

const page = ref(3)
const step = ref(1)
</script>

<template>
  <section class="ds-section">
    <h2>Navigation</h2>
    <p class="ds-muted">
      Reach for these to move between places. Links are plain <code>href</code>s here: in pure
      layers, emit and let the view route (see AppNav).
    </p>

    <CatalogueItem
      name="UNavigationMenu"
      note="The main sections of a product, across the top (or down a sidebar)."
    >
      <UNavigationMenu :items="topNav" orientation="horizontal" />
    </CatalogueItem>

    <CatalogueItem
      name="UBreadcrumb"
      note="Where this page sits; the last item is the current page."
    >
      <UBreadcrumb :items="crumbs" />
    </CatalogueItem>

    <CatalogueItem
      name="UPagination"
      note="Pages of a long list; v-model:page, total and items-per-page."
    >
      <div class="ds-stack">
        <UPagination v-model:page="page" :total="120" :items-per-page="10" />
        <UPagination
          v-model:page="page"
          :total="120"
          :items-per-page="10"
          variant="ghost"
          active-variant="soft"
        />
      </div>
    </CatalogueItem>

    <CatalogueItem
      name="UStepper"
      narrow
      note="A task in ordered steps; the content slot shows the current one."
    >
      <div class="ds-stack">
        <UStepper v-model="step" :items="publishSteps" />
        <div class="ds-row">
          <UButton
            color="neutral"
            variant="outline"
            label="Back"
            :disabled="step === 0"
            @click="step--"
          />
          <UButton label="Next" :disabled="step === publishSteps.length - 1" @click="step++" />
        </div>
      </div>
    </CatalogueItem>

    <CatalogueItem
      name="ULink"
      note="A text link; active and inactive classes follow the active prop."
    >
      <p class="catalogue-links">
        Read the <ULink href="#guide">writing guide</ULink>, or open
        <ULink href="#pricing" active>Pricing</ULink> (active).
      </p>
    </CatalogueItem>
  </section>
</template>

<style scoped>
.catalogue-links {
  margin: 0;
  font-size: var(--text-md);
}
</style>
