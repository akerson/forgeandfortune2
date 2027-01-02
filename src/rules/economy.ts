// The daily loop: the chest, craft queue, reveals, gear, levels and the workshop. Pure functions that return a new save.
import { ARMOR_SHARE, HEROES, HERO_IDS, STAGES, armorMatch, beatenBy, statsAt, type HeroId } from './content'
import type { HeroSetup } from './fight'
import { random } from './random'
import {
  ARMOR_SLOTS, BLUEPRINTS, CHEST_START, GAINS, GOODS, LINES, PARTS, PART_IDS, RESOURCES, SLOT_NAMES, before, blueprint, canUse, lineOf, pieceName, pieceStats, plural, priceOf, slotOf, sumStats, trinketOf,
  type Bag, type Blueprint, type GearType, type Good, type Goods, type Part, type Piece, type Quality, type Resource, type Slot, type Stats,
} from './items'

/** The workshop's stations. Each starts at level 1 and can reach 3. */
export const STATIONS = ['anvil', 'loom', 'bench', 'furnace', 'store'] as const
export type Station = (typeof STATIONS)[number]
/** What a piece costs, apart from ingredients that are already made. */
export type Cost = Partial<Record<Resource | Part, number>>
/**
 * `end` is when it finishes. Its quality is settled when it is queued, so reloading cannot change it.
 * `used` is the ingredients taken from the bag, and `auto` how many plain ones were made along the way.
 * Jobs from before mastery made things cheaper have no `paid`; they cost what the blueprint says.
 */
export type Job = { id: string; q: Quality; hours: number; end: number; used: Quality[]; auto?: number; paid?: Cost }
export type FightLog = {
  stage: string; at: number; win: boolean; enemyLeft: number; turns: number; seconds: number
  power: number; usedAuto: boolean; retry: boolean; skills: Record<string, number>
}
export type Save = {
  version: 5
  gold: number
  bag: Bag
  /** Goods waiting to be collected as of `at`, and how many of its hours are used up. */
  chest: { goods: Goods; hours: number; at: number }
  parts: Record<Part, number>
  /** Spare gear by blueprint, then by quality. Worn gear is not in here. */
  stock: Record<string, [number, number, number, number]>
  /** Finished jobs wait in their slot until the player reveals them. */
  slots: Job[][]
  /** How many of each blueprint have been revealed. */
  crafted: Record<string, number>
  seed: number
  shop: Record<Station, number>
  /** The one station being improved. It stays here until the player finishes it. */
  build: { station: Station; end: number } | null
  /** The material the chest gives more of. */
  favor: Resource | null
  heroes: Record<HeroId, { level: number } & Record<Slot, Piece | null>>
  /** Stages beaten so far; also the index of the only stage that can be fought. */
  cleared: number
  /** Lowest share of enemy health reached on each stage. */
  best: Record<string, number>
  auto: boolean; speed: 1 | 2
  log: FightLog[]
  /** Tester controls: hours skipped, and a power that replaces the team's own. */
  skipped: number; powerOverride: number | null
}

