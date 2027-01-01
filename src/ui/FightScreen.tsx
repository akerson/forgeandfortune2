import { useEffect, useRef, useState } from 'react'
import { HEROES, STAGES, skillElement, type Skill, type SkillId } from '../rules/content'
import { nextGoal, teamPower, teamSetup, type FightLog, type Save } from '../rules/economy'
import { act, advance, alive, autoChoice, createFight, defender, enemyHealthLeft, rage, skillsOf, unit, upcoming, type Fight, type FightEvent, type Unit } from '../rules/fight'
import { GAINS, GOODS } from '../rules/items'
import { ElementIcon, GOOD_NAMES, GoodArt, Sprite, Tile, art, vars } from './bits'
import type { SetSave, Tab } from './Home'
import { Ground, Pause, SKILL_ICONS, TINTS } from './icons'

type Props = {
  save: Save; setSave: SetSave; stageIndex: number; retry: boolean
  onFinish: (e: FightLog) => void; onRetry: () => void; onLeave: (tab: Tab | null, stage?: number) => void
}
type Beat = { n: number; events: FightEvent[] }

// Where units stand on the field, as percentages from its left and bottom edges.
const FOE_SPOTS: Record<number, number[]> = { 1: [50], 2: [31, 69], 3: [21, 50, 79] }
const HERO_SPOTS = [[13, 13], [38, 6], [62, 6], [87, 13]]
const HEALS = new Set<SkillId>(['restore', 'rejuvenate'])

