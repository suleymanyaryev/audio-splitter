// Where the loudness settings remember being unfolded, between visits.
export const SETTINGS_UNFOLDED_STORAGE_KEY = 'audio-splitter:loudness-settings-unfolded'

/*
Whether the last visit left the settings unfolded. Folded the first time, for text this app did
not write, and when the browser blocks storage (reading `localStorage` itself can throw).
*/
export function wereSettingsUnfolded(): boolean {
  try {
    return localStorage.getItem(SETTINGS_UNFOLDED_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function saveSettingsUnfolded(isUnfolded: boolean) {
  try {
    localStorage.setItem(SETTINGS_UNFOLDED_STORAGE_KEY, String(isUnfolded))
  } catch {
    // Blocked or full: the choice lasts for this visit only.
  }
}
