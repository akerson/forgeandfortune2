import { describe, expect, it } from 'vitest'
// @ts-expect-error untyped reference script
import { fight as paperFight } from '../../balance/ch2.mjs'
import { HEROES, HERO_IDS, STAGES, damageTaken, type Element, type HeroId } from './content'
import { act, advance, autoChoice, createFight, enemyHealthLeft, unit, upcoming, type Fight, type HeroSetup } from './fight'
import { ARMOR_SLOTS, blueprint, sumStats, trinketOf, type Quality } from './items'

type Weapons = Partial<Record<HeroId, Element>>
const team = (power: number, weapons: Weapons = {}) =>
  Object.fromEntries((['beorn', 'troy', 'revere', 'zoe'] as const).map((id) => [id, { power, weapon: weapons[id] ?? null, armor: [] }])) as Record<HeroId, HeroSetup>
/** The paper fights are from before heroes had their own element. */
const paperTeam = (power: number, weapons: Weapons) => { const t = team(power, weapons); for (const h of Object.values(t)) h.own = null; return t }
const play = (f: Fight, focus?: string) => { while (!f.result) { if (f.waiting) act(f, autoChoice(f, focus)); else advance(f) } return f }

const toTurn = (f: Fight, id: HeroId) => { while (f.waiting !== id) { if (f.waiting) act(f, { skill: 'strike' }); else advance(f) } return f }

describe('matches the paper fights', () => {
  for (const stage of STAGES) it(stage.name, () => {
    const paper = stage.enemies.map((e) => ({ n: e.id, hp: e.hp, def: e.def, pow: e.pow, spd: e.spd, el: e.element, acts: e.acts.map((a) => ({ aim: 'warn' })[a.do as 'aim'] ? ['warn', a.mult] : [a.do, a.mult, a.fresh]) }))
    for (const w of [{}, { revere: 'Fire' }, { revere: 'Fire', zoe: 'Fire' }] as Weapons[])
      for (let p = 60; p <= 220; p += 4) {
        const focus = stage.enemies.at(-1)!.id
        const mine = play(createFight(stage, paperTeam(p / 100, w)), focus)
        const ref = paperFight(paper, { power: p / 100, w: { Revere: w.revere, Zoe: w.zoe }, auto: 1, focus, r0: stage.enrage.calm, gr: stage.enrage.growth })
        expect({ p, win: mine.result === 'win', turns: mine.turns, alive: mine.heroes.filter((h) => h.hp > 0).length }).toEqual({ p, win: ref.win, turns: ref.turns, alive: ref.alive })
      }
  })
})

