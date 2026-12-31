import { describe, expect, it } from 'vitest'
import { HERO_IDS, STAGES } from './content'
import * as E from './economy'
import { BLUEPRINTS, blueprint, type Piece, type Quality } from './items'

const T = new Date(2026, 11, 28, 8).getTime(), H = 3_600_000
const fresh = () => E.newSave(T, 7)
const rich = (): E.Save => ({ ...fresh(), slots: [[], [], []], bag: { iron: 999, wood: 999, cloth: 999 }, parts: { fire: 99, water: 99, silk: 99, heartwood: 99 } })
const win = (stage: string, at = T): E.FightLog => ({ stage, at, win: true, enemyLeft: 0, turns: 20, seconds: 60, power: 1, usedAuto: false, retry: false, skills: {} })

describe('the first visit', () => {
  it('opens with a Good Fire Knife to reveal', () => {
    const r = E.collect(fresh(), T)
    expect(r.got).toEqual([{ id: 'knife-2', q: 1 }])
    expect(E.elementOf(E.equip(r.save, 'revere', r.got[0]).heroes.revere.weapon)).toBe('Fire')
  })
  it('can fill every slot', () => {
    let s = E.collect(fresh(), T).save
    for (const id of ['knife-1', 'staff-1', 'chest-1']) s = E.craft(s, id, T)
    expect(s.slots.map((j) => j.length)).toEqual([1, 1, 1])
  })
})

describe('the chest', () => {
  it('fills for 30 hours and stops', () => {
    expect(E.chestAt(fresh(), T + 24 * H).goods.iron).toBeCloseTo(E.perDay(0).iron)
    expect(E.chestAt(fresh(), T + 90 * H).goods).toEqual(E.chestAt(fresh(), T + 30 * H).goods)
  })
  it('ignores a clock that goes backwards', () => expect(E.chestAt(fresh(), T - 5 * H).goods.iron).toBe(0))
  it('pays the same for many visits as for one', () => {
    let s = fresh()
    for (let i = 1; i <= 240; i++) s = E.openChest(s, T + i * H / 10).save
    const once = E.openChest(fresh(), T + 24 * H).save
    expect([s.bag, s.gold]).toEqual([once.bag, once.gold])
  })
  it('keeps the old rate for hours before a win', () => {
    const won = E.recordFight(fresh(), 0, win('1', T + 10 * H))
    expect(E.chestAt(won, T + 10 * H).goods.fire).toBe(0)
    expect(E.chestAt(won, T + 22 * H).goods.fire).toBeCloseTo(E.perDay(1).fire / 2)
    expect(E.chestAt(won, T + 99 * H).hours).toBe(E.CHEST.cap)
  })
  it('gains something from every stage', () => { for (let i = 0; i < STAGES.length; i++) expect(E.perDay(i + 1).gold).toBeGreaterThan(E.perDay(i).gold) })
})

/** The same save with one suit of armor per hero, as older versions had. */
const one = (s: E.Save, armor: Piece | null = null): any =>
  ({ ...s, version: 3, heroes: Object.fromEntries(HERO_IDS.map((h) => [h, { level: 2, weapon: null, armor }])) })

describe('saves from before armor had three pieces', () => {
  it('turn each suit into a set worth the same', () => {
    const s = E.upgrade({ ...one(rich(), { id: 'armor-2', q: 2 }), stock: { 'armor-3': [1, 0, 2, 0], 'knife-1': [1, 0, 0, 0] }, crafted: { 'armor-1': 5, 'armor-2': 2 } })
    expect(s.heroes.zoe).toEqual({ level: 2, weapon: null, head: { id: 'head-4', q: 2 }, chest: { id: 'chest-4', q: 2 }, boots: { id: 'boots-4', q: 2 }, trinket: null })
    expect(E.heroPower(s, 'zoe')).toBeCloseTo(1.025 * (1 + 0.08 * 1.7))
    expect(s.stock).toEqual({ 'head-5': [1, 0, 2, 0], 'chest-5': [1, 0, 2, 0], 'boots-5': [1, 0, 2, 0], 'knife-1': [1, 0, 0, 0] })
    expect(s.crafted).toMatchObject({ 'boots-1': 5, 'head-4': 2 })
  })
  it('keep armor being worked on', () => {
    const s = E.upgrade({ ...one(rich()), slots: [[{ id: 'armor-2', q: 1, hours: 2, end: T + H, used: [0, 0] }], [], []] })
    expect([s.slots[0][0].id, E.stockOf(s, 'head-4'), E.stockOf(s, 'boots-4')]).toEqual(['chest-4', [0, 1, 0, 0], [0, 1, 0, 0]])
    expect(E.cancel(s, 0, T + H, T).slots[0]).toEqual([])
  })
})

