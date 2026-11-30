import { ref, watch } from 'vue'
import { defineStore } from 'pinia'

import { saveSettingsUnfolded, wereSettingsUnfolded } from '../api/saved-settings-unfolded.ts'

/*
Whether the Loudness row's settings are unfolded: a per-viewer convenience kept between visits in
browser storage, not part of the file or an edit. It starts as the last visit left it.
*/
export const useSettingsDisclosureStore = defineStore('settings-disclosure', () => {
  const isUnfolded = ref(wereSettingsUnfolded())

  function toggle() {
    isUnfolded.value = !isUnfolded.value
  }

  watch(isUnfolded, saveSettingsUnfolded)

  return { isUnfolded, toggle }
})
