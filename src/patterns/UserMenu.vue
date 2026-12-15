<script setup lang="ts">
/**
 * PATTERN (layer 3) — the signed-in user and their menu: an avatar button (as in most top bars)
 * that opens a
 * UDropdownMenu with the user's name and email on top, then the given actions in groups.
 * Pure: the user and the actions come in as props, the chosen action goes out as `select`.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import { computed } from 'vue'
import type { DropdownMenuItem } from '@nuxt/ui'

export interface MenuUser {
  name: string
  email: string
  /** Picture URL; without one the avatar shows the initials. */
  avatar?: string
}

export interface UserMenuAction {
  id: string
  label: string
  icon?: string
  /** Destructive actions (sign out, delete) are shown in the error color. */
  danger?: boolean
}

const props = withDefaults(
  defineProps<{
    user: MenuUser
    /** Groups of actions, separated in the menu. */
    actions: UserMenuAction[][]
    /**
     * Show the name and a switcher chevron next to the avatar: for an account block in a
     * sidebar. Top bars show the avatar alone (the name is at the top of the menu).
     */
    showName?: boolean
  }>(),
  { showName: false },
)

const emit = defineEmits<{ select: [id: string] }>()

const items = computed<DropdownMenuItem[][]>(() => [
  [{ type: 'label', label: props.user.name, slot: 'account' }],
  ...props.actions.map((group) =>
    group.map((action) => ({
      label: action.label,
      icon: action.icon,
      color: action.danger ? ('error' as const) : undefined,
      onSelect: () => emit('select', action.id),
    })),
  ),
])
</script>

<template>
  <UDropdownMenu :items="items" :content="{ align: 'end' }" :ui="{ content: 'w-60' }">
    <UButton
      color="neutral"
      variant="ghost"
      class="user-menu__trigger"
      :aria-label="`Account: ${user.name}`"
    >
      <!-- A solid brand circle; the initials use the label color picked for contrast. -->
      <UAvatar
        :src="user.avatar"
        :alt="user.name"
        size="sm"
        :ui="{ root: 'bg-primary', fallback: 'text-on-primary' }"
      />
      <span v-if="showName" class="user-menu__name">{{ user.name }}</span>
      <UIcon v-if="showName" name="i-lucide-chevrons-up-down" class="user-menu__chevron" />
    </UButton>

    <template #account-label>
      <span class="user-menu__account">
        <strong>{{ user.name }}</strong>
        <span class="user-menu__email">{{ user.email }}</span>
      </span>
    </template>
  </UDropdownMenu>
</template>

<style scoped>
.user-menu__name {
  font-weight: var(--weight-medium);
}
.user-menu__chevron {
  color: var(--color-text-muted);
}
.user-menu__account {
  display: flex;
  flex-direction: column;
  color: var(--color-text);
  font-weight: var(--weight-regular);
}
.user-menu__email {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
@media (max-width: 640px) {
  .user-menu__name,
  .user-menu__chevron {
    display: none;
  }
}
</style>
