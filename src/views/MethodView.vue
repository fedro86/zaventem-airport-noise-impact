<script setup lang="ts">
/**
 * VIEW (layer 5) — how the dashboard works and what it is not: the relative noise field, the
 * placeholder levels, the data sources and the wind-only runway hint.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import NoiseLevelTable from '@/patterns/NoiseLevelTable.vue'
import { categoryEntries, typeEntries } from '@/views/levelEntries'
import { CALM_KT, MAX_EXTRA_HEADWIND_KT, MAX_TAILWIND_25_KT, RUNWAYS } from '@/domain/runway'
import { HALF_WEIGHT_ALTITUDE_M, REFERENCE_DB, TRACK_STEP_S, TRACK_STEPS } from '@/domain/noise'
</script>

<template>
  <article class="method">
    <header class="method__intro">
      <h1 class="method__title">What the map shows, and what it does not</h1>
      <p>
        A picture of where aircraft around Brussels Airport are likely loudest right now, built from
        public positions and simple, open assumptions. It is a <strong>relative field</strong>,
        useful to compare places and moments. It is <strong>not a regulatory noise contour</strong>
        and not a measurement: for those, see the airport's and Brussels Environment's noise
        monitoring networks.
      </p>
    </header>

    <section class="method__section">
      <h2>The noise field</h2>
      <NoiseLegend compact />
      <p>
        Each aircraft adds a Gaussian kernel at its position and at {{ TRACK_STEPS }} points on the
        {{ TRACK_STEPS * TRACK_STEP_S }} seconds of track behind it, each earlier point weighing a
        little less. Live positions have no track, so it is projected back from the aircraft's
        speed, heading and climb rate; the sample carries a recorded one. Both go through the same
        code.
      </p>
      <p>
        The kernel weight doubles for every 6 dB above {{ REFERENCE_DB }} dB(A) and falls with
        altitude as 1 / (1 + (h / {{ HALF_WEIGHT_ALTITUDE_M }} m)²); higher aircraft spread wider.
        Taxiing aircraft count less. The summed field runs from pale amber where it fades to dark
        red where it is strongest, usually near the runways.
      </p>
    </section>

    <section class="method__section">
      <h2>Placeholder levels</h2>
      <p>
        The type code wins when the source knows it (the sample does; OpenSky's state vectors do
        not), then the ADS-B emitter category, then 82 dB(A) for an unknown aircraft. Ground
        vehicles and obstacles are left out.
      </p>
      <NoiseLevelTable :categories="categoryEntries" :types="typeEntries" />
    </section>

    <section class="method__section">
      <h2>Aircraft data</h2>
      <p>
        Positions come from the OpenSky Network <code>states/all</code> endpoint for a window from
        Brussels to Leuven and Mechelen, once when the page opens and every 30 seconds if you turn
        polling on. If OpenSky cannot be reached (offline, rate-limited, or blocked by the browser),
        the page says so and shows a bundled sample of aircraft instead. Add
        <code>?sample=1</code> to the address to force the sample.
      </p>
    </section>

    <section class="method__section">
      <h2>Wind and the runway hint</h2>
      <p>
        Wind and the three-day forecast come from Open-Meteo, in knots. The hint uses the wind
        alone: runway 25 (departures toward Brussels) is kept when the wind is under
        {{ CALM_KT }} kt, or when it has at most {{ MAX_TAILWIND_25_KT }} kt of tailwind and no
        other runway has more than {{ MAX_EXTRA_HEADWIND_KT }} kt of extra headwind. Otherwise the
        runway with the most headwind. The real choice also depends on the preferential runway
        system, traffic, works and the tower.
      </p>
      <ul class="method__runways">
        <li v-for="runway in RUNWAYS" :key="runway.id">
          <UBadge color="neutral" variant="outline">{{ runway.id }}</UBadge>
          heading {{ runway.headingDeg }}°, departure noise toward {{ runway.noiseToward }}
        </li>
      </ul>
    </section>
  </article>
</template>

<style scoped>
.method {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  max-width: 46rem;
  line-height: var(--leading-normal);
}
.method__title {
  margin: 0 0 var(--space-3);
  font-family: var(--font-heading);
  font-size: var(--text-xl);
  font-weight: var(--weight-heading);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-tight);
}
.method__intro p {
  margin: 0;
}
.method__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.method__section h2 {
  margin: 0;
  font-family: var(--font-heading);
  font-size: var(--text-lg);
  font-weight: var(--weight-heading);
}
.method__section p {
  margin: 0;
}
.method__runways {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
