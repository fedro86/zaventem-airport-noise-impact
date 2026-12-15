<script setup lang="ts">
/**
 * VIEW (layer 5) — child of ShellView: profile, appearance and notifications, one section each,
 * explanation on the left and controls on the right. The profile is a draft saved with its
 * button; the theme and the notifications apply at once.
 * Wires the settings store and the theme composable. Previewed in ViewsTab.vue.
 */
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import ThemePicker from '@/patterns/ThemePicker.vue'
import { useSettingsStore } from '@/stores/settings'
import { useTheme } from '@/composables/useTheme'

const settings = useSettingsStore()
const { displayName, email, emailNotifications, weeklyDigest } = storeToRefs(settings)
const { theme, setTheme } = useTheme()
const toast = useToast()

const draftName = ref(displayName.value)
const draftEmail = ref(email.value)

const nameError = computed(() => (draftName.value.trim() ? undefined : 'Enter a name'))
const emailError = computed(() =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draftEmail.value.trim())
    ? undefined
    : 'Enter an email address like name@example.com',
)
const dirty = computed(
  () => draftName.value.trim() !== displayName.value || draftEmail.value.trim() !== email.value,
)

function save() {
  if (nameError.value || emailError.value) return
  settings.setDisplayName(draftName.value)
  settings.setEmail(draftEmail.value)
  draftName.value = displayName.value
  draftEmail.value = email.value
  toast.add({ title: 'Profile saved', color: 'success', icon: 'i-lucide-check' })
}

function discard() {
  draftName.value = displayName.value
  draftEmail.value = email.value
}
</script>

<template>
  <div class="settings">
    <header class="settings__head">
      <h1 class="settings__title">Settings</h1>
      <p class="settings__lead">Your profile, and how almost-a-cms looks and talks to you.</p>
    </header>

    <form class="settings__section" aria-labelledby="settings-profile" @submit.prevent="save">
      <div class="settings__about">
        <h2 id="settings-profile" class="settings__name">Profile</h2>
        <p class="settings__text">Shown in the top bar and on what you publish.</p>
      </div>
      <div class="settings__controls">
        <div class="settings__identity">
          <UAvatar
            :alt="draftName.trim() || '?'"
            size="xl"
            :ui="{ root: 'bg-primary', fallback: 'text-on-primary' }"
          />
          <div>
            <strong>{{ draftName.trim() || 'Your name' }}</strong>
            <p class="settings__text">{{ draftEmail.trim() || 'name@example.com' }}</p>
          </div>
        </div>
        <UFormField label="Display name" :error="nameError">
          <UInput v-model="draftName" class="w-full" autocomplete="name" />
        </UFormField>
        <UFormField label="Email" :error="emailError">
          <UInput v-model="draftEmail" type="email" class="w-full" autocomplete="email" />
        </UFormField>
        <div class="settings__actions">
          <UButton type="submit" :disabled="!dirty || !!nameError || !!emailError">
            Save profile
          </UButton>
          <UButton v-if="dirty" color="neutral" variant="ghost" @click="discard">
            Discard changes
          </UButton>
        </div>
      </div>
    </form>

    <section class="settings__section" aria-labelledby="settings-appearance">
      <div class="settings__about">
        <h2 id="settings-appearance" class="settings__name">Appearance</h2>
        <p class="settings__text">Applies at once, and is remembered on this device.</p>
      </div>
      <div class="settings__controls">
        <ThemePicker :model-value="theme" @update:model-value="setTheme" />
      </div>
    </section>

    <section class="settings__section" aria-labelledby="settings-notifications">
      <div class="settings__about">
        <h2 id="settings-notifications" class="settings__name">Notifications</h2>
        <p class="settings__text">Sent to {{ email }}. Changes apply at once.</p>
      </div>
      <div class="settings__controls">
        <USwitch
          :model-value="emailNotifications"
          label="Page published"
          description="An email when a page you edited goes live."
          @update:model-value="settings.toggleEmailNotifications()"
        />
        <USwitch
          :model-value="weeklyDigest"
          label="Weekly digest"
          description="On Mondays: what changed, and the drafts still waiting."
          @update:model-value="settings.toggleWeeklyDigest()"
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
.settings {
  width: 100%;
  max-width: 64rem;
  margin: 0 auto;
  padding: var(--space-6) var(--space-4) var(--space-12);
}
.settings__head {
  padding-bottom: var(--space-8);
}
.settings__title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-display);
  line-height: 1.05;
}
.settings__lead {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-lg);
}
.settings__section {
  display: grid;
  grid-template-columns: minmax(12rem, 1fr) 2fr;
  gap: var(--space-8);
  padding: var(--space-8) 0;
  border-top: 1px solid var(--color-border);
}
.settings__name {
  margin: 0 0 var(--space-1);
  font-size: var(--text-lg);
}
.settings__text {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.settings__controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  max-width: 28rem;
}
.settings__identity {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}
.settings__actions {
  display: flex;
  gap: var(--space-2);
}
@media (max-width: 760px) {
  .settings__section {
    grid-template-columns: 1fr;
    gap: var(--space-4);
  }
}
@media (max-width: 640px) {
  .settings__title {
    font-size: var(--text-2xl);
  }
}
</style>
