// Chapter 1 data. Numbers come from the design doc; balance/e14.mjs is the reference, except that
// the elements were retuned for three elements and Zoe's own Fire, and stages 2 to 5 were made 1.3 to 1.6 times tougher
// once gear had real stats, so each one needs gear that suits it.
export const ELEMENTS = ['Fire', 'Water', 'Nature'] as const
export type Element = (typeof ELEMENTS)[number]

/** Each element deals double damage to the one it maps to. */
export const BEATS: Record<Element, Element> = { Water: 'Fire', Fire: 'Nature', Nature: 'Water' }
/** What each armor piece adds to, or takes off, a hit. Three pieces make a full set, so half in total. */
export const ARMOR_SHARE = 1 / 6
/** Armor resists the element its own element beats, and is weak to the one that beats it. */
export const armorMatch = (piece: Element, attack: Element) => (BEATS[piece] === attack ? -1 : BEATS[attack] === piece ? 1 : 0)
/** Damage taken from an element. Pieces add up, so mixed sets cancel out and nobody becomes immune. */
export const damageTaken = (pieces: Element[], attack: Element | null) =>
  attack ? 1 + ARMOR_SHARE * pieces.reduce((n, p) => n + armorMatch(p, attack), 0) : 1
export const beatenBy = (e: Element) => ELEMENTS.find((x) => BEATS[x] === e)!

export const HERO_IDS = ['beorn', 'troy', 'revere', 'zoe'] as const // also the defending order, front to back
export type HeroId = (typeof HERO_IDS)[number]
export type WeaponType = 'sword' | 'staff' | 'knife'

export type SkillId =
  | 'strike' | 'riposte' | 'protect' | 'restore' | 'rejuvenate' | 'meteor' | 'apocalypse' | 'doubleTap' | 'coldCuts'
export type Skill = { id: SkillId; name: string; cooldown: number; short: string; text: string; target?: 'ally' | 'enemy'
  /** Whether it deals damage, so its element matters. */
  hurts?: boolean
}

const strike: Skill = { id: 'strike', name: 'Strike', cooldown: 0, short: '100% damage', text: 'Deals 100% to the defender.', hurts: true }

export type Hero = {
  id: HeroId; name: string; role: string; weapon: WeaponType
  /** Element of the second and third skills. Without one, they use the weapon's element. */
  element: Element | null
  hp: number; def: number; pow: number; spd: number
  /** Chance for each hit to deal double damage. */
  crit: number
  skills: Skill[]; passive: { name: string; text: string }
}

export const HEROES: Record<HeroId, Hero> = {
  beorn: {
    id: 'beorn', name: 'Beorn', role: 'Tank', weapon: 'sword', element: null, hp: 1200, def: 60, pow: 80, spd: 90, crit: 0.05,
    skills: [
      strike,
      { id: 'riposte', name: 'Riposte', cooldown: 3, short: 'Halve a hit, strike back', text: 'Halves the next hit he takes, then counterattacks for 200%.', hurts: true },
      { id: 'protect', name: 'Stay Behind Me', cooldown: 4, short: 'Shield all allies', text: 'Takes half the damage dealt to allies until his next turn.' },
    ],
    passive: { name: 'Reinforce', text: 'Takes 20% less damage while he is the defender.' },
  },
  troy: {
    id: 'troy', name: 'Troy', role: 'Support', weapon: 'staff', element: null, hp: 800, def: 30, pow: 90, spd: 100, crit: 0.05,
    skills: [
      { ...strike, short: 'Hit, small heal' },
      { id: 'restore', name: 'Restore', cooldown: 2, short: 'Big heal, one ally', text: 'Heals one ally for 200%.', target: 'ally' },
      { id: 'rejuvenate', name: 'Rejuvenate', cooldown: 4, short: 'Heal everyone', text: 'Heals all allies for 75%, then 35% on each of their next two turns.' },
    ],
    passive: { name: 'Light Touch', text: 'Strike also heals the most injured ally for 35%.' },
  },
  revere: {
    id: 'revere', name: 'Revere', role: 'Attacker', weapon: 'knife', element: null, hp: 700, def: 20, pow: 110, spd: 115, crit: 0.2,
    skills: [
      strike,
      { id: 'doubleTap', name: 'Double Tap', cooldown: 2, short: 'Two 100% hits', text: 'Hits the defender twice for 100% each.', hurts: true },
      { id: 'coldCuts', name: 'Cold Cuts', cooldown: 4, short: 'Any enemy, 2x if seared', text: 'Deals 150% to any enemy, or 300% if it has a debuff. Ignores the defender.', hurts: true, target: 'enemy' },
    ],
    passive: { name: 'Lucky Seven', text: 'Every seventh hit is a crit.' },
  },
  zoe: {
    id: 'zoe', name: 'Zoe', role: 'Attacker', weapon: 'staff', element: 'Fire', hp: 650, def: 20, pow: 120, spd: 95, crit: 0.1,
    skills: [
      strike,
      { id: 'meteor', name: 'Meteor', cooldown: 3, short: 'Hit all, apply Sear', text: 'Deals 75% to all enemies and applies Sear: 25% on each of their next three turns.', hurts: true },
      { id: 'apocalypse', name: 'Apocalypse', cooldown: 6, short: 'Charge, then 500%', text: 'Charges this turn, then deals 500% to the defender on her next.', hurts: true },
    ],
    passive: { name: 'Catastrophe', text: 'Her hits deal 15% more to enemies with Sear.' },
  },
}

