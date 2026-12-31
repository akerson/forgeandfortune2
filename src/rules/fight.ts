// The fight rules, with no interface code. Same team, choices and seed: same fight.
import { BEATS, HEROES, HERO_IDS, statsAt, type Element, type EnemyAct, type HeroId, type Skill, type SkillId, type Stage } from './content'
import { random } from './random'

export type Unit = {
  id: string; name: string; side: 'hero' | 'enemy'; art: string; size: number
  max: number; hp: number; def: number; pow: number; spd: number; crit: number
  weapon: Element | null; armor: Element | null
  /** Fills to 100, then the unit acts. */
  gauge: number
  turns: number
  /** Turn number on which each skill is ready again. */
  ready: Partial<Record<SkillId, number>>
  regen: number; wilt: number; sear: number
  charging: boolean; riposte: boolean; protecting: boolean
  hits: number
  acts: EnemyAct[]; step: number; aims: number; aim: string | null
}

export type FightEvent =
  | { type: 'act'; src: string; label: string }
  | { type: 'hit'; src: string; dst: string; amount: number; weak: boolean; crit: boolean }
  | { type: 'heal'; dst: string; amount: number }
  | { type: 'fall'; dst: string }

export type Fight = {
  heroes: Unit[]; enemies: Unit[]
  time: number; turns: number
  /** Hero whose choice the fight is waiting on. */
  waiting: HeroId | null
  result: 'win' | 'loss' | null
  enrage: Stage['enrage']
  /** Decides crits. Null turns random crits off, as in the paper fights. */
  seed: number | null
}

export type HeroSetup = { power: number; weapon: Element | null; armor: Element | null }
export type Choice = { skill: SkillId; target?: string }

const MAX_TURNS = 300
// Who acts first when gauges tie.
const TIE_ORDER: string[] = ['revere', 'troy', 'zoe', 'beorn']

const blank = {
  gauge: 0, turns: 0, regen: 0, wilt: 0, sear: 0, charging: false, riposte: false, protecting: false,
  hits: 0, step: 0, aims: 0, aim: null,
}

export function createFight(stage: Stage, team: Record<HeroId, HeroSetup>, seed: number | null = null): Fight {
  return {
    heroes: HERO_IDS.map((id) => {
      const t = team[id], stats = statsAt(id, t.power)
      return { ...blank, id, name: HEROES[id].name, side: 'hero', art: id, size: 1, ...stats, hp: stats.max, weapon: t.weapon, armor: t.armor, ready: {}, acts: [] }
    }),
    enemies: stage.enemies.map((e) => ({
      ...blank, id: e.id, name: e.name, side: 'enemy', art: e.art, size: e.size ?? 1, max: e.hp, hp: e.hp, def: e.def, pow: e.pow, spd: e.spd, crit: 0, weapon: e.element, armor: e.element, ready: {}, acts: e.acts,
    })),
    time: 0, turns: 0, waiting: null, result: null, enrage: stage.enrage, seed,
  }
}

export const alive = (u: Unit) => u.hp > 0
export const defender = (units: Unit[]) => units.find(alive)
export const rage = (f: Fight, time = f.time) => (1 + f.enrage.growth) ** Math.max(0, time - f.enrage.calm)
export const unit = (f: Fight, id: string) => [...f.heroes, ...f.enemies].find((u) => u.id === id)!
export const cooldown = (u: Unit, s: SkillId) => Math.max(0, (u.ready[s] ?? 0) - u.turns)
export const enemyHealthLeft = (f: Fight) => f.enemies.reduce((n, e) => n + e.hp, 0) / f.enemies.reduce((n, e) => n + e.max, 0)

const inTieOrder = (f: Fight) => [...TIE_ORDER.map((id) => f.heroes.find((h) => h.id === id)!), ...f.enemies]
const wait = (gauge: number, spd: number) => (100 - gauge) / spd

/** The next `n` units to act, assuming nobody falls. */
export function upcoming(f: Fight, n: number): string[] {
  const units = inTieOrder(f).filter(alive).map((u) => ({ id: u.id, gauge: u.gauge, spd: u.spd }))
  const out: string[] = f.waiting ? [f.waiting] : []
  while (units.length && out.length < n) {
    const next = units.reduce((a, b) => (wait(b.gauge, b.spd) < wait(a.gauge, a.spd) - 1e-9 ? b : a))
    const dt = wait(next.gauge, next.spd)
    for (const u of units) u.gauge += dt * u.spd
    next.gauge = 0
    out.push(next.id)
  }
  return out
}

