/**
 * STORE — tiny Pinia store for user preferences.
 * Only `views/` may import stores (enforced by dependency-cruiser).
 */
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useSettingsStore = defineStore('settings', () => {
  const displayName = ref('Ada')
  const email = ref('ada@example.com')
  const emailNotifications = ref(true)
  const weeklyDigest = ref(false)

  function setDisplayName(name: string) {
    displayName.value = name.trim() || 'Anonymous'
  }

  function setEmail(address: string) {
    email.value = address.trim()
  }

  function toggleEmailNotifications() {
    emailNotifications.value = !emailNotifications.value
  }

  function toggleWeeklyDigest() {
    weeklyDigest.value = !weeklyDigest.value
  }

  return {
    displayName,
    email,
    emailNotifications,
    weeklyDigest,
    setDisplayName,
    setEmail,
    toggleEmailNotifications,
    toggleWeeklyDigest,
  }
})
