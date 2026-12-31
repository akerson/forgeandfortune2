// What can be crafted, and what it is made from. Every number here is a placeholder to tune by playing.
import type { Element, HeroId, WeaponType } from './content'
import { HEROES } from './content'

export const RESOURCES = ['iron', 'wood', 'cloth'] as const
export type Resource = (typeof RESOURCES)[number]
export type Bag = Record<Resource, number>

export const PARTS = { fire: 'Fire crystal', earth: 'Earth crystal', silk: 'Spider silk', heartwood: 'Heartwood' } as const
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
  '2': { gold: 25, fire: 2, earth: 2 },
  '3': { gold: 25, silk: 4 },
  '4': { gold: 25, heartwood: 2 },
  oak: { gold: 50, iron: 24, wood: 24, cloth: 24, fire: 2, earth: 1, silk: 1, heartwood: 1 },
}

export const QUALITIES = ['Common', 'Good', 'Great', 'Epic'] as const
export type Quality = 0 | 1 | 2 | 3
/** Quality multiplies the power a piece gives. */
export const QUALITY_POWER = [1, 1.3, 1.7, 2.3]

export type GearType = WeaponType | 'armor'
export const LINES: GearType[] = ['knife', 'staff', 'sword', 'armor']
export type Blueprint = {
  id: string; type: GearType; name: string; element: Element | null
  power: number; hours: number; cost: Partial<Bag>
  /** Earlier pieces used up as ingredients. */
  uses?: { id: string; n: number }
  parts?: Parts
  /** How many of the piece before it in the line unlock this one. */
  after?: number
}

const weapons = (type: WeaponType, plain: string, noun: string, main: Resource, side: Resource): Blueprint[] => [
  { id: `${type}-1`, type, name: `${plain} ${noun}`, element: null, power: 0.04, hours: 1 / 30, cost: { [main]: 8, [side]: 4 } },
  { id: `${type}-2`, type, name: `Fire ${noun}`, element: 'Fire', power: 0.1, hours: 1, cost: { [main]: 8 }, uses: { id: `${type}-1`, n: 2 }, parts: { fire: 1 }, after: 3 },
  { id: `${type}-3`, type, name: `Earth ${noun}`, element: 'Earth', power: 0.1, hours: 1, cost: { [main]: 8 }, uses: { id: `${type}-1`, n: 2 }, parts: { earth: 1 }, after: 2 },
  { id: `${type}-4`, type, name: `Inferno ${noun}`, element: 'Fire', power: 0.18, hours: 5, cost: { [main]: 20, [side]: 10 }, uses: { id: `${type}-2`, n: 2 }, parts: { heartwood: 1 }, after: 1 },
]
export const BLUEPRINTS: Blueprint[] = [
  ...weapons('knife', 'Iron', 'Knife', 'iron', 'wood'),
  ...weapons('staff', 'Wooden', 'Staff', 'wood', 'cloth'),
  ...weapons('sword', 'Iron', 'Sword', 'iron', 'wood'),
  { id: 'armor-1', type: 'armor', name: 'Padded Armor', element: null, power: 0.03, hours: 1 / 30, cost: { cloth: 8, iron: 2 } },
  { id: 'armor-2', type: 'armor', name: 'Silk Armor', element: null, power: 0.08, hours: 2, cost: { cloth: 10 }, uses: { id: 'armor-1', n: 2 }, parts: { silk: 1 }, after: 3 },
  { id: 'armor-3', type: 'armor', name: 'Bark Armor', element: null, power: 0.14, hours: 5, cost: { cloth: 15, wood: 10 }, uses: { id: 'armor-2', n: 2 }, parts: { heartwood: 1 }, after: 2 },
]
const BY_ID = new Map(BLUEPRINTS.map((b) => [b.id, b]))
export const blueprint = (id: string) => BY_ID.get(id)!
export const lineOf = (t: GearType) => BLUEPRINTS.filter((b) => b.type === t)
export const before = (b: Blueprint) => { const line = lineOf(b.type); return line[line.indexOf(b) - 1] as Blueprint | undefined }

export type Piece = { id: string; q: Quality }
export const pieceName = (p: Piece) => `${p.q ? `${QUALITIES[p.q]} ` : ''}${blueprint(p.id).name}`
export const piecePower = (p: Piece | null) => (p ? blueprint(p.id).power * QUALITY_POWER[p.q] : 0)
export const canUse = (h: HeroId, id: string) => { const t = blueprint(id).type; return t === 'armor' || t === HEROES[h].weapon }