function lose(u: Unit, amount: number, ev: FightEvent[]) {
  const was = u.hp
  u.hp = Math.max(0, u.hp - amount)
  if (was > 0 && u.hp === 0) ev.push({ type: 'fall', dst: u.id })
}

function heal(u: Unit, amount: number, ev: FightEvent[]) {
  if (!alive(u)) return
  const before = u.hp
  u.hp = Math.min(u.max, u.hp + amount * (u.wilt > 0 ? 0.5 : 1))
  if (u.hp - before >= 1) ev.push({ type: 'heal', dst: u.id, amount: u.hp - before })
}

function hit(f: Fight, src: Unit, dst: Unit | undefined, mult: number, ev: FightEvent[], counter = false) {
  if (!dst || !alive(dst) || !alive(src)) return
  const weak = !!src.weapon && BEATS[src.weapon] === dst.armor
  let dmg = (src.pow * mult * (weak ? 2 : 1) * 100) / (100 + dst.def)
  let crit = false
  if (src.side === 'enemy') dmg *= rage(f)
  if (src.id === 'zoe' && dst.sear > 0) dmg *= 1.15
  if (f.seed !== null && src.crit) { const [r, next] = random(f.seed); f.seed = next; crit = r < src.crit }
  if (src.id === 'revere' && ++src.hits % 7 === 0) crit = true
  if (crit) dmg *= 2

  const beorn = f.heroes.find((h) => h.id === 'beorn')!
  let shared = 0, riposte = false
  if (dst === beorn) {
    if (defender(f.heroes) === beorn) dmg *= 0.8
    if (beorn.riposte && !counter) { beorn.riposte = false; dmg /= 2; riposte = true }
  } else if (dst.side === 'hero' && beorn.protecting && alive(beorn)) {
    dmg /= 2
    shared = dmg
  }
  ev.push({ type: 'hit', src: src.id, dst: dst.id, amount: dmg, weak, crit })
  if (shared) {
    ev.push({ type: 'hit', src: src.id, dst: 'beorn', amount: shared, weak: false, crit: false })
    lose(beorn, shared, ev)
  }
  lose(dst, dmg, ev)
  if (riposte) hit(f, beorn, src, 2, ev, true)
}

function settle(f: Fight) {
  f.waiting = null
  if (!f.enemies.some(alive) && f.heroes.some(alive)) f.result = 'win'
  else if (!f.heroes.some(alive) || f.turns >= MAX_TURNS) f.result = 'loss'
}

/** Moves to the next turn. Enemy turns play out; hero turns stop with `waiting` set until `act` is called. */
export function advance(f: Fight): FightEvent[] {
  if (f.result || f.waiting) return []
  const ev: FightEvent[] = []
  const live = inTieOrder(f).filter(alive)
  const u = live.reduce((a, b) => (wait(b.gauge, b.spd) < wait(a.gauge, a.spd) - 1e-9 ? b : a))
  const dt = wait(u.gauge, u.spd)
  f.time += dt
  for (const x of live) x.gauge += dt * x.spd
  u.gauge = 0
  u.turns++
  f.turns++

  if (u.side === 'hero') {
    if (u.regen > 0) { u.regen--; heal(u, unit(f, 'troy').pow * 0.35, ev) }
    if (u.wilt > 0) u.wilt--
    if (u.id === 'beorn') u.protecting = false
    if (u.charging) {
      u.charging = false
      ev.push({ type: 'act', src: u.id, label: 'Apocalypse' })
      hit(f, u, defender(f.enemies), 5, ev)
      settle(f)
    } else f.waiting = u.id as HeroId
    return ev
  }

  if (u.sear > 0) {
    u.sear--
    const burn = unit(f, 'zoe').pow * 0.25
    ev.push({ type: 'hit', src: 'zoe', dst: u.id, amount: burn, weak: false, crit: false })
    lose(u, burn, ev)
  }
  if (alive(u)) enemyTurn(f, u, ev)
  settle(f)
  return ev
}