// Placeholders. What the chest fills with is in items.ts.
/** Hours it holds at first and with a full Storehouse, when the menu starts pointing at it, and how much more of a favored material it gives. */
export const CHEST = { cap: 30, big: 48, nudge: 8, favor: 1.5 }
export const START = { bag: { iron: 90, wood: 90, cloth: 90 }, fire: 4 }
export const SLOTS = 3
/** What making a piece this often earns, for good. */
export const MASTERY = { fast: 6, cheap: 12, lucky: 20 }
export const MARKS = [
  { at: MASTERY.fast, text: 'Takes half the time' },
  { at: MASTERY.cheap, text: 'Costs a quarter less' },
  { at: MASTERY.lucky, text: 'Great and Epic twice as often' },
]
export const LEVEL = { gold: 100, power: 0.025 }
/** How many pieces the bag holds, by Storehouse level. Worn gear does not count. */
const BAG = [20, 30, 40]
export const SHOP: Record<Station, { name: string; does: [string, string, string]; pays: [Resource, Resource, Part] }> = {
  anvil: { name: 'Anvil', does: ['Makes weapons', 'All your weapons are 10% stronger', 'All your weapons are 20% stronger'], pays: ['iron', 'wood', 'fire'] },
  loom: { name: 'Loom', does: ['Makes armor', 'All your armor is 10% stronger', 'All your armor is 20% stronger'], pays: ['cloth', 'wood', 'silk'] },
  bench: { name: 'Bench', does: ['Makes trinkets', 'All your trinkets are 10% stronger', 'All your trinkets are 20% stronger'], pays: ['iron', 'wood', 'fire'] },
  furnace: { name: 'Furnace', does: ['Keeps the forge hot', 'Turns 2 parts into 1 of another', 'Adds a fourth craft slot'], pays: ['iron', 'wood', 'fire'] },
  store: { name: 'Storehouse', does: ['Bag holds 20, chest holds 30 hours', 'Bag holds 30, and you pick what the chest favors', 'Bag holds 40, chest holds 48 hours'], pays: ['cloth', 'wood', 'silk'] },
}
/** What reaching level 2 and level 3 takes. */
const BUILDS = [{ gold: 50, each: 30, part: 0, hours: 12 }, { gold: 150, each: 90, part: 2, hours: 48 }]
/** How much stronger each level makes a station's gear. */
const BOOST = 0.1

const HOUR = 3_600_000
export const clock = (s: Save, now: number) => now + s.skipped * HOUR

export function newSave(now: number, seed = Math.floor(Math.random() * 2 ** 31)): Save {
  return {
    version: 5, gold: 0, bag: START.bag, chest: { goods: noGoods(), hours: 0, at: now },
    parts: { fire: START.fire, water: 0, silk: 0, heartwood: 0 },
    stock: {}, crafted: {}, seed, ...newShop(),
    // One piece is already done, so the first visit opens with a reveal.
    slots: [[{ id: 'knife-2', q: 1, hours: 1, end: now, used: [] }], ...Array.from({ length: SLOTS - 1 }, () => [])],
    heroes: Object.fromEntries(HERO_IDS.map((h) => [h, { level: 1, weapon: null, head: null, chest: null, boots: null, trinket: null }])) as Save['heroes'],
    cleared: 0, best: {}, auto: false, speed: 1, log: [], skipped: 0, powerOverride: null,
  }
}

const newShop = () => ({ shop: { anvil: 1, loom: 1, bench: 1, furnace: 1, store: 1 }, build: null, favor: null })
/** Brings an older save up to date. */
export function upgrade(old: any): Save {
  if (old.version === 2) old = addChest(old)
  if (old.version === 3) old = splitArmor(old)
  // Saves from before the workshop start with every station at level 1.
  return { ...newShop(), ...(old.version === 4 ? earthToWater(old) : old) }
}

/** Version 4 had Earth as a fourth element. Its gear kept the same ids, so only the crystals need to move. */
function earthToWater(old: any): Save {
  const swap = ({ earth, ...rest }: any) => ({ ...rest, water: earth ?? rest.water })
  return { ...old, version: 5, parts: swap(old.parts), chest: { ...old.chest, goods: swap(old.chest.goods) } }
}

/** Version 3 had one suit of armor. Each becomes a cap, vest and boots of the same quality, which together give the same power. */
function splitArmor(old: any) {
  const NEW: Record<string, number> = { 'armor-1': 1, 'armor-2': 4, 'armor-3': 5 }
  const as = (type: string, p: Piece | null) => (p ? { id: `${type}-${NEW[p.id]}`, q: p.q } : null)
  const spread = <T,>(from: Record<string, T>) => Object.fromEntries(Object.entries(from).flatMap(([id, v]) => (NEW[id] ? ARMOR_SLOTS.map((t) => [`${t}-${NEW[id]}`, v]) : [[id, v]]))) as Record<string, T>
  const { heroes, ...rest } = old
  const save = {
    ...rest, version: 4, stock: spread(old.stock), crafted: spread(old.crafted),
    heroes: Object.fromEntries(HERO_IDS.map((h) => {
      const { level, weapon, armor } = heroes[h]
      return [h, { level, weapon, head: as('head', armor), chest: as('chest', armor), boots: as('boots', armor), trinket: null }]
    })) as Save['heroes'],
    slots: old.slots.map((jobs: Job[]) => jobs.map((j) => (NEW[j.id] ? { ...j, id: `chest-${NEW[j.id]}` } : j))),
  }
  // Work in progress turns into the vest, so its cap and boots are handed over now.
  return (old.slots as Job[][]).flat().filter((j) => NEW[j.id]).reduce((s, j) => add(add(s, as('head', j)!, 1), as('boots', j)!, 1), save as Save)
}
/** Version 2 filled bins directly and paid for repeat wins. Time since the last visit goes into the chest instead. */
function addChest(old: any) {
  const { bins, spoils, ...rest } = old
  return {
    ...rest, version: 3, gold: old.gold + 75 * spoils.count,
    bag: Object.fromEntries(RESOURCES.map((r) => [r, Math.floor(bins[r])])) as Bag, chest: { goods: noGoods(), hours: 0, at: bins.at },
  }
}

