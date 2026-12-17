<script setup lang="ts">
/**
 * PATTERN (layer 3) — choose light or dark by looking at it: each option is a miniature of the
 * app (sidebar with the mark, a heading, text and a button) painted with that theme's own tokens.
 * A native radio group, so arrows and Space work. Pure: v-model only.
 * Showcased through src/design-system/cases/patterns/ThemePicker.ts.
 */
export type ThemeChoice = 'light' | 'dark'

const theme = defineModel<ThemeChoice>({ required: true })
withDefaults(defineProps<{ name?: string }>(), { name: 'theme' })

const OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]
</script>

<template>
  <div class="theme-picker" role="radiogroup" aria-label="Theme">
    <label
      v-for="option in OPTIONS"
      :key="option.value"
      class="theme-picker__option"
      :class="{ 'theme-picker__option--on': theme === option.value }"
    >
      <input
        v-model="theme"
        class="theme-picker__input"
        type="radio"
        :name="name"
        :value="option.value"
      />
      <!-- The miniature resolves every token in the option's theme, whatever the page's is. -->
      <span class="theme-picker__mini" :data-theme="option.value" aria-hidden="true">
        <span class="theme-picker__side">
          <span class="theme-picker__mark">
            <i class="theme-picker__tile theme-picker__tile--primary" />
            <i class="theme-picker__tile theme-picker__tile--secondary" />
            <i class="theme-picker__tile theme-picker__tile--accent" />
            <i class="theme-picker__tile theme-picker__tile--slot" />
          </span>
          <i class="theme-picker__nav theme-picker__nav--on" />
          <i class="theme-picker__nav" />
          <i class="theme-picker__nav" />
        </span>
        <span class="theme-picker__page">
          <i class="theme-picker__line theme-picker__line--title" />
          <i class="theme-picker__line" />
          <i class="theme-picker__line theme-picker__line--short" />
          <i class="theme-picker__button" />
        </span>
      </span>
      <span class="theme-picker__label">
        <UIcon
          :name="theme === option.value ? 'i-lucide-circle-check' : 'i-lucide-circle'"
          class="theme-picker__check"
        />
        {{ option.label }}
      </span>
    </label>
  </div>
</template>

<style scoped>
.theme-picker {
  display: flex;
  gap: var(--space-4);
}
.theme-picker__option {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  gap: var(--space-2);
  max-width: 11rem;
  cursor: pointer;
}
/* Visually hidden, still focusable and announced. */
.theme-picker__input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}
.theme-picker__mini {
  display: flex;
  width: 100%;
  aspect-ratio: 11 / 7;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  outline: 2px solid transparent;
  outline-offset: 3px;
}
.theme-picker__option--on .theme-picker__mini {
  outline-color: var(--color-primary);
}
.theme-picker__input:focus-visible + .theme-picker__mini {
  outline-color: var(--color-focus-ring);
}
.theme-picker__side {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  width: 30%;
  padding: var(--space-2);
  border-right: 1px solid var(--color-border);
  background: var(--color-nav-bg);
}
.theme-picker__mark {
  display: grid;
  grid-template-columns: repeat(2, var(--space-3));
  gap: var(--space-1);
  margin-bottom: var(--space-1);
}
.theme-picker__tile {
  aspect-ratio: 1;
  border-radius: var(--radius-sm);
}
.theme-picker__tile--primary {
  background: var(--color-primary);
}
.theme-picker__tile--secondary {
  background: var(--color-secondary);
}
.theme-picker__tile--accent {
  background: var(--color-accent);
}
.theme-picker__tile--slot {
  border: 1px dashed var(--color-text-muted);
}
.theme-picker__nav {
  height: var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-border);
}
.theme-picker__nav--on {
  background: var(--color-nav-active-bg);
}
.theme-picker__page {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3);
}
.theme-picker__line {
  width: 85%;
  height: var(--space-1);
  border-radius: var(--radius-sm);
  background: var(--color-text-muted);
  opacity: 0.5;
}
.theme-picker__line--title {
  width: 60%;
  height: var(--space-2);
  margin-bottom: var(--space-1);
  background: var(--color-text);
  opacity: 1;
}
.theme-picker__line--short {
  width: 55%;
}
.theme-picker__button {
  width: 40%;
  height: var(--space-3);
  margin-top: auto;
  border-radius: var(--radius-sm);
  background: var(--color-primary);
}
.theme-picker__label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
}
.theme-picker__check {
  color: var(--color-text-muted);
}
.theme-picker__option--on .theme-picker__check {
  color: var(--color-primary);
}
</style>
