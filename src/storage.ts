import { newSave, upgrade, type Save } from './rules/economy'

// Older saves stay untouched under their own keys. The newest one carries over.
const KEY = 'ff2-save-5', OLDER = [['ff2-save-4', 4], ['ff2-save-3', 3], ['ff2-save-2', 2]] as const

export function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null
    if (s?.version === 5) return upgrade(s)
    for (const [key, version] of OLDER) {
      const old = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (old?.version === version) return upgrade(old)
    }
  } catch { /* unreadable save: start again */ }
  return newSave(Date.now())
}
export function store(s: Save) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private browsing: play on without saving */ }
}
