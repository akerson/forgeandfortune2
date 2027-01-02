// What can be crafted, and what it is made from. Every number here is a placeholder to tune by playing.
import { HEROES, type Element, type HeroId, type WeaponType } from './content'

export const RESOURCES = ['iron', 'wood', 'cloth'] as const
export type Resource = (typeof RESOURCES)[number]
export type Bag = Record<Resource, number>

export const PARTS = { fire: 'Fire crystal', water: 'Water crystal', silk: 'Spider silk', heartwood: 'Heartwood' } as const
export type Part = keyof typeof PARTS
export const PART_IDS = Object.keys(PARTS) as Part[]
export type Parts = Partial<Record<Part, number>>

/** Everything the chest can hold. */
export const GOODS = ['gold', ...RESOURCES, ...PART_IDS] as const
export type Good = (typeof GOODS)[number]
export type Goods = Record<Good, number>
/** What the chest gains in a day before any stage is beaten, then what beating each stage adds to that. */
export const CHEST_START: Partial<Goods> = { gold: 150, iron: 96, wood: 96, cloth: 96 }
export const GAINS: Record<string, Partial<Goods>> = {
  '1': { gold: 25, fire: 4 },
  '2': { gold: 25, fire: 2, water: 2 },
  '3': { gold: 25, silk: 4 },
  '4': { gold: 25, heartwood: 2 },
  oak: { gold: 50, iron: 24, wood: 24, cloth: 24, fire: 2, water: 1, silk: 1, heartwood: 1 },
}

export const QUALITIES = ['Common', 'Good', 'Great', 'Epic'] as const
export type Quality = 0 | 1 | 2 | 3
/** Quality multiplies what a piece adds. Kept small, so the right material still beats a better copy of the wrong one. */
export const QUALITY_TIMES = [1, 1.15, 1.35, 1.6]

/** What gear can add to a hero. Crit is in percentage points. */
export const STATS = ['hp', 'pow', 'def', 'spd', 'crit'] as const
export type Stat = (typeof STATS)[number]
export type Stats = Partial<Record<Stat, number>>
export const STAT_NAMES: Record<Stat, string> = { hp: 'Stamina', pow: 'Attack', def: 'Defense', spd: 'Speed', crit: 'Crit' }

export const ARMOR_SLOTS = ['head', 'chest', 'boots'] as const
export type ArmorSlot = (typeof ARMOR_SLOTS)[number]
export const SLOT_NAMES = ['weapon', ...ARMOR_SLOTS, 'trinket'] as const
export type Slot = (typeof SLOT_NAMES)[number]
export type GearType = WeaponType | ArmorSlot | 'trinket'
export const LINES: GearType[] = ['knife', 'staff', 'sword', ...ARMOR_SLOTS, 'trinket']

/** Healing each turn, a head start on the first turn, or stronger second and third skills. */
export type Trinket = { kind: 'mend' | 'swift' | 'focus'; amount: number }
export type Blueprint = {
  id: string; type: GearType; name: string; element: Element | null
  stats: Stats; hours: number; cost: Partial<Bag>
  /** Earlier pieces used up as ingredients. */
  uses?: { id: string; n: number }
  parts?: Parts
  /** How many of the piece before it unlock this one. That is the last one in the line unless `from` names another. */
  after?: number
  from?: string
  /** What a Common trinket does. Quality multiplies it, like stats. */
  trinket?: Trinket
}

