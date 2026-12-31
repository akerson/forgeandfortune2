// Chapter 1 data. Numbers come from the design doc; balance/e14.mjs is the reference.
export const ELEMENTS = ['Fire', 'Water', 'Nature', 'Earth'] as const
export type Element = (typeof ELEMENTS)[number]

/** Each element deals double damage to the one it maps to. */
export const BEATS: Record<Element, Element> = { Water: 'Fire', Fire: 'Nature', Nature: 'Earth', Earth: 'Water' }
export const beatenBy = (e: Element) => ELEMENTS.find((x) => BEATS[x] === e)!

export const HERO_IDS = ['beorn', 'troy', 'revere', 'zoe'] as const // also the defending order, front to back
export type HeroId = (typeof HERO_IDS)[number]
export type WeaponType = 'sword' | 'staff' | 'knife'

export type SkillId =
  | 'strike' | 'riposte' | 'protect' | 'restore' | 'rejuvenate' | 'meteor' | 'apocalypse' | 'doubleTap' | 'coldCuts'
export type Skill = { id: SkillId; name: string; cooldown: number; short: string; text: string; target?: 'ally' | 'enemy' }

const strike: Skill = { id: 'strike', name: 'Strike', cooldown: 0, short: '100% damage', text: 'Deals 100% to the defender.' }

export type Hero = {
  id: HeroId; name: string; role: string; weapon: WeaponType
  hp: number; def: number; pow: number; spd: number
  /** Chance for each hit to deal double damage. */
  crit: number
  skills: Skill[]; passive: { name: string; text: string }
}

export const HEROES: Record<HeroId, Hero> = {
  beorn: {
    id: 'beorn', name: 'Beorn', role: 'Tank', weapon: 'sword', hp: 1200, def: 60, pow: 80, spd: 90, crit: 0.05,
    skills: [
      strike,
      { id: 'riposte', name: 'Riposte', cooldown: 3, short: 'Halve a hit, strike back', text: 'Halves the next hit he takes, then counterattacks for 200%.' },
      { id: 'protect', name: 'Stay Behind Me', cooldown: 4, short: 'Shield all allies', text: 'Takes half the damage dealt to allies until his next turn.' },
    ],
    passive: { name: 'Reinforce', text: 'Takes 20% less damage while he is the defender.' },
  },
  troy: {
    id: 'troy', name: 'Troy', role: 'Support', weapon: 'staff', hp: 800, def: 30, pow: 90, spd: 100, crit: 0.05,
    skills: [
      { ...strike, short: 'Hit, small heal' },
      { id: 'restore', name: 'Restore', cooldown: 2, short: 'Big heal, one ally', text: 'Heals one ally for 200%.', target: 'ally' },
      { id: 'rejuvenate', name: 'Rejuvenate', cooldown: 4, short: 'Heal everyone', text: 'Heals all allies for 75%, then 35% on each of their next two turns.' },
    ],
    passive: { name: 'Light Touch', text: 'Strike also heals the most injured ally for 35%.' },
  },
  revere: {
    id: 'revere', name: 'Revere', role: 'Attacker', weapon: 'knife', hp: 700, def: 20, pow: 110, spd: 115, crit: 0.2,
    skills: [
      strike,
      { id: 'doubleTap', name: 'Double Tap', cooldown: 2, short: 'Two 100% hits', text: 'Hits the defender twice for 100% each.' },
      { id: 'coldCuts', name: 'Cold Cuts', cooldown: 4, short: 'Any enemy, 2x if seared', text: 'Deals 150% to any enemy, or 300% if it has a debuff. Ignores the defender.', target: 'enemy' },
    ],
    passive: { name: 'Lucky Seven', text: 'Every seventh hit is a crit.' },
  },
  zoe: {
    id: 'zoe', name: 'Zoe', role: 'Attacker', weapon: 'staff', hp: 650, def: 20, pow: 120, spd: 95, crit: 0.1,
    skills: [
      strike,
      { id: 'meteor', name: 'Meteor', cooldown: 3, short: 'Hit all, apply Sear', text: 'Deals 75% to all enemies and applies Sear: 25% on each of their next three turns.' },
      { id: 'apocalypse', name: 'Apocalypse', cooldown: 6, short: 'Charge, then 500%', text: 'Charges this turn, then deals 500% to the defender on her next.' },
    ],
    passive: { name: 'Catastrophe', text: 'Her hits deal 15% more to enemies with Sear.' },
  },
}