// Chest

function noGoods() { return Object.fromEntries(GOODS.map((g) => [g, 0])) as Goods }
/** What the chest gains in a day after beating this many stages. */
export function perDay(cleared: number, favor: Resource | null = null): Goods {
  const out = noGoods()
  for (const gain of [CHEST_START, ...STAGES.slice(0, cleared).map((x) => GAINS[x.id])]) for (const g of GOODS) out[g] += gain[g] ?? 0
  if (favor) out[favor] *= CHEST.favor
  return out
}
export const chestCap = (s: Save) => (s.shop.store > 2 ? CHEST.big : CHEST.cap)
export function chestAt(s: Save, now: number): Save['chest'] {
  const t = clock(s, now), added = Math.min(chestCap(s) - s.chest.hours, Math.max(0, t - s.chest.at) / HOUR)
  const rate = perDay(s.cleared, s.favor), goods = { ...s.chest.goods }
  for (const g of GOODS) goods[g] += (rate[g] * added) / 24
  return { goods, hours: s.chest.hours + added, at: Math.max(t, s.chest.at) }
}
/** Empties the chest. Part-made goods stay in it, so visiting often loses nothing. */
export function openChest(s: Save, now: number): { save: Save; got: Goods } {
  const chest = chestAt(s, now), got = noGoods(), goods = { ...chest.goods }, bag = { ...s.bag }, parts = { ...s.parts }
  for (const g of GOODS) { got[g] = whole(goods[g]); goods[g] = Math.max(0, goods[g] - got[g]) }
  for (const r of RESOURCES) bag[r] += got[r]
  for (const p of PART_IDS) parts[p] += got[p]
  return { got, save: { ...s, bag, parts, gold: s.gold + got.gold, chest: { goods, hours: 0, at: chest.at } } }
}
/** Hours already in the chest keep the old rate; the new one starts now. */
export const setCleared = (s: Save, cleared: number, now: number): Save => ({ ...s, chest: chestAt(s, now), cleared })
/** What is already in the chest stays as it is. */
export const setFavor = (s: Save, favor: Resource, now: number): Save => (s.shop.store < 2 ? s : { ...s, chest: chestAt(s, now), favor })
// Rounding first keeps 2.9999999 from showing as 2.
export const whole = (n: number) => Math.floor(n + 1e-6)

// Gear

const none = (): [number, number, number, number] => [0, 0, 0, 0]
export const stockOf = (s: Save, id: string) => s.stock[id] ?? none()
export const totalOf = (s: Save, id: string) => stockOf(s, id).reduce((a, b) => a + b, 0)
function add(s: Save, p: Piece, n: number): Save {
  const counts = [...stockOf(s, p.id)] as [number, number, number, number]
  counts[p.q] += n
  return { ...s, stock: { ...s.stock, [p.id]: counts } }
}
export const spares = (s: Save): Pile[] =>
  BLUEPRINTS.flatMap((b) => ([3, 2, 1, 0] as Quality[]).map((q) => ({ id: b.id, q, n: stockOf(s, b.id)[q] }))).filter((p) => p.n > 0)
export const bagCap = (s: Save) => BAG[s.shop.store - 1]
export const bagUsed = (s: Save) => spares(s).reduce((n, p) => n + p.n, 0)