export function FightScreen({ save, setSave, stageIndex, retry, onFinish, onRetry, onLeave }: Props) {
  const stage = STAGES[stageIndex]
  const [fight, setFight] = useState<Fight>(() => createFight(stage, teamSetup(save), Math.floor(Math.random() * 2 ** 31)))
  const [beat, setBeat] = useState<Beat>({ n: 0, events: [] })
  const [picking, setPicking] = useState<Skill | null>(null)
  const [paused, setPaused] = useState(false)
  const record = useRef({ done: false, start: Date.now(), usedAuto: false, skills: {} as Record<string, number> })
  const { auto, speed } = save

  const apply = (change: (f: Fight) => FightEvent[]) => {
    const next = structuredClone(fight), events = change(next)
    setFight(next)
    setPicking(null)
    if (events.length) setBeat((b) => ({ n: b.n + 1, events }))
  }
  const choose = (skill: SkillId, target?: string) => {
    record.current.skills[skill] = (record.current.skills[skill] ?? 0) + 1
    apply((f) => act(f, { skill, target }))
  }

  // One timer drives everything the player does not choose.
  useEffect(() => {
    if (fight.result || paused || (fight.waiting && !auto)) return
    // Give the last hit time to be read; a quiet step can move on at once.
    const pause = fight.waiting ? 250 : beat.events.length ? 750 : 150
    const t = setTimeout(() => {
      if (fight.waiting) { record.current.usedAuto = true; const c = autoChoice(fight); choose(c.skill, c.target) }
      else apply(advance)
    }, pause / speed)
    return () => clearTimeout(t)
  }, [fight, auto, speed, paused])

  useEffect(() => {
    const r = record.current
    if (!fight.result || r.done) return
    r.done = true
    onFinish({
      stage: stage.id, at: Date.now(), win: fight.result === 'win', enemyLeft: enemyHealthLeft(fight), turns: fight.turns,
      seconds: Math.round((Date.now() - r.start) / 1000), power: Math.round(teamPower(save) * 100) / 100, usedAuto: r.usedAuto, retry, skills: r.skills,
    })
  }, [fight.result])

  const hero = fight.waiting && !auto ? fight.waiting : null
  const multiplier = rage(fight)
  const aimed = new Set(fight.enemies.filter(alive).map((e) => e.aim))
  const frontFoe = defender(fight.enemies)?.id, frontHero = defender(fight.heroes)?.id
  const line = beat.events.find((e) => e.type === 'act')

  const mark = (u: Unit) =>
    !alive(u) ? null
      : aimed.has(u.id) ? <i className="bad">Wallop next</i>
      : u.charging ? <i>Charging</i>
      : u.protecting ? <i>Shielding</i>
      : u.riposte ? <i>Riposte</i>
      : u.sear > 0 ? <i>Seared {u.sear}</i>
      : u.wilt > 0 ? <i className="bad">Wilted</i>
      : u.id === frontFoe || u.id === frontHero ? <i>In front</i>
      : u.id === 'revere' && u.hits % 7 ? <i>Lucky {u.hits % 7}/7</i>
      : null
  const card = (u: Unit, i: number) => {
    const foe = u.side === 'enemy', [x, y] = foe ? [FOE_SPOTS[fight.enemies.length][i], 50] : HERO_SPOTS[i]
    const canPick = !!picking && alive(u) && (picking.target === 'enemy') === foe
    const floats = beat.events.filter((e) => 'amount' in e && e.dst === u.id) as Extract<FightEvent, { amount: number }>[]
    const moves = line?.type === 'act' && line.src === u.id
    return (
      <button
        key={u.id} disabled={!canPick} onClick={() => picking && choose(picking.id, u.id)}
        className={`unit ${u.side} ${alive(u) ? '' : 'down'} ${canPick ? 'pick' : ''} ${hero === u.id ? 'active' : ''} ${aimed.has(u.id) ? 'aimed' : ''}`}
        style={vars({ '--x': `${x}%`, '--y': `${y}%`, '--z': `${foe ? (u.art === 'oak' ? 118 * u.size : 96) : 76}px` })}
        aria-label={`${u.name}, ${Math.ceil(u.hp)} of ${Math.round(u.max)} health${u.weapon ? `, ${u.weapon}` : ''}`}
      >
        <span className={`body ${moves ? 'moves' : ''} ${floats.some((e) => e.type === 'hit') ? 'hurt' : ''}`} key={floats.length || moves ? beat.n : 'still'}>
          <Sprite name={u.art} tint={u.art === 'ooze' && u.weapon === 'Water'} />
          {floats.map((e, n) => (
            <span key={n} className={`float ${e.type} ${e.type === 'hit' && (e.weak || e.crit) ? 'strong' : ''}`} style={{ marginLeft: n * 46 - (floats.length - 1) * 23, animationDelay: `${(n * 0.12) / speed}s` }}>
              {e.type === 'heal' ? '+' : ''}{Math.round(e.amount)}{e.type === 'hit' && e.crit ? '!' : ''}
            </span>
          ))}
        </span>
        <span className="life">{foe && alive(u) && u.weapon && <ElementIcon of={u.weapon} />}<span className="hp"><i style={{ width: `${(u.hp / u.max) * 100}%` }} /></span></span>
        <span className="mark">{mark(u)}</span>
      </button>
    )
  }

  return (
    <div className="scr fight" style={vars({ '--h': TINTS[stageIndex] })}>
      <header className="fight-top">
        <div>{!fight.result && <button onClick={() => setPaused(true)} aria-label="Pause"><Pause /></button>}</div>
        <div><h1>{stage.name}</h1><p className={multiplier > 1.05 ? 'rage' : ''}>{multiplier > 1.05 ? `Enraged${multiplier < 10 ? `, ${multiplier.toFixed(1)}x damage` : ''}` : `Round ${Math.floor(fight.time) + 1}`}</p></div>
        <div>{!fight.result && <>
          <button aria-pressed={speed === 2} onClick={() => setSave((s) => ({ ...s, speed: s.speed === 1 ? 2 : 1 }))} aria-label="Double speed">{speed}x</button>
          <button aria-pressed={auto} onClick={() => setSave((s) => ({ ...s, auto: !s.auto }))}>Auto</button>
        </>}</div>
      </header>
      <ol className="queue" aria-label="Turn order">
        {!fight.result && upcoming(fight, 7).map((id, i) => {
          const u = unit(fight, id)
          return <li key={i} className={u.side}><img src={art(u.side === 'hero' ? `${u.id}-cut.png` : `${u.art}.gif`)} alt={u.name} /></li>
        })}
      </ol>
      <main className="mid"><div className="field"><Ground stage={stageIndex} />{fight.enemies.map(card)}{fight.heroes.map(card)}</div></main>

      <section className="hand">
        {fight.result ? <Result save={save} stageIndex={stageIndex} fight={fight} onRetry={onRetry} onLeave={onLeave} /> : (
          <>
            <p className="call" role="status">
              {picking ? <>Choose {picking.target === 'ally' ? 'an ally' : 'an enemy'} <button onClick={() => setPicking(null)}>Cancel</button></>
                : hero ? <b>{HEROES[hero].name}'s turn</b>
                : line?.type === 'act' ? <span key={beat.n}><b>{unit(fight, line.src).name}</b>: {line.label}</span>
                : auto && 'Auto is playing'}
            </p>
            {hero && (
              <div className="skills-row">
                {skillsOf(fight, hero).map((s) => {
                  const u = unit(fight, hero), el = s.hurts && skillElement(s.id, u.own, u.weapon)
                  return (
                    <button key={s.id} className={HEALS.has(s.id) ? 'heal' : el || ''} disabled={s.wait > 0} aria-pressed={picking?.id === s.id} onClick={() => (s.target ? setPicking(s) : choose(s.id))}>
                      <i>{SKILL_ICONS[s.id]}{s.wait > 0 && <b>{s.wait}</b>}</i>{s.name}<small>{s.wait > 0 ? `Ready in ${s.wait} ${s.wait === 1 ? 'turn' : 'turns'}` : s.short}</small>
                    </button>
                  )
                })}
              </div>
            )}
          </>
        )}
      </section>

      {paused && !fight.result && (
        <div className="paused" role="dialog" aria-label="Paused">
          <h1>Paused</h1><p>{stage.tip}</p>
          <button className="btn" onClick={() => setPaused(false)}>Keep fighting</button>
          <button className="btn alt" onClick={() => onLeave(null)}>Leave fight</button>
        </div>
      )}
    </div>
  )
}

