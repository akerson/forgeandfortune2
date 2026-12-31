// The daily loop: the chest, craft queue, reveals, fusing, gear and levels. Pure functions that return a new save.
import { ARMOR_SHARE, HEROES, HERO_IDS, STAGES, armorMatch, beatenBy, type HeroId } from './content'
import type { HeroSetup } from './fight'
import { random } from './random'
import {
  ARMOR_SLOTS, BLUEPRINTS, CHEST_START, GAINS, GOODS, LINES, PARTS, PART_IDS, RESOURCES, SLOT_NAMES, before, blueprint, canUse, lineOf, pieceName, piecePower, plural, slotOf, trinketOf,
  type Bag, type Blueprint, type GearType, type Goods, type Part, type Piece, type Quality, type Slot,
} from './items'

/** `end` is when it finishes. Its quality is settled when it is queued, so reloading cannot change it. */
export type Job = { id: string; q: Quality; hours: number; end: number; used: Quality[] }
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
/** Hours it holds, and when the menu starts pointing at it. */
export const CHEST = { cap: 30, nudge: 8 }
export const START = { bag: { iron: 90, wood: 90, cloth: 90 }, fire: 4 }
export const SLOTS = 3
export const FAST = { after: 10, times: 0.5 }
export const LEVEL = { gold: 100, power: 0.025 }
export const FUSE = 3

const HOUR = 3_600_000
export const clock = (s: Save, now: number) => now + s.skipped * HOUR

export function newSave(now: number, seed = Math.floor(Math.random() * 2 ** 31)): Save {
  return {
    version: 5, gold: 0, bag: START.bag, chest: { goods: noGoods(), hours: 0, at: now },
    parts: { fire: START.fire, water: 0, silk: 0, heartwood: 0 },
    stock: {}, crafted: {}, seed,
    // One piece is already done, so the first visit opens with a reveal.
    slots: [[{ id: 'knife-2', q: 1, hours: 1, end: now, used: [] }], ...Array.from({ length: SLOTS - 1 }, () => [])],
    heroes: Object.fromEntries(HERO_IDS.map((h) => [h, { level: 1, weapon: null, head: null, chest: null, boots: null, trinket: null }])) as Save['heroes'],
    cleared: 0, best: {}, auto: false, speed: 1, log: [], skipped: 0, powerOverride: null,
  }
}