/** A number of copies of one piece. */
export type Pile = Piece & { n: number }
export const priceOfAll = (piles: Pile[]) => piles.reduce((sum, p) => sum + p.n * priceOf(p), 0)
export const sell = (s: Save, piles: Pile[]): Save =>
  piles.some((p) => p.n > stockOf(s, p.id)[p.q]) ? s : piles.reduce((x, p) => add(x, p, -p.n), { ...s, gold: s.gold + priceOfAll(piles) })
/** Takes back a sale, unless the gold is already spent. */
export const unsell = (s: Save, piles: Pile[]): Save =>
  s.gold < priceOfAll(piles) ? s : piles.reduce((x, p) => add(x, p, p.n), { ...s, gold: s.gold - priceOfAll(piles) })

export const same = (a: Piece | null, b: Piece) => a?.id === b.id && a.q === b.q
/** Uses a spare if there is one, otherwise swaps with the hero who has it. */
export function equip(s: Save, hero: HeroId, p: Piece): Save {
  const slot = slotOf(p.id), old = s.heroes[hero][slot]
  if (!canUse(hero, p.id) || same(old, p)) return s
  const worn = (h: HeroId, piece: Piece | null) => ({ ...s.heroes[h], [slot]: piece })
  if (stockOf(s, p.id)[p.q]) {
    const next = add(s, p, -1)
    return { ...(old ? add(next, old, 1) : next), heroes: { ...s.heroes, [hero]: worn(hero, { id: p.id, q: p.q }) } }
  }
  const other = HERO_IDS.find((h) => same(s.heroes[h][slot], p))
  if (!other) return s
  return { ...s, heroes: { ...s.heroes, [hero]: worn(hero, { id: p.id, q: p.q }), [other]: worn(other, old) } }
}
/** The chapter's enemies, weighted by health, so advice about elements does not change from stage to stage. */
const FOES = STAGES.flatMap((x) => x.enemies), FOE_HEALTH = FOES.reduce((n, e) => n + e.hp, 0)
/** How much of a hero's job is dealing damage. The rest is staying alive. */
const LEAN: Record<string, number> = { Attacker: 0.75, Support: 0.5, Tank: 0.25 }
/** Damage over time and damage survived, next to a new hero with no gear. */
function shape(h: HeroId, rating: number, gear: Stats) {
  const at = (x: ReturnType<typeof statsAt>) => [x.pow * x.spd * (1 + x.crit), x.max * (100 + x.def)], [hit, last] = at(statsAt(h, rating, gear)), [hit0, last0] = at(statsAt(h, 1))
  return { hit: hit / hit0, last: last / last0 }
}
/** How much a piece suits a hero's job, for sorting and suggestions. Players can do better by reading the stage. */
export function gearWorth(h: HeroId, p: Piece | null) {
  if (!p) return 0
  const b = blueprint(p.id), lean = LEAN[HEROES[h].role], { hit, last } = shape(h, 1, pieceStats(p))
  const risk = b.element && slotOf(p.id) !== 'weapon' ? ARMOR_SHARE * FOES.reduce((n, e) => n + (e.hp / FOE_HEALTH) * armorMatch(b.element!, e.element), 0) : 0
  return lean * Math.log(hit) + (1 - lean) * (Math.log(last) - risk)
}
/** Whether swapping gives nothing up worth keeping. Two crafted materials are a choice, so the game does not call either one better. */
function clearlyBetter(p: Piece, old: Piece | null) {
  if (!old) return true
  if (old.id === p.id) return p.q > old.q
  return !before(blueprint(old.id)) && !!before(blueprint(p.id)) && !blueprint(p.id).trinket
}
/** A hero this piece would clearly help, without costing them their weapon's element. Biggest gain first. */
export function upgradeFor(s: Save, p: Piece): HeroId | undefined {
  const slot = slotOf(p.id), gain = (h: HeroId) => gearWorth(h, p) - gearWorth(h, s.heroes[h][slot])
  return HERO_IDS.filter((h) => {
    const old = s.heroes[h][slot]
    if (!canUse(h, p.id) || !clearlyBetter(p, old)) return false
    if (slot === 'trinket') return true
    const had = slot === 'weapon' && old && blueprint(old.id).element
    return gain(h) > 1e-9 && (!had || had === blueprint(p.id).element)
  }).sort((a, b) => gain(b) - gain(a))[0]
}

