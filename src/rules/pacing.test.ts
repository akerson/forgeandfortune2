// A sensible but unoptimised player on auto, using the real fight engine. It compares visiting habits, not exact days.
import { expect, it } from 'vitest'
import { HERO_IDS, STAGES } from './content'
import * as E from './economy'
import { act, advance, autoChoice, createFight } from './fight'
import { LINES, canUse, lineOf, piecePower } from './items'

const T = new Date(2026, 0, 1, 0).getTime(), H = 3_600_000
const wins = (s: E.Save, i: number, seed: number) => {
  const f = createFight(STAGES[i], E.teamSetup(s), seed)
  while (!f.result) { if (f.waiting) act(f, autoChoice(f)); else advance(f) }
  return f.result === 'win'
}
const entry = (i: number, at: number): E.FightLog => ({ stage: STAGES[i].id, at, win: true, enemyLeft: 0, turns: 1, seconds: 1, power: 1, usedAuto: true, retry: false, skills: {} })

function visit(s: E.Save, t: number): E.Save {
  s = E.openChest(E.collect(s, t).save, t).save
  const dress = () => { for (const h of HERO_IDS) for (const p of E.spares(s)) {
    const now = s.heroes[h][E.slotOf(p.id)], fire = E.elementOf(p) === 'Fire', had = E.elementOf(now) === 'Fire'
    if (canUse(h, p.id) && ((fire && !had) || (fire === had && piecePower(p) > piecePower(now)))) s = E.equip(s, h, p)
  } }
  dress()
  for (const p of E.spares(s)) if (E.totalOf(s, p.id) > 5) while (E.canFuse(s, p)) s = E.fuse(s, p)
  dress()
  while (s.gold >= E.LEVEL.gold) s = E.levelUp(s, [...HERO_IDS].sort((a, b) => s.heroes[a].level - s.heroes[b].level)[0])
  while (s.cleared < STAGES.length && wins(s, s.cleared, s.seed + Math.floor(t / H))) s = E.recordFight(s, s.cleared, entry(s.cleared, t))
  // Best pieces first, then plain ones to feed them.
  for (let n = 0; n < 24; n++) {
    const b = LINES.flatMap((l) => lineOf(l)).filter((x) => x.element !== 'Earth' || !s.crafted[x.id] || s.crafted[x.id] < 1).filter((x) => E.canCraft(s, x))
      .sort((a, c) => c.power - a.power || E.totalOf(s, a.id) + (s.crafted[a.id] ?? 0) - E.totalOf(s, c.id) - (s.crafted[c.id] ?? 0))[0]
    if (!b) break
    s = E.craft(s, b.id, t)
  }
  return s
}
function play(hours: number[], days: number, seed: number) {
  let s = E.newSave(T + hours[0] * H, seed), beaten = 0
  for (let d = 0; d < days; d++) for (const h of hours) {
    // A visit lasts six minutes: queue, fight a little, then use what finished.
    s = visit(visit(s, T + (d * 24 + h) * H), T + (d * 24 + h + 0.1) * H)
    if (!beaten && s.cleared === STAGES.length) beaten = d + 1
  }
  return { power: E.teamPower(s), beaten }
}
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1)
const average = (hours: number[], days: number) => {
  const r = SEEDS.map((x) => play(hours, days, x)), days1 = r.map((x) => x.beaten).sort((a, b) => a - b)
  return { power: r.reduce((n, x) => n + x.power, 0) / r.length, boss: [days1[0], days1[20], days1[39]] }
}
const HABITS = { once: [8], twice: [8, 20], hourly: Array.from({ length: 16 }, (_, i) => 7 + i) }

it.each([10, 20])('visiting habits after %i days', (days) => {
  const once = average(HABITS.once, days), twice = average(HABITS.twice, days), hourly = average(HABITS.hourly, days)
  console.log(days, { once, twice, hourly })
  expect(twice.power / hourly.power).toBeGreaterThan(0.95)
  // Once a day starts a few days behind, then closes the gap instead of falling further back.
  expect(once.power / hourly.power).toBeGreaterThan(days === 10 ? 0.85 : 0.93)
  expect(once.boss[0]).toBeGreaterThan(1)
})