function enemyTurn(f: Fight, u: Unit, ev: FightEvent[]) {
  const a = u.acts[u.step++ % u.acts.length]
  const mult = a.fresh && u.hp >= u.max - 1e-6 ? a.fresh : a.mult
  const front = defender(f.heroes)!
  const say = (label: string) => ev.push({ type: 'act', src: u.id, label })
  switch (a.do) {
    case 'strike': say('Strike'); hit(f, u, front, mult, ev); break
    case 'back': say('Web Shot'); hit(f, u, f.heroes.filter(alive).at(-1), mult, ev); break
    case 'wilt': say('Wilt'); hit(f, u, front, mult, ev); front.wilt = 2; break
    case 'heal': say('Regrow'); heal(u, u.pow * mult, ev); break
    case 'aim': {
      const back = f.heroes.filter((h) => alive(h) && h !== front).sort((x, y) => y.pow - x.pow)
      const target = back.length ? back[u.aims % Math.min(2, back.length)] : front
      u.aims++
      u.aim = target.id
      say(`Aims at ${target.name}!`)
      if (mult) hit(f, u, front, mult, ev)
      break
    }
    case 'wallop': {
      const aimed = u.aim ? unit(f, u.aim) : null
      u.aim = null
      say('Tree Wallop')
      hit(f, u, aimed && alive(aimed) ? aimed : front, mult, ev)
    }
  }
}

export function skillsOf(f: Fight, id: HeroId): (Skill & { wait: number })[] {
  const u = unit(f, id)
  return HEROES[id].skills.map((s) => ({ ...s, wait: cooldown(u, s.id) }))
}

/** Plays the waiting hero's turn. Throws if the choice breaks the rules. */
export function act(f: Fight, choice: Choice): FightEvent[] {
  if (!f.waiting) throw new Error('No hero is waiting to act')
  const u = unit(f, f.waiting)
  const skill = HEROES[f.waiting].skills.find((s) => s.id === choice.skill)
  if (!skill) throw new Error(`${u.name} does not know ${choice.skill}`)
  if (cooldown(u, skill.id)) throw new Error(`${skill.name} is not ready`)
  const pool = skill.target === 'ally' ? f.heroes : f.enemies
  const target = skill.target ? pool.find((x) => x.id === choice.target && alive(x)) : undefined
  if (skill.target && !target) throw new Error(`${skill.name} needs a living target`)

  if (skill.cooldown) u.ready[skill.id] = u.turns + skill.cooldown
  const ev: FightEvent[] = [{ type: 'act', src: u.id, label: skill.name }]
  const foe = () => defender(f.enemies)
  switch (skill.id) {
    case 'strike':
      hit(f, u, foe(), 1, ev)
      if (u.id === 'troy') heal(mostInjured(f), u.pow * 0.35, ev)
      break
    case 'riposte': u.riposte = true; break
    case 'protect': u.protecting = true; break
    case 'restore': heal(target!, u.pow * 2, ev); break
    case 'rejuvenate':
      for (const h of f.heroes.filter(alive)) { heal(h, u.pow * 0.75, ev); h.regen = 2 }
      break
    case 'meteor':
      for (const e of f.enemies.filter(alive)) { hit(f, u, e, 0.75, ev); if (alive(e)) e.sear = 3 }
      break
    case 'apocalypse': u.charging = true; break
    case 'doubleTap': hit(f, u, foe(), 1, ev); hit(f, u, foe(), 1, ev); break
    case 'coldCuts': hit(f, u, target, target!.sear > 0 ? 3 : 1.5, ev)
  }
  settle(f)
  return ev
}

const mostInjured = (f: Fight) => f.heroes.filter(alive).reduce((a, b) => (a.hp / a.max < b.hp / b.max ? a : b))

/** The auto player. It sends Cold Cuts at the back row, which the paper tests showed it must. */
export function autoChoice(f: Fight, focus?: string): Choice {
  const u = unit(f, f.waiting!)
  const ok = (s: SkillId) => !cooldown(u, s)
  switch (f.waiting) {
    case 'beorn': return { skill: ok('protect') ? 'protect' : ok('riposte') ? 'riposte' : 'strike' }
    case 'troy': {
      const low = mostInjured(f)
      if (ok('rejuvenate') && f.heroes.filter((h) => alive(h) && h.hp / h.max < 0.8).length >= 2) return { skill: 'rejuvenate' }
      if (ok('restore') && low.hp / low.max < 0.7) return { skill: 'restore', target: low.id }
      return { skill: 'strike' }
    }
    case 'zoe': return { skill: ok('meteor') ? 'meteor' : ok('apocalypse') ? 'apocalypse' : 'strike' }
    default: {
      const live = f.enemies.filter(alive)
      const target = focus ? (live.find((e) => e.id === focus) ?? live[0]) : live.at(-1)!
      return ok('coldCuts') ? { skill: 'coldCuts', target: target.id } : { skill: ok('doubleTap') ? 'doubleTap' : 'strike' }
    }
  }
}
