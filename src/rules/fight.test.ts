import { describe, expect, it } from 'vitest'
// @ts-expect-error untyped reference script
import { fight as paperFight } from '../../balance/ch2.mjs'
import { HEROES, STAGES, type Element, type HeroId } from './content'
import { act, advance, autoChoice, createFight, enemyHealthLeft, unit, upcoming, type Fight, type HeroSetup } from './fight'

type Weapons = Partial<Record<HeroId, Element>>
const team = (power: number, weapons: Weapons = {}) =>
  Object.fromEntries((['beorn', 'troy', 'revere', 'zoe'] as const).map((id) => [id, { power, weapon: weapons[id] ?? null, armor: null }])) as Record<HeroId, HeroSetup>
const play = (f: Fight, focus?: string) => { while (!f.result) { if (f.waiting) act(f, autoChoice(f, focus)); else advance(f) } return f }

const toTurn = (f: Fight, id: HeroId) => { while (f.waiting !== id) { if (f.waiting) act(f, { skill: 'strike' }); else advance(f) } return f }

describe('matches the paper fights', () => {
  for (const stage of STAGES) it(stage.name, () => {
    const paper = stage.enemies.map((e) => ({ n: e.id, hp: e.hp, def: e.def, pow: e.pow, spd: e.spd, el: e.element, acts: e.acts.map((a) => ({ aim: 'warn' })[a.do as 'aim'] ? ['warn', a.mult] : [a.do, a.mult, a.fresh]) }))
    for (const w of [{}, { revere: 'Fire' }, { revere: 'Fire', zoe: 'Fire' }] as Weapons[])
      for (let p = 60; p <= 220; p += 4) {
        const focus = stage.enemies.at(-1)!.id
        const mine = play(createFight(stage, team(p / 100, w)), focus)
        const ref = paperFight(paper, { power: p / 100, w: { Revere: w.revere, Zoe: w.zoe }, auto: 1, focus, r0: stage.enrage.calm, gr: stage.enrage.growth })
        expect({ p, win: mine.result === 'win', turns: mine.turns, alive: mine.heroes.filter((h) => h.hp > 0).length }).toEqual({ p, win: ref.win, turns: ref.turns, alive: ref.alive })
      }
  })
})

it('auto wins at the power shown to players', () => {
  for (const s of STAGES) expect(play(createFight(s, team(s.need.auto / 100 + 0.02, { revere: 'Fire' }))).result, s.name).toBe('win')
})

describe('crits', () => {
  const hits = (id: HeroId, seed: number | null) => {
    let n = 0, crits = 0
    for (let i = 0; i < 300; i++) {
      const f = toTurn(createFight(STAGES[4], team(1), seed === null ? null : seed + i), id)
      for (const e of act(f, { skill: 'strike' })) if (e.type === 'hit') { n++; if (e.crit) crits++ }
    }
    return crits / n
  }
  it('land about as often as the hero says', () => { for (const id of ['revere', 'zoe'] as const) expect(Math.abs(hits(id, 1) - HEROES[id].crit)).toBeLessThan(0.06) })
  it('are off without a seed', () => expect(hits('zoe', null)).toBe(0))
  it('replay the same way from the same seed', () => expect(play(createFight(STAGES[1], team(1.1), 5))).toEqual(play(createFight(STAGES[1], team(1.1), 5))))
})

describe('rules', () => {
  it('the right element doubles damage', () => {
    const dmg = (w: Weapons) => { const f = toTurn(createFight(STAGES[0], team(1, w)), 'revere'); return act(f, { skill: 'strike' }).find((e) => e.type === 'hit')!.amount }
    expect(dmg({ revere: 'Fire' })).toBeCloseTo(dmg({}) * 2)
  })
  it('Cold Cuts reaches past the defender and then cools down', () => {
    const f = toTurn(createFight(STAGES[2], team(1)), 'revere')
    act(f, { skill: 'coldCuts', target: 'spider' })
    expect(unit(f, 'spider').hp).toBeLessThan(unit(f, 'spider').max)
    expect(unit(f, 'mush').hp).toBe(unit(f, 'mush').max)
    toTurn(f, 'revere')
    expect(() => act(f, { skill: 'coldCuts', target: 'spider' })).toThrow('not ready')
  })
  it('targeted skills refuse a missing target', () => {
    const f = toTurn(createFight(STAGES[0], team(1)), 'troy')
    expect(() => act(f, { skill: 'restore' })).toThrow('living target')
  })
  it('the turn preview matches what happens', () => {
    const f = createFight(STAGES[4], team(1)), seen: string[] = [], expected = upcoming(f, 8)
    while (seen.length < 8) {
      const before = f.turns, next = upcoming(f, 1)[0]
      advance(f)
      if (f.turns > before) seen.push(next)
      if (f.waiting) act(f, { skill: 'strike' })
    }
    expect(seen).toEqual(expected)
  })
  it('losing reports how much enemy health is left', () => {
    const f = play(createFight(STAGES[4], team(0.6)))
    expect(f.result).toBe('loss')
    expect(enemyHealthLeft(f)).toBeGreaterThan(0)
    expect(enemyHealthLeft(f)).toBeLessThan(1)
  })
})