// Each material has a character. Fire hits hard, Water protects (its knife is quick instead), Silk is quick with crits,
// Bark is tough but slow, and Inferno hits hardest but slows its hero down.
const weapons = (type: WeaponType, plain: string, noun: string, main: Resource, side: Resource, [basic, fire, water, inferno]: Stats[]): Blueprint[] => [
  { id: `${type}-1`, type, name: `${plain} ${noun}`, element: null, stats: basic, hours: 1 / 30, cost: { [main]: 8, [side]: 4 } },
  { id: `${type}-2`, type, name: `Fire ${noun}`, element: 'Fire', stats: fire, hours: 1, cost: { [main]: 8 }, uses: { id: `${type}-1`, n: 2 }, parts: { fire: 1 }, after: 3 },
  { id: `${type}-3`, type, name: `Water ${noun}`, element: 'Water', stats: water, hours: 1, cost: { [main]: 8 }, uses: { id: `${type}-1`, n: 2 }, parts: { water: 1 }, after: 2 },
  { id: `${type}-4`, type, name: `Inferno ${noun}`, element: 'Fire', stats: inferno, hours: 5, cost: { [main]: 20, [side]: 10 }, uses: { id: `${type}-2`, n: 2 }, parts: { heartwood: 1 }, after: 1 },
]
const armor = (type: ArmorSlot, noun: string, [padded, fire, water, silk, bark]: Stats[]): Blueprint[] => [
  { id: `${type}-1`, type, name: `Padded ${noun}`, element: null, stats: padded, hours: 1 / 60, cost: { cloth: 4 } },
  { id: `${type}-2`, type, name: `Fire ${noun}`, element: 'Fire', stats: fire, hours: 0.5, cost: { cloth: 4 }, uses: { id: `${type}-1`, n: 1 }, parts: { fire: 1 }, from: `${type}-1`, after: 2 },
  { id: `${type}-3`, type, name: `Water ${noun}`, element: 'Water', stats: water, hours: 0.5, cost: { cloth: 4 }, uses: { id: `${type}-1`, n: 1 }, parts: { water: 1 }, from: `${type}-1`, after: 2 },
  { id: `${type}-4`, type, name: `Silk ${noun}`, element: null, stats: silk, hours: 2 / 3, cost: { cloth: 4 }, uses: { id: `${type}-1`, n: 1 }, parts: { silk: 1 }, from: `${type}-1`, after: 2 },
  { id: `${type}-5`, type, name: `Bark ${noun}`, element: null, stats: bark, hours: 5 / 3, cost: { cloth: 5, wood: 4 }, uses: { id: `${type}-4`, n: 1 }, parts: { heartwood: 1 }, from: `${type}-4`, after: 1 },
]
export const BLUEPRINTS: Blueprint[] = [
  ...weapons('knife', 'Iron', 'Knife', 'iron', 'wood', [{ pow: 6, crit: 2 }, { pow: 14, crit: 6 }, { pow: 10, spd: 7 }, { pow: 30, crit: 8, spd: -6 }]),
  ...weapons('staff', 'Wooden', 'Staff', 'wood', 'cloth', [{ pow: 5, hp: 10 }, { pow: 16, crit: 3 }, { pow: 9, hp: 60 }, { pow: 30, crit: 5, spd: -6 }]),
  ...weapons('sword', 'Iron', 'Sword', 'iron', 'wood', [{ pow: 4, def: 3 }, { pow: 14, def: 3 }, { pow: 6, def: 12 }, { pow: 26, def: 5, spd: -6 }]),
  ...armor('head', 'Cap', [{ hp: 15 }, { pow: 7, hp: 10 }, { hp: 45, def: 6 }, { spd: 5, crit: 3 }, { hp: 130, def: 24, spd: -3 }]),
  ...armor('chest', 'Vest', [{ hp: 25 }, { pow: 8, hp: 20 }, { hp: 65, def: 6 }, { spd: 5, crit: 4 }, { hp: 180, def: 30, spd: -4 }]),
  ...armor('boots', 'Boots', [{ hp: 10 }, { pow: 6, crit: 3 }, { hp: 30, def: 6 }, { spd: 8 }, { hp: 100, def: 20, spd: -3 }]),
  { id: 'trinket-1', type: 'trinket', name: 'Mending Charm', element: null, stats: {}, hours: 1, cost: { iron: 10, wood: 10 }, trinket: { kind: 'mend', amount: 0.03 } },
  { id: 'trinket-2', type: 'trinket', name: 'Swift Charm', element: null, stats: {}, hours: 1, cost: { iron: 10, wood: 10 }, parts: { water: 1 }, trinket: { kind: 'swift', amount: 0.3 }, from: 'trinket-1', after: 1 },
  { id: 'trinket-3', type: 'trinket', name: 'Focus Charm', element: null, stats: {}, hours: 1, cost: { iron: 10, wood: 10 }, parts: { fire: 1 }, trinket: { kind: 'focus', amount: 0.08 }, from: 'trinket-1', after: 1 },
]
const BY_ID = new Map(BLUEPRINTS.map((b) => [b.id, b]))
export const blueprint = (id: string) => BY_ID.get(id)!
export const lineOf = (t: GearType) => BLUEPRINTS.filter((b) => b.type === t)
export const before = (b: Blueprint) => { if (b.from) return blueprint(b.from); const line = lineOf(b.type); return line[line.indexOf(b) - 1] as Blueprint | undefined }

export type Piece = { id: string; q: Quality }
export const pieceName = (p: Piece) => `${p.q ? `${QUALITIES[p.q]} ` : ''}${blueprint(p.id).name}`
/** What a piece adds. `times` is the workshop's bonus. Neither that nor quality makes a downside any worse. */
export function pieceStats(p: Piece | null, times = 1): Stats {
  const out: Stats = {}
  if (p) for (const k of STATS) { const n = blueprint(p.id).stats[k]; if (n) out[k] = n < 0 ? n : Math.round(n * QUALITY_TIMES[p.q] * times) }
  return out
}
export function sumStats(pieces: (Piece | null)[], times: (p: Piece) => number = () => 1): Stats {
  const out: Stats = {}
  for (const p of pieces) { const add = pieceStats(p, p ? times(p) : 1); for (const k of STATS) if (add[k]) out[k] = (out[k] ?? 0) + add[k]! }
  return out
}
export const trinketOf = (p: Piece | null, times = 1): Trinket | null => {
  const t = p && blueprint(p.id).trinket
  return t ? { kind: t.kind, amount: t.amount * QUALITY_TIMES[p.q] * times } : null
}
export const slotOf = (id: string): Slot => { const t = blueprint(id).type; return t === 'knife' || t === 'staff' || t === 'sword' ? 'weapon' : t }
export const canUse = (h: HeroId, id: string) => slotOf(id) !== 'weapon' || blueprint(id).type === HEROES[h].weapon
export const plural = (name: string) => (name.endsWith('s') ? name : `${name}s`)

/** Half of what went into a piece, counting its ingredients. A part is worth 10 gold. */
const worth = (id: string): number => {
  const b = blueprint(id)
  return RESOURCES.reduce((n, r) => n + (b.cost[r] ?? 0) / 2, 0) + PART_IDS.reduce((n, p) => n + (b.parts?.[p] ?? 0) * 10, 0) + (b.uses ? b.uses.n * worth(b.uses.id) : 0)
}
const QUALITY_PRICE = [1, 1.5, 2, 4]
export const priceOf = (p: Piece) => Math.max(1, Math.round(worth(p.id) * QUALITY_PRICE[p.q]))