function Result({ save, stageIndex, fight, onRetry, onLeave }: { save: Save; stageIndex: number; fight: Fight; onRetry: () => void; onLeave: Props['onLeave'] }) {
  const stage = STAGES[stageIndex], win = fight.result === 'win'
  const left = Math.max(1, Math.round(enemyHealthLeft(fight) * 100)), best = Math.max(1, Math.round((save.best[stage.id] ?? 1) * 100))
  const goal = nextGoal(save, Date.now(), stageIndex, true)
  if (win) {
    const last = stageIndex === STAGES.length - 1, gains = GAINS[stage.id]
    return (
      <div className="result">
        <h1>{stage.boss ? 'Loathing Oak falls!' : 'Victory!'}</h1>
        <p>Your chest now gains this much more a day</p>
        <div className="haul">{GOODS.filter((g) => gains[g]).map((g) => <Tile key={g} mat note={`+${gains[g]}`} label={`${gains[g]} ${GOOD_NAMES[g]}`}><GoodArt of={g} /></Tile>)}</div>
        <button className="btn" onClick={() => onLeave(null, last ? stageIndex : stageIndex + 1)}>{last ? 'Home' : 'Next stage'}</button>
      </div>
    )
  }
  return (
    <div className="result">
      <h1>{left <= 25 ? 'So close!' : 'Defeated'}</h1>
      <p>The enemies had {left}% health left{best < left ? `. Your best is ${best}%` : ''}</p>
      <p className="hint">{goal.text}</p>
      <div className="row">
        <button className="btn alt" onClick={() => onLeave(goal.go === 'battle' ? null : goal.go)}>{goal.go === 'battle' ? 'Home' : 'Get stronger'}</button>
        <button className="btn" onClick={onRetry}>Try again</button>
      </div>
    </div>
  )
}
