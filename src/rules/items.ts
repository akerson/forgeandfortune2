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
/** Quality multiplies the power a piece gives. */
export const QUALITY_POWER = [1, 1.3, 1.7, 2.3]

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
  power: number; hours: number; cost: Partial<Bag>
  /** Earlier pieces used up as ingredients. */
  uses?: { id: string; n: number }
  parts?: Parts
  /** How many of the piece before it unlock this one. That is the last one in the line unless `from` names another. */
  after?: number
  from?: string
  /** What a Common trinket does. Quality multiplies it, like power. */
  trinket?: Trinket
}

const weapons = (type: WeaponType, plain: string, noun: string, main: Resource, side: Resource): Blueprint[] => [
  { id: `${type}-1`, type, name: `${plain} ${noun}`, element: null, power: 0.04, hours: 1 / 30, cost: { [main]: 8, [side]: 4 } },
  { id: `${type}-2`, type, name: `Fire ${noun}`, element: 'Fire', power: 0.1, hours: 1, cost: { [main]: 8 }, uses: { id: `${type}-1`, n: 2 }, parts: { fire: 1 }, after: 3 },
  { id: `${type}-3`, type, name: `Water ${noun}`, element: 'Water', power: 0.1, hours: 1, cost: { [main]: 8 }, uses: { id: `${type}-1`, n: 2 }, parts: { water: 1 }, after: 2 },
  { id: `${type}-4`, type, name: `Inferno ${noun}`, element: 'Fire', power: 0.18, hours: 5, cost: { [main]: 20, [side]: 10 }, uses: { id: `${type}-2`, n: 2 }, parts: { heartwood: 1 }, after: 1 },
]
/** Each piece is a third of a set, so a full set matches what one suit of armor used to give. */
const armor = (type: ArmorSlot, noun: string): Blueprint[] => [
  { id: `${type}-1`, type, name: `Padded ${noun}`, element: null, power: 0.01, hours: 1 / 60, cost: { cloth: 4 } },
  { id: `${type}-2`, type, name: `Fire ${noun}`, element: 'Fire', power: 0.02, hours: 0.5, cost: { cloth: 4 }, uses: { id: `${type}-1`, n: 1 }, parts: { fire: 1 }, from: `${type}-1`, after: 2 },
  { id: `${type}-3`, type, name: `Water ${noun}`, element: 'Water', power: 0.02, hours: 0.5, cost: { cloth: 4 }, uses: { id: `${type}-1`, n: 1 }, parts: { water: 1 }, from: `${type}-1`, after: 2 },
  { id: `${type}-4`, type, name: `Silk ${noun}`, element: null, power: 0.08 / 3, hours: 2 / 3, cost: { cloth: 4 }, uses: { id: `${type}-1`, n: 1 }, parts: { silk: 1 }, from: `${type}-1`, after: 2 },
  { id: `${type}-5`, type, name: `Bark ${noun}`, element: null, power: 0.14 / 3, hours: 5 / 3, cost: { cloth: 5, wood: 4 }, uses: { id: `${type}-4`, n: 1 }, parts: { heartwood: 1 }, from: `${type}-4`, after: 1 },
]
export const BLUEPRINTS: Blueprint[] = [
  ...weapons('knife', 'Iron', 'Knife', 'iron', 'wood'),
  ...weapons('staff', 'Wooden', 'Staff', 'wood', 'cloth'),
  ...weapons('sword', 'Iron', 'Sword', 'iron', 'wood'),
  ...armor('head', 'Cap'),
  ...armor('chest', 'Vest'),
  ...armor('boots', 'Boots'),
  { id: 'trinket-1', type: 'trinket', name: 'Mending Charm', element: null, power: 0, hours: 1, cost: { iron: 10, wood: 10 }, trinket: { kind: 'mend', amount: 0.03 } },
  { id: 'trinket-2', type: 'trinket', name: 'Swift Charm', element: null, power: 0, hours: 1, cost: { iron: 10, wood: 10 }, parts: { water: 1 }, trinket: { kind: 'swift', amount: 0.3 }, from: 'trinket-1', after: 1 },
  { id: 'trinket-3', type: 'trinket', name: 'Focus Charm', element: null, power: 0, hours: 1, cost: { iron: 10, wood: 10 }, parts: { fire: 1 }, trinket: { kind: 'focus', amount: 0.08 }, from: 'trinket-1', after: 1 },
]
const BY_ID = new Map(BLUEPRINTS.map((b) => [b.id, b]))
export const blueprint = (id: string) => BY_ID.get(id)!
export const lineOf = (t: GearType) => BLUEPRINTS.filter((b) => b.type === t)
export const before = (b: Blueprint) => { if (b.from) return blueprint(b.from); const line = lineOf(b.type); return line[line.indexOf(b) - 1] as Blueprint | undefined }

export type Piece = { id: string; q: Quality }
export const pieceName = (p: Piece) => `${p.q ? `${QUALITIES[p.q]} ` : ''}${blueprint(p.id).name}`
export const piecePower = (p: Piece | null) => (p ? blueprint(p.id).power * QUALITY_POWER[p.q] : 0)
export const trinketOf = (p: Piece | null): Trinket | null => {
  const t = p && blueprint(p.id).trinket
  return t ? { kind: t.kind, amount: t.amount * QUALITY_POWER[p.q] } : null
}
export const slotOf = (id: string): Slot => { const t = blueprint(id).type; return t === 'knife' || t === 'staff' || t === 'sword' ? 'weapon' : t }
export const canUse = (h: HeroId, id: string) => slotOf(id) !== 'weapon' || blueprint(id).type === HEROES[h].weapon
export const plural = (name: string) => (name.endsWith('s') ? name : `${name}s`)
