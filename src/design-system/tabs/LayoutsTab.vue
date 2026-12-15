<script setup lang="ts">
import AppShellLayout from '@/layouts/AppShellLayout.vue'
import AuthLayout from '@/layouts/AuthLayout.vue'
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

    <!-- @scaffold:sections -->
  </div>
</template>

<style scoped>
.tall {
  min-height: 160px;
}
</style>