// Crafting

export const madeOf = (s: Save, id: string) => s.crafted[id] ?? 0
export const isUnlocked = (s: Save, b: Blueprint) => { const prev = before(b); return !prev || madeOf(s, prev.id) >= (b.after ?? 0) }
/** What making enough of this piece opens. */
export const opens = (id: string) => BLUEPRINTS.filter((b) => b.after && before(b)?.id === id)

/** Chance of each quality. */
export const odds = (s: Save, id: string) => (madeOf(s, id) >= MASTERY.lucky ? [0.55, 0.25, 0.16, 0.04] : [0.65, 0.25, 0.08, 0.02]) as [number, number, number, number]
function roll([, good, great, epic]: ReturnType<typeof odds>, r: number): Quality {
  return r < epic ? 3 : r < epic + great ? 2 : r < epic + great + good ? 1 : 0
}
/**
 * What the next copy takes. Ingredients come from the bag, plainest first, and never Great or Epic ones.
 * Missing plain ones are made along the way for their materials. Others are `lacking`.
 */
export function recipe(s: Save, b: Blueprint) {
  const cost: Cost = {}, put = (g: Resource | Part, n: number) => { cost[g] = (cost[g] ?? 0) + n }
  for (const r of RESOURCES) if (b.cost[r]) put(r, Math.ceil(b.cost[r]! * (madeOf(s, b.id) >= MASTERY.cheap ? 0.75 : 1)))
  for (const p of PART_IDS) if (b.parts?.[p]) put(p, b.parts[p]!)
  const [common, good] = b.uses ? stockOf(s, b.uses.id) : none(), need = b.uses?.n ?? 0
  const used = [...Array<Quality>(common).fill(0), ...Array<Quality>(good).fill(1)].slice(0, need), rest = need - used.length
  const from = b.uses && blueprint(b.uses.id), auto = from && !from.uses ? rest : 0
  if (auto) for (const r of RESOURCES) if (from!.cost[r]) put(r, from!.cost[r]! * auto)
  return { cost, used, auto, lacking: rest - auto, hours: b.hours * (madeOf(s, b.id) >= MASTERY.fast ? 0.5 : 1) }
}
export const waiting = (s: Save, slot: number, now: number) => s.slots[slot].filter((j) => j.end > clock(s, now))
export const ready = (s: Save, now: number) => s.slots.map((jobs) => jobs.filter((j) => j.end <= clock(s, now)).length)
const lastEnd = (jobs: Job[], t: number) => Math.max(t, jobs.at(-1)?.end ?? 0)
const startOf = (j: Job) => j.end - Math.round(j.hours * HOUR)
/** Adds a job to the slot that would start it soonest. */
function place(slots: Job[][], job: Omit<Job, 'end'>, t: number): Job[][] {
  const i = slots.map((_, n) => n).sort((a, b) => lastEnd(slots[a], t) - lastEnd(slots[b], t))[0]
  return slots.map((jobs, n) => (n === i ? [...jobs, { ...job, end: lastEnd(jobs, t) + Math.round(job.hours * HOUR) }] : jobs))
}
/** Everything not started yet, across all slots, in the order it will start. */
export const upNext = (s: Save, now: number) =>
  s.slots.flatMap((jobs, slot) => jobs.filter((j) => startOf(j) > clock(s, now)).map((job) => ({ job, slot }))).sort((a, b) => startOf(a.job) - startOf(b.job))

export type Missing = { what: string; n: number }
const isPart = (g: Good): g is Part => g in PARTS
const COSTS = [...RESOURCES, ...PART_IDS]
export const owned = (s: Save, g: Good) => (g === 'gold' ? s.gold : isPart(g) ? s.parts[g] : s.bag[g])
export function missing(s: Save, b: Blueprint): Missing[] {
  const { cost, lacking } = recipe(s, b), out: Missing[] = lacking ? [{ what: blueprint(b.uses!.id).name, n: lacking }] : []
  for (const g of COSTS) { const n = (cost[g] ?? 0) - owned(s, g); if (n > 0) out.push({ what: isPart(g) ? PARTS[g] : g, n }) }
  return out
}
export const canCraft = (s: Save, b: Blueprint) => isUnlocked(s, b) && !missing(s, b).length