it('turns Earth crystals into Water ones in older saves', () => {
  const now = rich(), { water, ...parts } = now.parts, { water: _, ...goods } = now.chest.goods
  const s = E.upgrade({ ...now, version: 4, parts: { ...parts, earth: 7 }, chest: { ...now.chest, goods: { ...goods, earth: 1.5 } } })
  expect([s.version, s.parts, s.chest.goods.water]).toEqual([5, { ...now.parts, water: 7 }, 1.5])
  expect(s.parts).not.toHaveProperty('earth')
})

describe('saves from before the chest', () => {
  it('keep their goods, and time away goes in the chest', () => {
    const { bag, chest, ...rest } = one(fresh())
    const s = E.upgrade({ ...rest, version: 2, gold: 40, cleared: 1, bins: { iron: 12.7, wood: 3, cloth: 0, at: T }, spoils: { count: 2, at: T } })
    expect([s.version, s.gold, s.bag, s.cleared]).toEqual([5, 190, { iron: 12, wood: 3, cloth: 0 }, 1])
    expect(E.chestAt(s, T + 24 * H).goods.water).toBe(0)
    expect(E.chestAt(s, T + 24 * H).goods.fire).toBeCloseTo(E.perDay(1).fire)
    expect(s).not.toHaveProperty('bins')
  })
})

describe('queues', () => {
  it('run one after another and wait to be revealed', () => {
    let s = rich()
    for (let i = 0; i < 6; i++) s = E.craft(s, 'knife-1', T)
    expect(E.ready(s, T + 0.034 * H)).toEqual([1, 1, 1])
    expect(E.ready(s, T + 90 * H)).toEqual([2, 2, 2])
    const r = E.collect(s, T + 90 * H)
    expect([r.got.length, r.save.crafted['knife-1'], r.unlocked.map((b) => b.id)]).toEqual([6, 6, ['knife-2']])
  })
  it('have no limit but what you can pay for', () => {
    let s = rich()
    for (let i = 0; i < 200; i++) s = E.craft(s, 'chest-1', T)
    expect([s.slots.flat().length, s.bag.cloth]).toEqual([200, 199])
  })
  it('start new work now, not when old work finished', () => {
    const s = E.craft(E.craft(E.craft(E.craft(rich(), 'knife-1', T), 'knife-1', T), 'knife-1', T), 'knife-1', T + 50 * H)
    expect(E.waiting(s, 0, T + 50 * H)).toHaveLength(1)
  })
  it('give everything back on cancel, even once work has started', () => {
    const s: E.Save = { ...rich(), stock: { 'knife-1': [4, 1, 1, 0] }, crafted: { 'knife-1': 3 } }
    const after = E.craft(s, 'knife-2', T, [1, 2] as Quality[])
    expect(E.stockOf(after, 'knife-1')).toEqual([4, 0, 0, 0])
    const back = E.cancel(after, 0, after.slots[0][0].end, T + 0.5 * H)
    expect([back.bag, back.parts, back.stock, back.slots]).toEqual([s.bag, s.parts, s.stock, [[], [], []]])
  })
  it('move waiting work up when something is cancelled', () => {
    let s = rich()
    for (const id of ['knife-1', 'staff-1', 'sword-1', 'chest-1', 'knife-1', 'staff-1', 'sword-1']) s = E.craft(s, id, T)
    const now = T + 60_000, left = E.cancel(s, 0, s.slots[0][0].end, now)
    expect(left.slots.map((j) => j.length)).toEqual([2, 2, 2])
    expect(left.slots[0][0]).toMatchObject({ id: 'chest-1', end: now + 60_000 })
    expect(left.slots[1][0]).toEqual(s.slots[1][0])
    expect(E.upNext(left, now).map((x) => x.job.id)).toEqual(['knife-1', 'staff-1', 'sword-1'])
  })
  it('never cancel a finished piece', () => { const s = E.craft(rich(), 'knife-1', T); expect(E.cancel(s, 0, s.slots[0][0].end, T + H)).toBe(s) })
  it('get faster with practice', () => expect(E.hoursFor({ ...rich(), crafted: { 'knife-1': E.FAST.after } }, blueprint('knife-1'))).toBeCloseTo(1 / 60))
})

