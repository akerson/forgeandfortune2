// A sensible but unoptimised player on auto, using the real fight engine. It compares visiting habits, not exact days.
import { expect, it } from 'vitest'
import { HERO_IDS, STAGES, beatenBy } from './content'
import * as E from './economy'
import { act, advance, autoChoice, createFight } from './fight'
import { LINES, canUse, lineOf, piecePower, slotOf, type Blueprint } from './items'

const T = new Date(2026, 0, 1, 0).getTime(), H = 3_600_000
const wins = (s: E.Save, i: number, seed: number) => {
  const f = createFight(STAGES[i], E.teamSetup(s), seed)
  while (!f.result) { if (f.waiting) act(f, autoChoice(f)); else advance(f) }
  return f.result === 'win'
}
const entry = (i: number, at: number): E.FightLog => ({ stage: STAGES[i].id, at, win: true, enemyLeft: 0, turns: 1, seconds: 1, power: 1, usedAuto: true, retry: false, skills: {} })

const inHand = (s: E.Save, id: string) => E.totalOf(s, id) + s.slots.flat().filter((j) => j.id === id).length
/** What someone looking at their heroes would make first: pieces that improve one, then plain pieces to build on. */
const wanted = (s: E.Save) => beatenBy(STAGES[Math.min(s.cleared, STAGES.length - 1)].enemies.at(-1)!.element)
function wish(s: E.Save, b: Blueprint) {
  const slot = slotOf(b.id), p = { id: b.id, q: 0 as const }
  const worth = (x: typeof p | null | { id: string; q: 0 | 1 | 2 | 3 }) => (slot === 'trinket' ? Number(!!x) * 0.1 : slot === 'weapon' ? piecePower(x) + Number(E.elementOf(x) === wanted(s)) * 0.1 : E.armorWorth(x))
  const gains = HERO_IDS.filter((h) => canUse(h, b.id)).map((h) => worth(p) - worth(s.heroes[h][slot])).filter((n) => n > 1e-9)
  return gains.length > inHand(s, b.id) ? 1 + Math.max(...gains) : !b.uses && slot !== 'trinket' && inHand(s, b.id) < 3 ? 0.5 : 0
}

function visit(s: E.Save, t: number): E.Save {
  s = E.openChest(E.collect(s, t).save, t).save
  const dress = () => { for (const h of HERO_IDS) for (const p of E.spares(s)) {
    if (slotOf(p.id) !== 'weapon') continue
    const now = s.heroes[h].weapon, right = E.elementOf(p) === wanted(s), had = E.elementOf(now) === wanted(s)
    if (canUse(h, p.id) && ((right && !had) || (right === had && piecePower(p) > piecePower(now)))) s = E.equip(s, h, p)
  }
    // Armor and trinkets follow the game's own suggestions.
    for (const p of E.spares(s)) for (let h = E.upgradeFor(s, p); h && slotOf(p.id) !== 'weapon' && E.stockOf(s, p.id)[p.q]; h = E.upgradeFor(s, p)) s = E.equip(s, h, p)
  }
  dress()
  for (const p of E.spares(s)) if (E.totalOf(s, p.id) > 5) while (E.canFuse(s, p)) s = E.fuse(s, p)
  dress()
  while (s.gold >= E.LEVEL.gold) s = E.levelUp(s, [...HERO_IDS].sort((a, b) => s.heroes[a].level - s.heroes[b].level)[0])
  while (s.cleared < STAGES.length && wins(s, s.cleared, s.seed + Math.floor(t / H))) s = E.recordFight(s, s.cleared, entry(s.cleared, t))
  // What someone needs first, then the best pieces, then plain ones to feed them.
  for (let n = 0; n < 24; n++) {
    const b = LINES.flatMap((l) => lineOf(l)).filter((x) => x.element !== 'Water' || wanted(s) === 'Water' || !s.crafted[x.id] || s.crafted[x.id] < 1).filter((x) => E.canCraft(s, x) && (x.type !== 'trinket' || wish(s, x)))
      .map((x) => ({ x, wish: wish(s, x), made: E.totalOf(s, x.id) + (s.crafted[x.id] ?? 0) }))
      .sort((a, c) => c.wish - a.wish || c.x.power - a.x.power || a.made - c.made)[0]?.x
    if (!b) break
    s = E.craft(s, b.id, t)
  }
  return s
}
/** One run covers every checkpoint, so the longer one does not replay the shorter. */
function play(hours: number[], seed: number) {
  let s = E.newSave(T + hours[0] * H, seed), beaten = 0
  const power: Record<number, number> = {}
  for (let d = 0; d < DAYS.at(-1)!; d++) {
    for (const h of hours) {
      // A visit lasts six minutes: queue, fight a little, then use what finished.
      s = visit(visit(s, T + (d * 24 + h) * H), T + (d * 24 + h + 0.1) * H)
      if (!beaten && s.cleared === STAGES.length) beaten = d + 1
    }
    if (DAYS.includes(d + 1)) power[d + 1] = E.teamPower(s)
  }
  return { power, beaten }
}
const DAYS = [10, 20]
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1)
const average = (hours: number[]) => {
  const r = SEEDS.map((x) => play(hours, x)), won = r.map((x) => x.beaten).sort((a, b) => a - b)
  return { power: Object.fromEntries(DAYS.map((d) => [d, r.reduce((n, x) => n + x.power[d], 0) / r.length])), boss: [won[0], won[20], won[39]] }
}
const HABITS = { once: [8], twice: [8, 20], hourly: Array.from({ length: 16 }, (_, i) => 7 + i) }

it('visiting habits even out', { timeout: 120_000 }, () => {
  const once = average(HABITS.once), twice = average(HABITS.twice), hourly = average(HABITS.hourly)
  console.log(JSON.stringify({ once, twice, hourly }))
  for (const d of DAYS) expect(twice.power[d] / hourly.power[d]).toBeGreaterThan(0.95)
  // Once a day starts a few days behind, then closes the gap instead of falling further back.
  expect(once.power[10] / hourly.power[10]).toBeGreaterThan(0.85)
  expect(once.power[20] / hourly.power[20]).toBeGreaterThan(0.93)
  expect(once.boss[0]).toBeGreaterThan(1)
})