function pay(s: Save, b: Blueprint, cost: Cost, used: Quality[], sign: 1 | -1): Save {
  const bag = { ...s.bag }, parts = { ...s.parts }
  for (const g of COSTS) if (isPart(g)) parts[g] -= sign * (cost[g] ?? 0); else bag[g] -= sign * (cost[g] ?? 0)
  return used.reduce((n, q) => add(n, { id: b.uses!.id, q }, -sign), { ...s, bag, parts })
}
/** Queues up to this many, stopping when something runs out. */
export function craft(s: Save, id: string, now: number, times = 1): Save {
  const b = blueprint(id)
  for (let i = 0; i < times && canCraft(s, b); i++) {
    const { cost, used, auto, hours } = recipe(s, b), [r, seed] = random(s.seed)
    s = { ...pay(s, b, cost, used, 1), seed, slots: place(s.slots, { id, q: roll(odds(s, id), r), hours, used, auto, paid: cost }, clock(s, now)) }
  }
  return s
}
/** Takes back any unfinished piece, even one being worked on, for a full refund. Work still waiting moves up to fill the gap. */
export function cancel(s: Save, slot: number, end: number, now: number): Save {
  const t = clock(s, now), job = s.slots[slot].find((j) => j.end === end)
  if (!job || job.end <= t) return s
  const queue = upNext(s, now).map((x) => x.job).filter((j) => j !== job)
  const started = s.slots.map((jobs) => jobs.filter((j) => j !== job && startOf(j) <= t))
  const b = blueprint(job.id)
  return { ...pay(s, b, job.paid ?? { ...b.cost, ...b.parts }, job.used, -1), slots: queue.reduce((slots, j) => place(slots, j, t), started) }
}

/** All the finished copies of one piece, best first, how often it had been made before and after, and what that earned. */
export type Finished = { id: string; qs: Quality[]; from: number; to: number; news: string[] }
/** Moves finished pieces into the bag, oldest first, as far as they fit. The rest (`left`) wait in their slots. */
export function collect(s: Save, now: number): { save: Save; got: Finished[]; left: number } {
  const finished = s.slots.flat().filter((j) => j.end <= clock(s, now)).sort((a, b) => a.end - b.end), done = finished.slice(0, Math.max(0, bagCap(s) - bagUsed(s)))
  let next: Save = { ...s, slots: s.slots.map((jobs) => jobs.filter((j) => !done.includes(j))), crafted: { ...s.crafted } }
  for (const j of done) {
    next = add(next, j, 1)
    next.crafted[j.id] = madeOf(next, j.id) + 1
    // Ingredients made along the way count too, once the work is done.
    if (j.auto) { const from = blueprint(j.id).uses!.id; next.crafted[from] = madeOf(next, from) + j.auto }
  }
  const got = [...new Set(done.map((j) => j.id))].map((id) => {
    const from = madeOf(s, id), to = madeOf(next, id), passed = (at: number) => from < at && to >= at
    return {
      id, from, to, qs: done.filter((j) => j.id === id).map((j) => j.q).sort((a, b) => b - a),
      news: [...opens(id).filter((b) => passed(b.after!)).map((b) => `New recipe: ${b.name}`), ...MARKS.filter((m) => passed(m.at)).map((m) => m.text)],
    }
  })
  return { save: next, got, left: finished.length - done.length }
}

// Workshop

