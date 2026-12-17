<script setup lang="ts">
import AppShellLayout from '@/layouts/AppShellLayout.vue'
import AuthLayout from '@/layouts/AuthLayout.vue'
import CanvasLayout from '@/layouts/CanvasLayout.vue'
// @scaffold:imports
</script>

<template>
  <div>
    <section class="ds-section">
      <h2>AppShellLayout</h2>
      <p class="ds-muted">
        Nuxt UI dashboard (UDashboardGroup, UDashboardSidebar, UDashboardPanel, UDashboardNavbar).
        Slots: brand, sidebar, title, actions, default, footer. Drag the frame corner to resize; on
        small screens the sidebar becomes a slide-over, opened from the navbar.
      </p>
      <div class="ds-frame">
        <AppShellLayout>
          <template #brand><div class="ds-placeholder">#brand</div></template>
          <template #sidebar><div class="ds-placeholder tall">#sidebar</div></template>
          <template #title><span class="ds-placeholder">#title</span></template>
          <template #actions><span class="ds-placeholder">#actions</span></template>
          <div class="ds-placeholder tall">#default (main)</div>
          <template #footer><div class="ds-placeholder">#footer</div></template>
        </AppShellLayout>
      </div>
    </section>

    <section class="ds-section">
      <h2>AuthLayout</h2>
      <p class="ds-muted">Slots: brand, default, footer. Centered card, max 420px wide.</p>
      <div class="ds-frame">
        <AuthLayout>
          <template #brand><div class="ds-placeholder">#brand</div></template>
          <div class="ds-placeholder tall">#default (card body)</div>
          <template #footer><div class="ds-placeholder">#footer</div></template>
        </AuthLayout>
      </div>
    </section>

    <section class="ds-section">
      <h2>CanvasLayout</h2>
      <p class="ds-muted">
        For a product that is one working surface (map, editor, viewer): the canvas fills the page
        edge to edge, the panel goes with it, and on small screens the panel follows the canvas.
        Slots: header (optional), default (the canvas, no padding), overlay (floats over the canvas;
        only its children take clicks), panel. Prop <code>panel</code>: <code>side</code> (a column
        beside the canvas) or <code>float</code> (cards over the canvas). Drag the frame corner
        below 768px to see the stacked version. Use AppShellLayout instead when the product has
        several screens and a navigation.
      </p>
      <div class="ds-frame">
        <CanvasLayout>
          <template #header><span class="ds-placeholder">#header</span></template>
          <div class="ds-placeholder canvas">#default (canvas)</div>
          <template #overlay><span class="ds-placeholder overlay">#overlay</span></template>
          <template #panel><div class="ds-placeholder tall">#panel</div></template>
        </CanvasLayout>
      </div>
      <h3>panel="float": cards over the canvas</h3>
      <div class="ds-frame">
        <CanvasLayout panel="float">
          <template #header><span class="ds-placeholder">#header</span></template>
          <div class="ds-placeholder canvas">#default (canvas)</div>
          <template #overlay><span class="ds-placeholder overlay">#overlay</span></template>
          <template #panel>
            <UCard><span class="ds-muted">#panel: one card per child</span></UCard>
            <UCard>
              <UCollapsible default-open>
                <UButton
                  label="A card that folds to its title"
                  color="neutral"
                  variant="link"
                  trailing-icon="i-lucide-chevron-down"
                  block
                  class="fold-title"
                />
                <template #content><div class="tall ds-muted">its body</div></template>
              </UCollapsible>
            </UCard>
          </template>
        </CanvasLayout>
      </div>
      <h3>Without header and panel</h3>
      <div class="ds-frame">
        <CanvasLayout>
          <div class="ds-placeholder canvas">#default (canvas only)</div>
        </CanvasLayout>
      </div>
    </section>
    <!-- @scaffold:sections -->
  </div>
</template>

<style scoped>
.tall {
  min-height: 160px;
}
.canvas {
  height: 100%;
  min-height: 220px;
}
.fold-title {
  justify-content: space-between;
  padding: 0;
  font-weight: var(--weight-medium);
}
.overlay {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
}
</style>
