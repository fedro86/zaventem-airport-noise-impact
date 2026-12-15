<script setup lang="ts">
import AppShellLayout from '@/layouts/AppShellLayout.vue'
import AuthLayout from '@/layouts/AuthLayout.vue'
import MapDashboardLayout from '@/layouts/MapDashboardLayout.vue'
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
      <h2>MapDashboardLayout</h2>
      <p class="ds-muted">
        Map first. Slots: map (fills the main area), status (top centre over the map), overlay
        (bottom-left card over the map) and default (the panel column, 380 px, scrolling). Under
        1024 px the map takes 60 % of the viewport height and the panels stack below: drag the frame
        corner to see it.
      </p>
      <div class="ds-frame map-frame">
        <MapDashboardLayout>
          <template #map><div class="ds-placeholder map-fill">#map</div></template>
          <template #status><span class="ds-placeholder">#status</span></template>
          <template #overlay><div class="ds-placeholder">#overlay</div></template>
          <div class="ds-placeholder tall">#default (panel)</div>
          <div class="ds-placeholder tall">#default (panel)</div>
        </MapDashboardLayout>
      </div>
    </section>

    <!-- @scaffold:sections -->
  </div>
</template>

<style scoped>
.map-frame {
  height: 520px;
}
.map-fill {
  height: 100%;
}
.tall {
  min-height: 160px;
}
</style>
