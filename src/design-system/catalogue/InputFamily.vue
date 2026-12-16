<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue'
import CatalogueItem from './CatalogueItem.vue'
import { authorOptions, statusOptions, visibilityOptions } from '../mocks/catalogue'

const title = ref('Release notes 2.4')
const password = ref('')
const summary = ref('What changed in this release, in two sentences.')
const status = ref('Draft')
const author = ref('ada')
const reviewers = ref<string[]>(['grace', 'alan'])
const copies = ref(3)
const agree = ref(true)
const notify = ref<boolean | 'indeterminate'>('indeterminate')
const visibility = ref('public')
const comments = ref(true)
const width = ref(60)
const range = ref([20, 80])
const color = ref('')
const files = ref<File[]>([])
// Without @internationalized/date installed, start empty; to set a value, install it and use
// `shallowRef(new CalendarDate(2026, 3, 8))`.
const publishOn = shallowRef()
const code = ref<number[]>([])

// The picker starts on the saved primary color, read from the tokens.
onMounted(() => {
  color.value = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-primary')
    .trim()
})
</script>

<template>
  <section class="ds-section">
    <h2>Input</h2>
    <p class="ds-muted">
      Reach for these to take a value from the user. Wrap each one in
      <code>&lt;UFormField label=… help=… error=…&gt;</code> for the label, help and error text.
    </p>

    <CatalogueItem
      name="UInput"
      note="One line of text; icons, loading, and the error look come from UFormField."
    >
      <div class="ds-grid catalogue-inputs">
        <UFormField label="Title"><UInput v-model="title" class="w-full" /></UFormField>
        <UFormField label="Search">
          <UInput icon="i-lucide-search" placeholder="Search pages…" loading class="w-full" />
        </UFormField>
        <UFormField label="Password" error="At least 8 characters">
          <UInput v-model="password" type="password" class="w-full" />
        </UFormField>
        <UFormField label="Slug">
          <UInput model-value="release-notes" disabled class="w-full" />
        </UFormField>
      </div>
    </CatalogueItem>

    <CatalogueItem name="UTextarea" note="Several lines; autoresize grows it up to maxrows.">
      <UTextarea v-model="summary" autoresize :maxrows="6" class="w-full" />
    </CatalogueItem>

    <CatalogueItem
      :name="['USelect', 'USelectMenu']"
      note="USelect for a short fixed list; USelectMenu when the list needs search, avatars or several picks."
    >
      <div class="ds-grid catalogue-inputs">
        <UFormField label="Status"
          ><USelect v-model="status" :items="statusOptions" class="w-full"
        /></UFormField>
        <UFormField label="Author">
          <USelectMenu v-model="author" :items="authorOptions" value-key="value" class="w-full" />
        </UFormField>
        <UFormField label="Reviewers">
          <USelectMenu
            v-model="reviewers"
            :items="authorOptions"
            value-key="value"
            multiple
            class="w-full"
          />
        </UFormField>
      </div>
    </CatalogueItem>

    <CatalogueItem name="UInputNumber" note="A number with steppers, bounded by min and max.">
      <UInputNumber v-model="copies" :min="1" :max="10" />
    </CatalogueItem>

    <CatalogueItem
      :name="['UCheckbox', 'URadioGroup', 'USwitch']"
      note="Checkbox: agree or pick many. Radio group: one of a few, all visible. Switch: a setting that applies at once."
    >
      <div class="catalogue-columns">
        <div class="ds-stack">
          <UCheckbox v-model="agree" label="Send me a copy" />
          <UCheckbox v-model="notify" label="Notify reviewers" description="Some reviewers only." />
          <UCheckbox label="Disabled" disabled />
        </div>
        <URadioGroup
          v-model="visibility"
          legend="Visibility"
          :items="visibilityOptions"
          variant="card"
        />
        <div class="ds-stack">
          <USwitch v-model="comments" label="Comments" description="Readers can reply." />
          <USwitch loading label="Saving…" :model-value="true" />
          <USwitch disabled label="Disabled" />
        </div>
      </div>
    </CatalogueItem>

    <CatalogueItem name="USlider" narrow note="A value, or a range with two thumbs, on a scale.">
      <div class="ds-stack">
        <USlider v-model="width" tooltip />
        <USlider v-model="range" color="secondary" />
      </div>
    </CatalogueItem>

    <CatalogueItem name="UColorPicker" note="A color; here it starts on your saved primary.">
      <div class="ds-row">
        <UColorPicker v-model="color" />
        <code class="ds-label">{{ color }}</code>
      </div>
    </CatalogueItem>

    <CatalogueItem
      name="UFileUpload"
      note="Files by click or drop; nothing leaves the browser until you send it."
    >
      <UFileUpload
        v-model="files"
        multiple
        layout="list"
        label="Drop images here"
        description="PNG or JPG, up to 2 MB"
        accept="image/*"
        class="w-full"
      />
    </CatalogueItem>

    <CatalogueItem name="UInputDate" note="A date typed by segments; add range for two dates.">
      <div class="ds-row">
        <UInputDate v-model="publishOn" />
        <UInputDate range />
      </div>
    </CatalogueItem>

    <CatalogueItem name="UPinInput" note="A short code, one box per character.">
      <UPinInput v-model="code" :length="6" type="number" otp />
    </CatalogueItem>
  </section>
</template>

<style scoped>
.catalogue-inputs {
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
}
.catalogue-columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-6);
  align-items: start;
}
</style>