/** A hero's stats. `rating` is what levels multiply stamina and attack by, starting at 1. Gear adds on top. */
export const statsAt = (id: HeroId, rating: number, gear: { hp?: number; pow?: number; def?: number; spd?: number; crit?: number } = {}) => {
  const { hp, def, pow, spd, crit } = HEROES[id], { hp: moreHp = 0, pow: morePow = 0, def: moreDef = 0, spd: moreSpd = 0, crit: moreCrit = 0 } = gear
  return { max: hp * rating + moreHp, pow: pow * rating + morePow, def: def + moreDef, spd: spd + moreSpd, crit: crit + moreCrit / 100 }
}

/** The first skill always follows the weapon. The others follow the hero, or the weapon if the hero has no element. */
export const skillElement = (skill: SkillId, own: Element | null, weapon: Element | null) => (skill === 'strike' ? weapon : own ?? weapon)

/** One step of an enemy's repeating pattern. `fresh` replaces `mult` while the enemy is at full health. */
export type EnemyAct = { do: 'strike' | 'back' | 'wilt' | 'heal' | 'aim' | 'wallop'; mult: number; fresh?: number }
export type EnemySpec = {
  id: string; name: string; art: string; size?: number
  hp: number; def: number; pow: number; spd: number; element: Element; acts: EnemyAct[]
}
export type Stage = {
  id: string; label: string; name: string; tip: string
  /** Defender first. */
  enemies: EnemySpec[]
  /** Enemy damage multiplies by (1 + growth) each round after `calm` rounds. */
  enrage: { calm: number; growth: number }
  boss?: boolean
}

const beeActs: EnemyAct[] = [{ do: 'strike', mult: 2, fresh: 3 }, { do: 'strike', mult: 1 }]
const oozeActs: EnemyAct[] = [{ do: 'strike', mult: 1 }, { do: 'heal', mult: 1.5 }]

export const STAGES: Stage[] = [
  {
    id: '1', label: 'Stage 1', name: 'Ooze Hollow', tip: 'Fire is strong against everything here.',
    enemies: [
      { id: 'ooze', name: 'Green Ooze', art: 'ooze', hp: 1700, def: 20, pow: 115, spd: 80, element: 'Nature', acts: oozeActs },
      { id: 'bee', name: 'Bumbling Bee', art: 'bee', hp: 890, def: 10, pow: 120, spd: 105, element: 'Nature', acts: beeActs },
    ],
    enrage: { calm: 1, growth: 3 },
  },
  {
    id: '2', label: 'Stage 2', name: 'Bee Crossing', tip: 'Bees hit hardest at full health. Fire weapons and armor help most here.',
    enemies: [
      { id: 'ooze', name: 'Green Ooze', art: 'ooze', hp: 1660, def: 20, pow: 160, spd: 80, element: 'Water', acts: oozeActs },
      { id: 'bee1', name: 'Bumbling Bee', art: 'bee', hp: 720, def: 10, pow: 175, spd: 105, element: 'Nature', acts: beeActs },
      { id: 'bee2', name: 'Bumbling Bee', art: 'bee', hp: 720, def: 10, pow: 175, spd: 105, element: 'Nature', acts: beeActs },
    ],
    enrage: { calm: 1, growth: 3 },
  },
  {
    id: '3', label: 'Stage 3', name: 'Webbed Path', tip: 'The spider hits your back row, three times as hard until it is hurt. Water weapons are strong against it.',
    enemies: [
      { id: 'mush', name: 'Minimush', art: 'minimush', hp: 2030, def: 30, pow: 210, spd: 85, element: 'Nature', acts: [{ do: 'wilt', mult: 1 }, { do: 'strike', mult: 1 }] },
      { id: 'spider', name: 'Scary Spider', art: 'spider', hp: 1950, def: 15, pow: 250, spd: 95, element: 'Fire', acts: [{ do: 'back', mult: 1, fresh: 3 }] },
    ],
    enrage: { calm: 1, growth: 3 },
  },
  {
    id: '4', label: 'Stage 4', name: 'Sapling Grove', tip: 'They hit hard, so win quickly. Silk armor helps your attackers act sooner.',
    enemies: [
      { id: 'scout', name: 'Elf Scout', art: 'scout', hp: 1710, def: 15, pow: 230, spd: 100, element: 'Fire', acts: [{ do: 'strike', mult: 1 }, { do: 'strike', mult: 2 }] },
      { id: 'sapling', name: 'Little Oak', art: 'oak', size: 0.7, hp: 4470, def: 20, pow: 240, spd: 80, element: 'Nature', acts: [{ do: 'strike', mult: 1 }, { do: 'strike', mult: 1 }, { do: 'aim', mult: 0 }, { do: 'wallop', mult: 2.5 }] },
    ],
    enrage: { calm: 0.5, growth: 3 },
  },
  {
    id: 'oak', label: 'Boss', name: 'Loathing Oak', tip: 'Fire is strong against it. When it marks a hero for Tree Wallop, shield them with Beorn.', boss: true,
    enemies: [
      { id: 'oak', name: 'Loathing Oak', art: 'oak', size: 1.25, hp: 18000, def: 30, pow: 220, spd: 80, element: 'Nature', acts: [{ do: 'strike', mult: 1.5 }, { do: 'strike', mult: 1.5 }, { do: 'aim', mult: 1 }, { do: 'wallop', mult: 3.5 }] },
    ],
    enrage: { calm: 4, growth: 1 },
  },
]
