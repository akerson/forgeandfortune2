import { afterEach, expect, it, vi } from 'vitest'
import { newSave } from './rules/economy'
import { load, store } from './storage'

const data = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) })
afterEach(() => data.clear())

it('opens the save it stored', () => { const s = { ...newSave(1, 7), gold: 77 }; store(s); expect(load()).toEqual(s) })
it('opens a save from just before the workshop, which has the same version', () => {
  const { shop, build, favor, ...old } = { ...newSave(1, 7), gold: 77 }
  data.set('ff2-save-5', JSON.stringify(old))
  expect(load()).toEqual({ ...old, shop, build, favor })
})
