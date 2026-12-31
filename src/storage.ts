import { newSave, upgrade, type Save } from './rules/economy'

// Older saves stay untouched under their own keys. The one from before the chest carries over.
const KEY = 'ff2-save-3', BEFORE_CHEST = 'ff2-save-2'

export function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null
    if (s?.version === 3) return s
    const old = JSON.parse(localStorage.getItem(BEFORE_CHEST) ?? 'null')
    if (old?.version === 2) return upgrade(old)
  } catch { /* unreadable save: start again */ }
  return newSave(Date.now())
}
export function store(s: Save) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private browsing: play on without saving */ }
}
