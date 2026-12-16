<script setup lang="ts">
/**
 * Sample: a settings form. UForm validates `state` with `validate` (or a Standard Schema such
 * as Zod/Valibot via `schema`) and gives each UFormField with a matching `name` its error.
 * It starts with two invalid values, validated on mount, so the error state is visible.
 */
import { onMounted, reactive, useTemplateRef } from 'vue'
import type { FormError, FormSubmitEvent } from '@nuxt/ui'
import { languageOptions, visibilityOptions } from '../mocks/catalogue'

interface SiteSettings {
  name: string
  url: string
  email: string
  language: string
  visibility: string
  comments: boolean
}

const state = reactive<SiteSettings>({
  name: 'Field notes',
  url: 'fieldnotes.dev',
  email: 'editor@',
  language: 'en',
  visibility: 'public',
  comments: true,
})

const form = useTemplateRef('form')
const toast = useToast()

function validate(s: Partial<SiteSettings>): FormError[] {
  const errors: FormError[] = []
  if (!s.name?.trim()) errors.push({ name: 'name', message: 'Give the site a name' })
  if (!s.url?.startsWith('https://')) errors.push({ name: 'url', message: 'Start with https://' })
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.email ?? ''))
    errors.push({ name: 'email', message: 'Enter a valid email' })
  return errors
}

function onSubmit(event: FormSubmitEvent<SiteSettings>) {
  toast.add({ title: 'Settings saved', description: event.data.name, color: 'success' })
}

onMounted(() => void form.value?.validate({ silent: true }))
</script>

<template>
  <UForm ref="form" :state="state" :validate="validate" class="sample-form" @submit="onSubmit">
    <header>
      <h3 class="sample-form__title">Site settings</h3>
      <p class="ds-muted">Shown on every page and in search results.</p>
    </header>

    <UFormField label="Site name" name="name" required>
      <UInput v-model="state.name" class="w-full" />
    </UFormField>
    <div class="sample-form__pair">
      <UFormField label="Address" name="url" help="The public address of the site.">
        <UInput v-model="state.url" icon="i-lucide-globe" class="w-full" />
      </UFormField>
      <UFormField label="Contact email" name="email" hint="Optional">
        <UInput v-model="state.email" type="email" class="w-full" />
      </UFormField>
    </div>
    <UFormField label="Language" name="language">
      <USelect v-model="state.language" :items="languageOptions" class="w-full" />
    </UFormField>
    <UFormField name="visibility">
      <URadioGroup
        v-model="state.visibility"
        legend="Who can read"
        :items="visibilityOptions"
        orientation="horizontal"
      />
    </UFormField>
    <USeparator />
    <UFormField name="comments">
      <USwitch
        v-model="state.comments"
        label="Comments"
        description="Readers can reply under each page."
      />
    </UFormField>
    <UFormField label="Site ID" help="Set when the site was created.">
      <UInput model-value="site_8f2a" disabled class="w-full" />
    </UFormField>

    <div class="ds-row sample-form__actions">
      <UButton type="submit" label="Save settings" />
      <UButton color="neutral" variant="ghost" label="Clear errors" @click="form?.clear()" />
    </div>
  </UForm>
</template>

<style scoped>
.sample-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  max-width: var(--size-content-narrow);
  padding: var(--space-6);
}
.sample-form__title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: var(--text-xl);
  font-weight: var(--weight-heading);
}
.sample-form__pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--space-4);
}
.sample-form__actions {
  justify-content: flex-end;
}
</style>
