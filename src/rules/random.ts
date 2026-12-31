/** Seeded random number from 0 to 1, and the seed for the next one. */
export function random(seed: number): [number, number] {
  const next = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(next ^ (next >>> 15), 1 | next)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return [((t ^ (t >>> 14)) >>> 0) / 2 ** 32, next]
}