describe('ingredients', () => {
  it('use the plainest spares and never worn gear', () => {
    const s: E.Save = { ...rich(), crafted: { 'knife-1': 3 }, stock: { 'knife-1': [1, 0, 0, 1] } }
    expect(E.plainest(s, blueprint('knife-2'))).toEqual([0, 3])
    const worn = E.equip(s, 'revere', { id: 'knife-1', q: 3 })
    expect(E.canCraft(worn, blueprint('knife-2'))).toBe(false)
  })
  it('cannot use pieces the player does not have', () => {
    const s: E.Save = { ...rich(), crafted: { 'knife-1': 3 }, stock: { 'knife-1': [2, 0, 0, 0] } }
    expect(E.craft(s, 'knife-2', T, [3, 3])).toBe(s)
  })
  it('stay locked until the piece before is made often enough', () => expect(E.canCraft({ ...rich(), stock: { 'knife-1': [2, 0, 0, 0] } }, blueprint('knife-2'))).toBe(false))
  it('raise the odds, which always add up', () => {
    for (const q of [0, 1, 2, 3] as Quality[]) expect(E.odds([q, q]).reduce((a, b) => a + b)).toBeCloseTo(1)
    expect(E.odds([2, 2])[3]).toBeGreaterThan(E.odds([0, 0])[3])
  })
  it('rolls match the odds', () => {
    let s = rich()
    const seen = [0, 0, 0, 0]
    for (let i = 0; i < 4000; i++) { const next = E.craft(s, 'knife-1', T); seen[next.slots[0][0].q]++; s = { ...s, seed: next.seed } }
    E.odds([]).forEach((p, q) => expect(Math.abs(seen[q] / 4000 - p)).toBeLessThan(0.02))
  })
})

describe('gear', () => {
  it('returns the old piece and swaps between heroes', () => {
    let s: E.Save = { ...rich(), stock: { 'staff-1': [1, 1, 0, 0] } }
    s = E.equip(s, 'zoe', { id: 'staff-1', q: 0 }); s = E.equip(s, 'zoe', { id: 'staff-1', q: 1 })
    expect(E.stockOf(s, 'staff-1')).toEqual([1, 0, 0, 0])
    s = E.equip(s, 'troy', { id: 'staff-1', q: 1 })
    expect([s.heroes.troy.weapon?.q, s.heroes.zoe.weapon]).toEqual([1, null])
  })
  it('refuses the wrong weapon type', () => { const s: E.Save = { ...rich(), stock: { 'sword-1': [1, 0, 0, 0] } }; expect(E.equip(s, 'zoe', { id: 'sword-1', q: 0 })).toBe(s) })
  it('suggests armor for this chapter, not against it', () => {
    const s: E.Save = { ...rich(), heroes: { ...rich().heroes, beorn: { ...rich().heroes.beorn, head: { id: 'head-1', q: 0 } } } }
    const full = { ...s, heroes: Object.fromEntries(HERO_IDS.map((h) => [h, { ...s.heroes[h], head: { id: 'head-1', q: 0 } }])) as E.Save['heroes'] }
    expect(E.upgradeFor(full, { id: 'head-2', q: 0 })).toBeDefined()
    expect(E.upgradeFor(full, { id: 'head-3', q: 0 })).toBeUndefined()
  })
  it('puts every kind of gear in its own slot', () => {
    let s: E.Save = { ...rich(), stock: Object.fromEntries(['head-2', 'chest-2', 'boots-2', 'trinket-1'].map((id) => [id, [1, 0, 0, 0]])) }
    for (const id of Object.keys(s.stock)) s = E.equip(s, 'troy', { id, q: 0 })
    expect(E.teamSetup(s).troy).toMatchObject({ armor: ['Fire', 'Fire', 'Fire'], trinket: { kind: 'mend', amount: 0.03 } })
  })
  it('fuses three into one better, and stops at Epic', () => {
    const s: E.Save = { ...rich(), stock: { 'staff-1': [4, 0, 0, 3] } }
    expect(E.stockOf(E.fuse(s, { id: 'staff-1', q: 0 }), 'staff-1')).toEqual([1, 1, 0, 3])
    expect(E.fuse(s, { id: 'staff-1', q: 3 })).toBe(s)
  })
})

describe('stages', () => {
  it('can be won once', () => {
    const s = E.recordFight(fresh(), 0, win('1'))
    expect([s.cleared, s.gold]).toEqual([1, 0])
    expect(E.recordFight(s, 0, win('1'))).toBe(s)
    expect([0, 1, 2].map((i) => E.canFight(s, i))).toEqual([false, true, false])
  })
  it('can be retried after a loss', () => {
    const s = E.recordFight(fresh(), 0, { ...win('1'), win: false, enemyLeft: 0.4 })
    expect([s.cleared, s.best['1'], E.canFight(s, 0)]).toEqual([0, 0.4, true])
  })
  it('are over after the boss', () => expect(STAGES.some((_, i) => E.canFight({ ...fresh(), cleared: STAGES.length }, i))).toBe(false))
})

it('every goal on every stage says something', () => { for (let i = 0; i < STAGES.length; i++) for (const s of [fresh(), rich()]) expect(E.nextGoal(s, T, i).text).not.toMatch(/undefined/) })
it('every blueprint can be reached', () => expect(BLUEPRINTS.every((b) => E.isUnlocked({ ...rich(), crafted: Object.fromEntries(BLUEPRINTS.map((x) => [x.id, 9])) }, b))).toBe(true))