const stationFor = (id: string): Station => { const slot = slotOf(id); return slot === 'weapon' ? 'anvil' : slot === 'trinket' ? 'bench' : 'loom' }
/** What the workshop multiplies a piece by, worn or not. */
export const boost = (s: Save, id: string) => 1 + (s.shop[stationFor(id)] - 1) * BOOST
/** What a station's next level takes, or null when it is fully built. */
export function buildCost(s: Save, station: Station): { cost: Partial<Goods>; hours: number } | null {
  const b = BUILDS[s.shop[station] - 1], [one, two, part] = SHOP[station].pays
  return b ? { cost: { gold: b.gold, [one]: b.each, [two]: b.each, ...(b.part && { [part]: b.part }) }, hours: b.hours } : null
}
const affords = (s: Save, cost: Partial<Goods>) => GOODS.every((g) => owned(s, g) >= (cost[g] ?? 0))
export const canBuild = (s: Save, station: Station) => { const next = buildCost(s, station); return !s.build && !!next && affords(s, next.cost) }
/** Improves one station at a time, beside the craft slots. */
export function build(s: Save, station: Station, now: number): Save {
  if (!canBuild(s, station)) return s
  const { cost, hours } = buildCost(s, station)!, bag = { ...s.bag }, parts = { ...s.parts }
  for (const r of RESOURCES) bag[r] -= cost[r] ?? 0
  for (const p of PART_IDS) parts[p] -= cost[p] ?? 0
  return { ...s, gold: s.gold - (cost.gold ?? 0), bag, parts, build: { station, end: clock(s, now) + hours * HOUR } }
}
export const built = (s: Save, now: number) => !!s.build && s.build.end <= clock(s, now)
export function finishBuild(s: Save, now: number): Save {
  if (!s.build || !built(s, now)) return s
  const { station } = s.build, level = s.shop[station] + 1
  return {
    // The chest is settled first, so a bigger one does not fill up with time that has already passed.
    ...s, chest: chestAt(s, now), build: null, shop: { ...s.shop, [station]: level }, slots: station === 'furnace' && level === 3 ? [...s.slots, []] : s.slots,
  }
}
export const MELT = 2
/** Turns two of one part into one of another. */
export const melt = (s: Save, from: Part, to: Part): Save =>
  s.shop.furnace < 2 || from === to || s.parts[from] < MELT ? s : { ...s, parts: { ...s.parts, [from]: s.parts[from] - MELT, [to]: s.parts[to] + 1 } }

// Heroes and fights

export const levelUp = (s: Save, h: HeroId): Save =>
  s.gold < LEVEL.gold ? s : { ...s, gold: s.gold - LEVEL.gold, heroes: { ...s.heroes, [h]: { ...s.heroes[h], level: s.heroes[h].level + 1 } } }

/** What levels multiply stamina and attack by. */
export const levelTimes = (s: Save, h: HeroId) => s.powerOverride ?? 1 + (s.heroes[h].level - 1) * LEVEL.power
/** Everything a hero's gear adds. The tester's rating stands in for gear too. */
export const gearStats = (s: Save, h: HeroId): Stats => (s.powerOverride ? {} : sumStats(SLOT_NAMES.map((slot) => s.heroes[h][slot]), (p) => boost(s, p.id)))
export const heroStats = (s: Save, h: HeroId) => statsAt(h, levelTimes(s, h), gearStats(s, h))
/** One number for the test log and balance tests, never shown to players. 1 is a brand new hero. */
export function heroPower(s: Save, h: HeroId) { const { hit, last } = shape(h, levelTimes(s, h), gearStats(s, h)); return Math.sqrt(hit * last) }
export const teamPower = (s: Save) => HERO_IDS.reduce((n, h) => n + heroPower(s, h), 0) / HERO_IDS.length
export const elementOf = (p: Piece | null) => (p ? blueprint(p.id).element : null)
/** The element of each armor piece that has one. */
export const armorElements = (s: Save, h: HeroId) => ARMOR_SLOTS.flatMap((slot) => elementOf(s.heroes[h][slot]) ?? [])
export const teamSetup = (s: Save) =>
  Object.fromEntries(HERO_IDS.map((h) => [h, { power: levelTimes(s, h), gear: gearStats(s, h), weapon: elementOf(s.heroes[h].weapon), armor: armorElements(s, h), trinket: trinketOf(s.heroes[h].trinket, 1 + (s.shop.bench - 1) * BOOST) }])) as Record<HeroId, HeroSetup>

/** A stage can be won once. Winning pays nothing by itself; it makes the chest fill faster from then on. */
export const canFight = (s: Save, index: number) => index === s.cleared && index < STAGES.length
export function recordFight(s: Save, index: number, entry: FightLog): Save {
  if (!canFight(s, index)) return s
  const { id } = STAGES[index]
  return {
    ...(entry.win ? setCleared(s, s.cleared + 1, entry.at) : s),
    best: { ...s.best, [id]: Math.min(s.best[id] ?? 1, entry.enemyLeft) },
    log: [...s.log, entry].slice(-500),
  }
}