/** Brings an older save up to date. */
export function upgrade(old: any): Save {
  if (old.version === 2) old = addChest(old)
  if (old.version === 3) old = splitArmor(old)
  return old.version === 4 ? earthToWater(old) : old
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
export function perDay(cleared: number): Goods {
  const out = noGoods()
  for (const gain of [CHEST_START, ...STAGES.slice(0, cleared).map((x) => GAINS[x.id])]) for (const g of GOODS) out[g] += gain[g] ?? 0
  return out
}
export function chestAt(s: Save, now: number): Save['chest'] {
  const t = clock(s, now), added = Math.min(CHEST.cap - s.chest.hours, Math.max(0, t - s.chest.at) / HOUR)
  const rate = perDay(s.cleared), goods = { ...s.chest.goods }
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
export const spares = (s: Save): (Piece & { n: number })[] =>
  BLUEPRINTS.flatMap((b) => ([3, 2, 1, 0] as Quality[]).map((q) => ({ id: b.id, q, n: stockOf(s, b.id)[q] }))).filter((p) => p.n > 0)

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
/** How good armor is here. Taking less damage counts for half as much as the same share of stamina and power. */
export function armorWorth(p: Piece | null) {
  const el = p && blueprint(p.id).element
  return piecePower(p) - (el ? (ARMOR_SHARE / 2) * FOES.reduce((n, e) => n + (e.hp / FOE_HEALTH) * armorMatch(el, e.element), 0) : 0)
}
/** A hero this piece would make stronger, without costing them their weapon's element. Biggest gain first. */
export function upgradeFor(s: Save, p: Piece): HeroId | undefined {
  const slot = slotOf(p.id)
  const gain = (h: HeroId) => {
    const old = s.heroes[h][slot]
    if (slot === 'weapon') return piecePower(p) - piecePower(old)
    if (slot !== 'trinket') return armorWorth(p) - armorWorth(old)
    // Trinkets do different things, so only a better copy of the same one is clearly an upgrade.
    return !old ? 1 : old.id === p.id ? p.q - old.q : 0
  }
  return HERO_IDS.filter((h) => {
    if (slot !== 'weapon') return gain(h) > 1e-9
    const old = s.heroes[h].weapon, had = old && blueprint(old.id).element, has = blueprint(p.id).element
    return canUse(h, p.id) && gain(h) > 1e-9 && (!had || had === has)
  }).sort((a, b) => gain(b) - gain(a))[0]
}

export const canFuse = (s: Save, p: Piece) => p.q < 3 && stockOf(s, p.id)[p.q] >= FUSE
export const fuse = (s: Save, p: Piece): Save => (canFuse(s, p) ? add(add(s, p, -FUSE), { id: p.id, q: (p.q + 1) as Quality }, 1) : s)

// Crafting

export const isUnlocked = (s: Save, b: Blueprint) => { const prev = before(b); return !prev || (s.crafted[prev.id] ?? 0) >= (b.after ?? 0) }
export const hoursFor = (s: Save, b: Blueprint) => b.hours * ((s.crafted[b.id] ?? 0) >= FAST.after ? FAST.times : 1)

/** Chance of each quality. Better ingredients raise every chance above Common. */
export function odds(used: Quality[]): [number, number, number, number] {
  const a = used.length ? used.reduce<number>((n, q) => n + q, 0) / used.length : 0
  const epic = 0.01 + 0.04 * a, great = 0.04 + 0.1 * a, good = Math.min(1 - epic - great, 0.15 + 0.28 * a)
  return [Math.max(0, 1 - epic - great - good), good, great, epic]
}
export function roll(used: Quality[], r: number): Quality {
  const [, good, great, epic] = odds(used)
  return r < epic ? 3 : r < epic + great ? 2 : r < epic + great + good ? 1 : 0
}
/** The plainest spares that would do, or null if there are not enough. */
export function plainest(s: Save, b: Blueprint): Quality[] | null {
  if (!b.uses) return []
  const all = stockOf(s, b.uses.id).flatMap((n, q) => Array<Quality>(n).fill(q as Quality))
  return all.length >= b.uses.n ? all.slice(0, b.uses.n) : null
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
export function missing(s: Save, b: Blueprint): Missing[] {
  const out: Missing[] = []
  for (const r of RESOURCES) { const n = (b.cost[r] ?? 0) - s.bag[r]; if (n > 0) out.push({ what: r, n }) }
  if (b.uses) { const n = b.uses.n - totalOf(s, b.uses.id); if (n > 0) out.push({ what: blueprint(b.uses.id).name, n }) }
  for (const p of PART_IDS) { const n = (b.parts?.[p] ?? 0) - s.parts[p]; if (n > 0) out.push({ what: PARTS[p], n }) }
  return out
}
export const canCraft = (s: Save, b: Blueprint) => isUnlocked(s, b) && !missing(s, b).length

function pay(s: Save, b: Blueprint, used: Quality[], sign: 1 | -1): Save {
  const bag = { ...s.bag }, parts = { ...s.parts }
  for (const r of RESOURCES) bag[r] -= sign * (b.cost[r] ?? 0)
  for (const p of PART_IDS) parts[p] -= sign * (b.parts?.[p] ?? 0)
  return used.reduce((n, q) => add(n, { id: b.uses!.id, q }, -sign), { ...s, bag, parts })
}
export function craft(s: Save, id: string, now: number, picks?: Quality[]): Save {
  const b = blueprint(id), used = picks ?? plainest(s, b)
  if (!used || !canCraft(s, b) || used.length !== (b.uses?.n ?? 0)) return s
  if (b.uses && ([0, 1, 2, 3] as Quality[]).some((q) => used.filter((u) => u === q).length > stockOf(s, b.uses!.id)[q])) return s
  const [r, seed] = random(s.seed)
  return { ...pay(s, b, used, 1), seed, slots: place(s.slots, { id, q: roll(used, r), hours: hoursFor(s, b), used }, clock(s, now)) }
}
/** Takes back any unfinished piece, even one being worked on, for a full refund. Work still waiting moves up to fill the gap. */
export function cancel(s: Save, slot: number, end: number, now: number): Save {
  const t = clock(s, now), job = s.slots[slot].find((j) => j.end === end)
  if (!job || job.end <= t) return s
  const queue = upNext(s, now).map((x) => x.job).filter((j) => j !== job)
  const started = s.slots.map((jobs) => jobs.filter((j) => j !== job && startOf(j) <= t))
  return { ...pay(s, blueprint(job.id), job.used, -1), slots: queue.reduce((slots, j) => place(slots, j, t), started) }
}

/** Moves every finished piece into spare gear. */
export function collect(s: Save, now: number): { save: Save; got: Piece[]; unlocked: Blueprint[] } {
  const t = clock(s, now), done = s.slots.flat().filter((j) => j.end <= t).sort((a, b) => a.end - b.end)
  let next: Save = { ...s, slots: s.slots.map((jobs) => jobs.filter((j) => j.end > t)), crafted: { ...s.crafted } }
  for (const j of done) { next = add(next, j, 1); next.crafted[j.id] = (next.crafted[j.id] ?? 0) + 1 }
  return { save: next, got: done.map(({ id, q }) => ({ id, q })), unlocked: BLUEPRINTS.filter((b) => !isUnlocked(s, b) && isUnlocked(next, b)) }
}

// Heroes and fights

export const levelUp = (s: Save, h: HeroId): Save =>
  s.gold < LEVEL.gold ? s : { ...s, gold: s.gold - LEVEL.gold, heroes: { ...s.heroes, [h]: { ...s.heroes[h], level: s.heroes[h].level + 1 } } }

/** 1 is a brand new hero, the same scale the fight tests use. */
export function heroPower(s: Save, h: HeroId) {
  if (s.powerOverride) return s.powerOverride
  const mine = s.heroes[h]
  return (1 + (mine.level - 1) * LEVEL.power) * SLOT_NAMES.reduce((n, slot) => n + piecePower(mine[slot]), 1)
}
export const teamPower = (s: Save) => HERO_IDS.reduce((n, h) => n + heroPower(s, h), 0) / HERO_IDS.length
export const elementOf = (p: Piece | null) => (p ? blueprint(p.id).element : null)
/** The element of each armor piece that has one. */
export const armorElements = (s: Save, h: HeroId) => ARMOR_SLOTS.flatMap((slot) => elementOf(s.heroes[h][slot]) ?? [])
export const teamSetup = (s: Save) =>
  Object.fromEntries(HERO_IDS.map((h) => [h, { power: heroPower(s, h), weapon: elementOf(s.heroes[h].weapon), armor: armorElements(s, h), trinket: trinketOf(s.heroes[h].trinket) }])) as Record<HeroId, HeroSetup>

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

export type Goal = { text: string; go: 'chest' | 'forge' | 'fuse' | 'heroes' | 'battle'; hero?: HeroId; line?: GearType }
/** The one thing most worth doing next. Also used as the suggestion after a loss. */
export function nextGoal(s: Save, now: number, stageIndex: number, afterLoss = false): Goal {
  const stage = STAGES[stageIndex], foe = stage.enemies.at(-1)!, want = beatenBy(foe.element)
  const done = ready(s, now).reduce((a, b) => a + b, 0)
  if (done) return { text: done === 1 ? 'A piece is finished. See how it turned out.' : `${done} pieces are finished. See how they turned out.`, go: 'forge' }
  const { hours } = chestAt(s, now)
  if (hours >= CHEST.cap) return { text: 'Your chest is full. Collect it to start it filling again.', go: 'chest' }

  // The right element first, then plain power.
  // Only attackers who rely on their weapon for an element.
  const lacking = HERO_IDS.filter((h) => HEROES[h].role === 'Attacker' && !HEROES[h].element && elementOf(s.heroes[h].weapon) !== want)
  for (const h of lacking) {
    const p = spares(s).find((x) => canUse(h, x.id) && elementOf(x) === want)
    if (p) return { text: `Give ${HEROES[h].name} your ${pieceName(p)}. ${foe.name} is weak to ${want}.`, go: 'heroes', hero: h }
  }
  for (const p of spares(s)) { const h = upgradeFor(s, p); if (h) return { text: `${HEROES[h].name} could use your ${pieceName(p)}.`, go: 'heroes', hero: h } }
  if (s.gold >= LEVEL.gold) return { text: 'You have gold to level up a hero.', go: 'heroes' }
  if (spares(s).some((p) => canFuse(s, p))) return { text: 'Three of a kind can fuse into something better.', go: 'fuse' }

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