describe('gear that suits the stage', () => {
  /** One code per hero, front to back: weapon, armor and trinket numbers. All of it can be made by the time the stage opens. */
  const SUITS = ['221 223 223 223', '221 223 223 222', '223 223 323 322', '332 342 242 243', '222 442 423 243'], PLAIN = '110 110 110 110', STRONGEST = '421 421 421 421'
  const winRate = (stage: number, codes: string, q: Quality = 0) => {
    const t = Object.fromEntries(HERO_IDS.map((h, i) => {
      const [w, a, c] = codes.split(' ')[i], piece = (id: string) => ({ id, q }), armor = ARMOR_SLOTS.map((x) => piece(`${x}-${a}`)), weapon = piece(`${HEROES[h].weapon}-${w}`)
      return [h, { power: 1 + 0.05 * stage, gear: sumStats([weapon, ...armor]), weapon: blueprint(weapon.id).element, armor: armor.flatMap((p) => blueprint(p.id).element ?? []), trinket: trinketOf(c === '0' ? null : piece(`trinket-${c}`)) }]
    })) as Record<HeroId, HeroSetup>
    return Array.from({ length: 40 }, (_, i) => play(createFight(STAGES[stage], t, i * 7919 + 1)).result === 'win').filter(Boolean).length / 40
  }
  it('wins every stage on auto, even at Common', () => { for (let i = 0; i < STAGES.length; i++) expect(winRate(i, SUITS[i]), STAGES[i].name).toBeGreaterThan(0.8) })
  it('is needed after the first stage: plain gear loses', () => { for (let i = 1; i < STAGES.length; i++) expect(winRate(i, PLAIN), STAGES[i].name).toBeLessThan(0.1) })
  it('beats rarity on stages 3 and 4, where one strong Fire set is not enough', () => { for (const i of [2, 3]) expect(winRate(i, STRONGEST, 2), STAGES[i].name).toBeLessThan(0.2) })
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

describe('elements', () => {
  const dealt = (id: HeroId, skill: 'strike' | 'doubleTap' | 'meteor', weapon?: Element, own?: Element | null) => {
    const t = team(1, weapon ? { [id]: weapon } : {})
    if (own !== undefined) t[id].own = own
    return act(toTurn(createFight(STAGES[4], t), id), { skill }).find((e) => e.type === 'hit')!.amount
  }
  it("a hero's own element covers the second and third skills, never the first", () => {
    expect(dealt('zoe', 'meteor')).toBeCloseTo(dealt('zoe', 'meteor', undefined, null) * 2)
    expect(dealt('zoe', 'strike')).toBeCloseTo(dealt('zoe', 'strike', undefined, null))
    expect(dealt('zoe', 'strike', 'Fire')).toBeCloseTo(dealt('zoe', 'strike') * 2)
    expect(dealt('zoe', 'meteor', 'Water')).toBeCloseTo(dealt('zoe', 'meteor'))
  })
  it('heroes without one use the weapon for every skill', () => {
    expect(dealt('revere', 'doubleTap', 'Fire')).toBeCloseTo(dealt('revere', 'doubleTap') * 2)
  })
  it('a full armor set halves the right element and adds half to the wrong one', () => {
    const fire: Element[] = ['Fire', 'Fire', 'Fire']
    expect([damageTaken(fire, 'Nature'), damageTaken(fire, 'Water'), damageTaken(fire, 'Fire')].map((n) => +n.toFixed(6))).toEqual([0.5, 1.5, 1])
    expect(damageTaken(['Fire', 'Water'], 'Nature')).toBeCloseTo(1)
  })
  it('armor changes what a hero takes in a fight', () => {
    const taken = (armor: Element[]) => {
      const t = team(1); t.beorn.armor = armor
      const f = createFight(STAGES[4], t)
      for (;;) { const ev = f.waiting ? act(f, { skill: 'strike' }) : advance(f), h = ev.find((e) => e.type === 'hit' && e.dst === 'beorn'); if (h?.type === 'hit') return h.amount }
    }
    expect(taken(['Fire', 'Fire', 'Fire'])).toBeCloseTo(taken([]) / 2)
    expect(taken(['Water', 'Water', 'Water'])).toBeCloseTo(taken([]) * 1.5)
  })
})

describe('trinkets', () => {
  const wearing = (id: HeroId, trinket: HeroSetup['trinket']) => { const t = team(1); t[id].trinket = trinket; return createFight(STAGES[4], t) }
  it('mend heals at the start of a turn', () => {
    const f = wearing('troy', { kind: 'mend', amount: 0.05 }), troy = unit(f, 'troy')
    troy.hp = 100
    toTurn(f, 'troy')
    expect(troy.hp).toBeCloseTo(100 + troy.max * 0.05)
  })
  it('swift brings the first turn forward', () => expect(upcoming(wearing('beorn', { kind: 'swift', amount: 0.5 }), 1)).toEqual(['beorn']))
  it('focus strengthens every skill but the first', () => {
    const amount = (f: Fight, skill: 'strike' | 'doubleTap') => act(toTurn(f, 'revere'), { skill }).find((e) => e.type === 'hit')!.amount
    const with_ = () => wearing('revere', { kind: 'focus', amount: 0.1 }), without = () => wearing('revere', null)
    expect(amount(with_(), 'doubleTap')).toBeCloseTo(amount(without(), 'doubleTap') * 1.1)
    expect(amount(with_(), 'strike')).toBeCloseTo(amount(without(), 'strike'))
  })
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
