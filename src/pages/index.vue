<script setup lang="ts">
import Dashboard from '../components/Dashboard.vue'
import { wantsSample } from '../composables/useAircraft'

const forceSample = wantsSample()
</script>

<template>
  <Dashboard :force-sample="forceSample" />
</template>