/** A hero's stats at a rating, where 1 is a brand new hero. Levels and gear raise stamina and power. */
export const statsAt = (id: HeroId, rating: number) => {
  const { hp, def, pow, spd, crit } = HEROES[id]
  return { max: hp * rating, pow: pow * rating, def, spd, crit }
}

/** Zoe's group attack is renamed by the essence in her weapon. */
export const METEOR_NAMES: Record<Element, string> = { Fire: 'Meteor', Water: 'Deluge', Nature: 'Bramblefall', Earth: 'Rockslide' }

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
  /** Percent power that wins on paper with one matching weapon. */
  need: { manual: number; auto: number }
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
    enrage: { calm: 1, growth: 3 }, need: { manual: 80, auto: 90 },
  },
  {
    id: '2', label: 'Stage 2', name: 'Bee Crossing', tip: 'Bees hit harder at full health. Zoe can chip them all at once.',
    enemies: [
      { id: 'ooze', name: 'Green Ooze', art: 'ooze', hp: 1280, def: 20, pow: 125, spd: 80, element: 'Water', acts: oozeActs },
      { id: 'bee1', name: 'Bumbling Bee', art: 'bee', hp: 550, def: 10, pow: 135, spd: 105, element: 'Nature', acts: beeActs },
      { id: 'bee2', name: 'Bumbling Bee', art: 'bee', hp: 550, def: 10, pow: 135, spd: 105, element: 'Nature', acts: beeActs },
    ],
    enrage: { calm: 1, growth: 3 }, need: { manual: 96, auto: 126 },
  },
  {
    id: '3', label: 'Stage 3', name: 'Webbed Path', tip: 'The spider hits your back row, three times as hard until it is hurt.',
    enemies: [
      { id: 'mush', name: 'Minimush', art: 'minimush', hp: 1270, def: 30, pow: 130, spd: 85, element: 'Earth', acts: [{ do: 'wilt', mult: 1 }, { do: 'strike', mult: 1 }] },
      { id: 'spider', name: 'Scary Spider', art: 'spider', hp: 1015, def: 15, pow: 155, spd: 95, element: 'Nature', acts: [{ do: 'back', mult: 1, fresh: 3 }] },
    ],
    enrage: { calm: 1, growth: 3 }, need: { manual: 98, auto: 104 },
  },
  {
    id: '4', label: 'Stage 4', name: 'Sapling Grove', tip: 'Little Oak announces its Wallop. Beorn can shield the target.',
    enemies: [
      { id: 'scout', name: 'Elf Scout', art: 'scout', hp: 1140, def: 15, pow: 155, spd: 100, element: 'Water', acts: [{ do: 'strike', mult: 1 }, { do: 'strike', mult: 2 }] },
      { id: 'sapling', name: 'Little Oak', art: 'oak', size: 0.7, hp: 2980, def: 20, pow: 160, spd: 80, element: 'Nature', acts: [{ do: 'strike', mult: 1 }, { do: 'strike', mult: 1 }, { do: 'aim', mult: 0 }, { do: 'wallop', mult: 2.5 }] },
    ],
    enrage: { calm: 0.5, growth: 3 }, need: { manual: 116, auto: 132 },
  },
  {
    id: 'oak', label: 'Boss', name: 'Loathing Oak', tip: 'Tree Wallop hits a marked hero hard. Shield them with Beorn.', boss: true,
    enemies: [
      { id: 'oak', name: 'Loathing Oak', art: 'oak', size: 1.25, hp: 10000, def: 30, pow: 145, spd: 80, element: 'Nature', acts: [{ do: 'strike', mult: 1.5 }, { do: 'strike', mult: 1.5 }, { do: 'aim', mult: 1 }, { do: 'wallop', mult: 3.5 }] },
    ],
    enrage: { calm: 4, growth: 1 }, need: { manual: 138, auto: 144 },
  },
]