export type Goal = { text: string; go: 'chest' | 'forge' | 'shop' | 'heroes' | 'gear' | 'battle'; hero?: HeroId; line?: GearType; station?: Station }
/** The one thing most worth doing next. Also used as the suggestion after a loss. */
export function nextGoal(s: Save, now: number, stageIndex: number, afterLoss = false): Goal {
  const stage = STAGES[stageIndex], foe = stage.enemies.at(-1)!, want = beatenBy(foe.element)
  const done = ready(s, now).reduce((a, b) => a + b, 0)
  if (built(s, now)) return { text: `Your ${SHOP[s.build!.station].name} is ready.`, go: 'shop', station: s.build!.station }
  if (done && bagUsed(s) >= bagCap(s)) return { text: 'Your bag is full. Sell something to make room.', go: 'gear' }
  if (done) return { text: done === 1 ? 'A piece is finished. See how it turned out.' : `${done} pieces are finished. See how they turned out.`, go: 'forge' }
  const { hours } = chestAt(s, now)
  if (hours >= chestCap(s)) return { text: 'Your chest is full. Collect it to start it filling again.', go: 'chest' }

  // The right element first, then plain power.
  // Only attackers who rely on their weapon for an element.
  const lacking = HERO_IDS.filter((h) => HEROES[h].role === 'Attacker' && !HEROES[h].element && elementOf(s.heroes[h].weapon) !== want)
  for (const h of lacking) {
    const p = spares(s).find((x) => canUse(h, x.id) && elementOf(x) === want)
    if (p) return { text: `Give ${HEROES[h].name} your ${pieceName(p)}. ${foe.name} is weak to ${want}.`, go: 'heroes', hero: h }
  }
  for (const p of spares(s)) { const h = upgradeFor(s, p); if (h) return { text: `${HEROES[h].name} could use your ${pieceName(p)}.`, go: 'heroes', hero: h } }
  const better = STATIONS.find((x) => canBuild(s, x))
  if (better) return { text: `You can improve your ${SHOP[better].name}.`, go: 'shop', station: better }
  if (s.gold >= LEVEL.gold) return { text: 'You have gold to level up a hero.', go: 'heroes' }

  const queued = (id: string) => s.slots.flat().some((j) => j.id === id)
  for (const h of lacking) {
    const type = HEROES[h].weapon, b = lineOf(type).find((x) => x.element === want)
    if (!b || queued(b.id)) continue
    if (canCraft(s, b)) return { text: `${foe.name} is weak to ${want}. Craft a ${b.name}.`, go: 'forge', line: type }
    const prev = before(b)!
    if (!isUnlocked(s, b) && canCraft(s, prev) && !queued(prev.id)) return { text: `${plural(prev.name)} lead to a ${b.name}. Queue a few.`, go: 'forge', line: type }
  }
  if (s.slots.some((_, i) => !waiting(s, i, now).length)) {
    // Fill bare slots before making spares.
    const making = s.slots.flat().map((j) => blueprint(j.id).type)
    const bare = [...ARMOR_SLOTS, 'trinket' as const].find((t) => !making.includes(t) && lineOf(t).some((b) => canCraft(s, b)) && HERO_IDS.some((h) => !s.heroes[h][t]))
    if (bare) {
      const h = HERO_IDS.find((x) => !s.heroes[x][bare])!
      return { text: `${HEROES[h].name} has nothing in the ${bare} slot. Craft something for it.`, go: 'forge', line: bare }
    }
    const line = LINES.find((t) => lineOf(t).some((b) => canCraft(s, b)))
    if (line) return { text: 'A craft slot is empty. Put something on.', go: 'forge', line }
  }
  if (hours >= CHEST.nudge) return { text: 'Your chest has more to craft with.', go: 'chest' }
  if (afterLoss) return { text: stage.tip, go: 'battle' }
  return s.cleared >= STAGES.length ? { text: 'Chapter 1 is finished. Keep the forge busy.', go: 'forge' } : { text: stage.tip, go: 'battle' }
}
