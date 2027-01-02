import { describe, expect, it } from 'vitest'
import { HERO_IDS, STAGES } from './content'
import * as E from './economy'
import { BLUEPRINTS, STATS, blueprint, lineOf, pieceStats, priceOf, type Piece, type Quality } from './items'

const T = new Date(2026, 11, 28, 8).getTime(), H = 3_600_000
const fresh = () => E.newSave(T, 7)
const rich = (): E.Save => ({ ...fresh(), slots: [[], [], []], bag: { iron: 999, wood: 999, cloth: 999 }, parts: { fire: 99, water: 99, silk: 99, heartwood: 99 } })
const win = (stage: string, at = T): E.FightLog => ({ stage, at, win: true, enemyLeft: 0, turns: 20, seconds: 60, power: 1, usedAuto: false, retry: false, skills: {} })

describe('the first visit', () => {
  it('opens with a Good Fire Knife to reveal', () => {
    const r = E.collect(fresh(), T)
    expect(r.got).toMatchObject([{ id: 'knife-2', qs: [1] }])
    expect(E.elementOf(E.equip(r.save, 'revere', { id: 'knife-2', q: 1 }).heroes.revere.weapon)).toBe('Fire')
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
  it('turn each suit into a full set', () => {
    const s = E.upgrade({ ...one(rich(), { id: 'armor-2', q: 2 }), stock: { 'armor-3': [1, 0, 2, 0], 'knife-1': [1, 0, 0, 0] }, crafted: { 'armor-1': 5, 'armor-2': 2 } })
    expect(s.heroes.zoe).toEqual({ level: 2, weapon: null, head: { id: 'head-4', q: 2 }, chest: { id: 'chest-4', q: 2 }, boots: { id: 'boots-4', q: 2 }, trinket: null })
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
    expect(r.got).toMatchObject([{ id: 'knife-1', from: 0, to: 6, news: ['New recipe: Fire Knife', 'Takes half the time'] }])
    expect(r.got[0].qs).toHaveLength(6)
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
    const s: E.Save = { ...rich(), stock: { 'knife-1': [0, 1, 1, 0] }, crafted: { 'knife-1': 3, 'knife-2': 12 } }
    const after = E.craft(s, 'knife-2', T)
    expect([E.stockOf(after, 'knife-1'), after.bag.iron]).toEqual([[0, 0, 1, 0], 999 - 6 - 8])
    const back = E.cancel(after, 0, after.slots[0][0].end, T + 0.2 * H)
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
  it('refund jobs queued before mastery at the full price', () => {
    const s: E.Save = { ...rich(), slots: [[{ id: 'knife-2', q: 0, hours: 1, end: T + H, used: [0, 0] }], [], []] }, back = E.cancel(s, 0, T + H, T)
    expect([back.bag.iron, back.parts.fire, E.stockOf(back, 'knife-1')]).toEqual([1007, 100, [2, 0, 0, 0]])
  })
})

describe('ingredients', () => {
  const knives = (...n: [number, number, number, number]): E.Save => ({ ...rich(), crafted: { 'knife-1': 3, 'knife-2': 1 }, stock: { 'knife-1': n, 'knife-2': n } })
  it('use the plainest spares, and never Great or Epic ones', () => {
    expect(E.recipe(knives(1, 5, 0, 0), blueprint('knife-2')).used).toEqual([0, 1])
    expect(E.recipe(knives(0, 0, 9, 9), blueprint('knife-2')).used).toEqual([])
  })
  it('are made along the way when plain, for their materials', () => {
    const { cost, auto, lacking } = E.recipe(knives(1, 0, 0, 0), blueprint('knife-2'))
    expect([cost, auto, lacking]).toEqual([{ iron: 16, wood: 4, fire: 1 }, 1, 0])
  })
  it('must be in the bag when they are not plain', () => {
    const inferno = blueprint('knife-4'), s: E.Save = { ...knives(1, 0, 5, 0), crafted: { 'knife-3': 1 } }
    expect([E.recipe(s, inferno).lacking, E.canCraft(s, inferno), E.missing(s, inferno)[0]]).toEqual([1, false, { what: 'Fire Knife', n: 1 }])
  })
  it('made along the way count once the piece is collected, not when it is queued', () => {
    const s = E.craft(knives(0, 0, 0, 0), 'knife-2', T)
    expect(s.crafted['knife-1']).toBe(3)
    expect(E.collect(s, T + 2 * H).save.crafted).toMatchObject({ 'knife-1': 5, 'knife-2': 2 })
  })
  it('stay locked until the piece before is made often enough', () => expect(E.canCraft({ ...rich(), stock: { 'knife-1': [2, 0, 0, 0] } }, blueprint('knife-2'))).toBe(false))
})

describe('mastery', () => {
  const at = (n: number): E.Save => ({ ...rich(), crafted: { 'knife-1': n } }), knife = blueprint('knife-1')
  it('halves the time, then cuts the cost, then doubles Great and Epic', () => {
    expect([5, 6].map((n) => +(E.recipe(at(n), knife).hours * 60).toFixed(6))).toEqual([2, 1])
    expect([11, 12].map((n) => E.recipe(at(n), knife).cost)).toEqual([{ iron: 8, wood: 4 }, { iron: 6, wood: 3 }])
    const [before, after] = [19, 20].map((n) => E.odds(at(n), 'knife-1'))
    expect([after[2] / before[2], after[3] / before[3]]).toEqual([2, 2])
  })
  it('odds add up, and rolls match them', () => {
    for (const n of [0, 20]) {
      let s = at(n)
      const seen = [0, 0, 0, 0], chances = E.odds(s, 'knife-1')
      expect(chances.reduce((a, b) => a + b)).toBeCloseTo(1)
      for (let i = 0; i < 4000; i++) { const next = E.craft(s, 'knife-1', T); seen[next.slots[0][0].q]++; s = { ...s, seed: next.seed } }
      chances.forEach((p, q) => expect(Math.abs(seen[q] / 4000 - p)).toBeLessThan(0.025))
    }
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
  it('suggests better copies and crafted over plain, but leaves choices between materials to the player', () => {
    const all = (head: Piece): E.Save => ({ ...rich(), heroes: Object.fromEntries(HERO_IDS.map((h) => [h, { ...rich().heroes[h], head }])) as E.Save['heroes'] })
    expect(E.upgradeFor(all({ id: 'head-1', q: 0 }), { id: 'head-2', q: 0 })).toBeDefined()
    expect(E.upgradeFor(all({ id: 'head-2', q: 0 }), { id: 'head-2', q: 1 })).toBeDefined()
    expect(E.upgradeFor(all({ id: 'head-2', q: 0 }), { id: 'head-5', q: 3 })).toBeUndefined()
    expect(E.upgradeFor(all({ id: 'head-2', q: 0 }), { id: 'head-1', q: 3 })).toBeUndefined()
  })
  it('adds its stats on top of levels', () => {
    const s: E.Save = { ...rich(), heroes: { ...rich().heroes, zoe: { ...rich().heroes.zoe, level: 3, weapon: { id: 'staff-4', q: 0 }, chest: { id: 'chest-3', q: 3 } } } }
    const z = E.heroStats(s, 'zoe')
    expect([z.max, z.pow, z.def, z.spd, +z.crit.toFixed(2)]).toEqual([650 * 1.05 + 104, 120 * 1.05 + 30, 20 + 10, 95 - 6, 0.15])
  })
  it('gets stronger with quality, but downsides do not get worse', () => {
    expect(pieceStats({ id: 'knife-4', q: 3 })).toEqual({ pow: 48, crit: 13, spd: -6 })
  })
  it('of one kind never has a crafted piece that beats another at everything', () => {
    for (const type of ['knife', 'staff', 'sword', 'head', 'chest', 'boots'] as const) {
      const crafted = lineOf(type).slice(1)
      for (const a of crafted) for (const b of crafted) if (a !== b) expect(STATS.every((k) => (a.stats[k] ?? 0) >= (b.stats[k] ?? 0)), `${a.name} over ${b.name}`).toBe(false)
    }
  })
  it('puts every kind of gear in its own slot', () => {
    let s: E.Save = { ...rich(), stock: Object.fromEntries(['head-2', 'chest-2', 'boots-2', 'trinket-1'].map((id) => [id, [1, 0, 0, 0]])) }
    for (const id of Object.keys(s.stock)) s = E.equip(s, 'troy', { id, q: 0 })
    expect(E.teamSetup(s).troy).toMatchObject({ armor: ['Fire', 'Fire', 'Fire'], trinket: { kind: 'mend', amount: 0.03 } })
  })
})

describe('the bag', () => {
  const BAG = E.bagCap(fresh())
  const count = (r: ReturnType<typeof E.collect>) => r.got.reduce((n, g) => n + g.qs.length, 0)
  const full = (n: number): E.Save => ({ ...rich(), stock: { 'knife-1': [n, 0, 0, 0] } })
  const finished = (s: E.Save, n: number) => { for (let i = 0; i < n; i++) s = E.craft(s, 'chest-1', T); return s }
  it('takes what fits, oldest first, and the rest waits without being counted as made', () => {
    const s = finished(full(BAG - 2), 5), r = E.collect(s, T + H)
    expect([count(r), r.left, E.bagUsed(r.save), r.save.crafted['chest-1'], r.save.slots.flat().length]).toEqual([2, 3, BAG, 2, 3])
    const again = E.collect(E.sell(r.save, [{ id: 'knife-1', q: 0, n: 10 }]), T + H)
    expect([count(again), again.left, again.save.slots.flat().length]).toEqual([3, 0, 0])
  })
  it('keeps everything in an older save that is already over the limit', () => {
    const r = E.collect(finished(full(BAG + 9), 1), T + H)
    expect([count(r), r.left, E.bagUsed(r.save)]).toEqual([0, 1, BAG + 9])
  })
  it('does not count worn gear', () => expect(E.bagUsed(E.equip(full(5), 'revere', { id: 'knife-1', q: 0 }))).toBe(4))
  it('points to selling when finished work cannot fit', () => expect(E.nextGoal(finished(full(BAG), 1), T + H, 0).go).toBe('gear'))
})

describe('the workshop', () => {
  const at = (shop: Partial<E.Save['shop']>, s = rich()): E.Save => ({ ...s, gold: 2000, shop: { ...s.shop, ...shop } })
  const done = (s: E.Save, x: E.Station) => { const b = E.build(s, x, T); return E.finishBuild(b, b.build!.end) }
  it('takes gold, materials and time, one station at a time', () => {
    const s = E.build(at({}), 'loom', T)
    expect([s.gold, s.bag.cloth, s.bag.wood, s.build]).toEqual([1950, 969, 969, { station: 'loom', end: T + 12 * H }])
    expect(E.build(s, 'anvil', T)).toBe(s)
    expect(E.finishBuild(s, T + 11 * H)).toBe(s)
    expect(E.finishBuild(s, T + 12 * H)).toMatchObject({ build: null, shop: { loom: 2, anvil: 1 } })
  })
  it('stops at level 3, and never builds what is not affordable', () => {
    expect([E.buildCost(at({ loom: 3 }), 'loom'), E.canBuild(at({ loom: 3 }), 'loom')]).toEqual([null, false])
    for (const poor of [{ gold: 149 }, { bag: { iron: 999, wood: 999, cloth: 89 } }, { parts: { fire: 99, water: 99, silk: 1, heartwood: 99 } }]) expect(E.canBuild({ ...at({ loom: 2 }), ...poor }, 'loom')).toBe(false)
  })
  it('makes only its own kind of gear stronger, in fights too, and no downside worse', () => {
    const s = at({ anvil: 3 }, { ...rich(), heroes: { ...rich().heroes, revere: { level: 1, weapon: { id: 'knife-4', q: 0 }, head: { id: 'head-3', q: 0 }, chest: null, boots: null, trinket: { id: 'trinket-1', q: 0 } } } })
    expect(E.teamSetup(s).revere.gear).toEqual({ pow: 36, crit: 10, spd: -6, hp: 45, def: 6 })
    expect(E.teamSetup(s).revere.trinket!.amount).toBeCloseTo(0.03)
    expect(E.teamSetup(at({ bench: 2 }, s)).revere.trinket!.amount).toBeCloseTo(0.033)
  })
  it('swaps two of one part for another once the Furnace is level 2', () => {
    expect(E.melt(at({}), 'fire', 'silk')).toEqual(at({}))
    expect(E.melt(at({ furnace: 2 }), 'fire', 'silk').parts).toMatchObject({ fire: 97, silk: 100 })
    const one = { ...at({ furnace: 2 }), parts: { fire: 1, water: 0, silk: 0, heartwood: 0 } }
    expect([E.melt(one, 'fire', 'silk'), E.melt(at({ furnace: 2 }), 'fire', 'fire').parts.fire]).toEqual([one, 99])
  })
  it('adds a craft slot and room in the bag', () => {
    expect([done(at({}), 'furnace').slots.length, done(at({ furnace: 2 }), 'furnace').slots.length]).toEqual([3, 4])
    expect([at({}), at({ store: 2 }), at({ store: 3 })].map(E.bagCap)).toEqual([20, 30, 40])
  })
  it('favors a material from now on, leaving what is in the chest alone', () => {
    const day = E.perDay(0).iron, s = E.setFavor(at({ store: 2 }), 'iron', T + 12 * H)
    expect(E.chestAt(s, T + 24 * H).goods.iron).toBeCloseTo(day / 2 + (day / 2) * 1.5)
    expect(E.setFavor(at({}), 'iron', T).favor).toBe(null)
  })
  it('makes the chest bigger without filling it with time already passed', () => {
    const s = done(at({ store: 2 }), 'store')
    expect(E.chestAt(s, T + 48 * H).hours).toBe(30)
    expect(E.chestAt(s, T + 99 * H).hours).toBe(48)
  })
  it('gives an older save a new workshop and keeps the rest', () => {
    const { shop, build, favor, ...old } = { ...rich(), gold: 77 }
    expect(E.upgrade(old)).toEqual({ ...old, shop, build, favor })
    expect(E.upgrade(at({ loom: 3 })).shop.loom).toBe(3)
  })
})

describe('selling', () => {
  const s: E.Save = { ...rich(), gold: 10, stock: { 'knife-2': [3, 0, 1, 0] } }, pile = [{ id: 'knife-2', q: 0 as const, n: 2 }, { id: 'knife-2', q: 2 as const, n: 1 }]
  it('pays half the materials, 10 a part, and more for quality', () => {
    // 8 iron, 1 crystal, and two knives of 12 materials each.
    expect([priceOf({ id: 'knife-2', q: 0 }), priceOf({ id: 'knife-2', q: 2 })]).toEqual([26, 52])
    const sold = E.sell(s, pile)
    expect([sold.gold, E.stockOf(sold, 'knife-2')]).toEqual([10 + 104, [1, 0, 0, 0]])
  })
  it('can be undone until the gold is spent', () => {
    const sold = E.sell(s, pile)
    expect(E.unsell(sold, pile)).toEqual(s)
    expect(E.unsell({ ...sold, gold: 5 }, pile)).toEqual({ ...sold, gold: 5 })
  })
  it('never sells more than there is', () => expect(E.sell(s, [{ id: 'knife-2', q: 0, n: 4 }])).toBe(s))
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
