export const INSTAGRAM_PREFERENCE_KEY = 'clc_instagram_autoload'
export const INSTAGRAM_PREFERENCE_CHANGED = 'clc-instagram-preference'

export function readInstagramPreference() {
  try { return localStorage.getItem(INSTAGRAM_PREFERENCE_KEY) === 'allowed' } catch { return false }
}

export function setInstagramPreference(allowed) {
  try {
    if (allowed) localStorage.setItem(INSTAGRAM_PREFERENCE_KEY, 'allowed')
    else localStorage.removeItem(INSTAGRAM_PREFERENCE_KEY)
  } catch { return false }
  window.dispatchEvent(new Event(INSTAGRAM_PREFERENCE_CHANGED))
  return true
}
