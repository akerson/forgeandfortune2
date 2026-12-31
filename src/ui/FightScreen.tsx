import { useEffect, useRef, useState } from 'react'
import { HEROES, METEOR_NAMES, STAGES, type HeroId, type Skill, type SkillId } from '../rules/content'
import { elementOf, nextGoal, teamPower, teamSetup, type FightLog, type Save } from '../rules/economy'
import { act, advance, alive, autoChoice, createFight, defender, enemyHealthLeft, rage, skillsOf, unit, upcoming, type Fight, type FightEvent, type Unit } from '../rules/fight'
import { GAINS } from '../rules/items'
import { ElementIcon, Gains, art } from './bits'
import { Sprite, type SetSave, type Tab } from './Home'

type Props = {
  save: Save; setSave: SetSave; stageIndex: number; retry: boolean
  onFinish: (e: FightLog) => void; onRetry: () => void; onLeave: (tab: Tab | null, stage?: number) => void
}
type Beat = { n: number; events: FightEvent[] }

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
  const weapon = (h: HeroId) => elementOf(save.heroes[h].weapon)
  const aimed = new Set(fight.enemies.filter(alive).map((e) => e.aim))
  const frontFoe = defender(fight.enemies)?.id, frontHero = defender(fight.heroes)?.id
  const line = beat.events.find((e) => e.type === 'act')

  const card = (u: Unit) => {
    const foe = u.side === 'enemy'
    const canPick = !!picking && alive(u) && (picking.target === 'enemy') === foe
    const el = foe ? u.weapon : weapon(u.id as HeroId)
    const floats = beat.events.filter((e) => 'amount' in e && e.dst === u.id) as Extract<FightEvent, { amount: number }>[]
    const size = foe ? (u.art === 'oak' ? 150 : 100) * u.size : 84
    return (
      <button
        key={u.id} disabled={!canPick} onClick={() => picking && choose(picking.id, u.id)}
        className={`unit ${u.side} ${alive(u) ? '' : 'down'} ${canPick ? 'pick' : ''} ${hero === u.id ? 'active' : ''} ${aimed.has(u.id) ? 'aimed' : ''}`}
        aria-label={`${u.name}, ${Math.ceil(u.hp)} of ${Math.round(u.max)} health`}
      >
        <span className="body" key={floats.length ? beat.n : 'still'} data-hurt={floats.some((e) => e.type === 'hit') || undefined}>
          <Sprite name={u.art} size={size} tint={u.art === 'ooze' && u.weapon === 'Water'} />
          {floats.map((e, i) => (
            <span key={i} className={`float ${e.type} ${e.type === 'hit' && (e.weak || e.crit) ? 'strong' : ''}`} style={{ left: `${50 + (i % 2 ? 18 : -10 * Math.min(i, 1))}%`, animationDelay: `${(i * 0.12) / speed}s` }}>
              {e.type === 'heal' ? '+' : ''}{Math.round(e.amount)}{e.type === 'hit' && e.crit ? '!' : ''}
            </span>
          ))}
        </span>
        <span className="name">{el && <ElementIcon of={el} size={16} />}{u.name}</span>
        <span className="hp"><i style={{ width: `${(u.hp / u.max) * 100}%` }} /><b>{Math.ceil(u.hp)}</b></span>
        <span className="marks">
          {(u.id === frontFoe || u.id === frontHero) && <i>Defender</i>}
          {aimed.has(u.id) && <i className="bad">Wallop next</i>}
          {u.protecting && <i>Shielding</i>}
          {u.riposte && <i>Riposte</i>}
          {u.charging && <i>Charging</i>}
          {u.sear > 0 && <i className="hot">Sear {u.sear}</i>}
          {u.wilt > 0 && <i className="bad">Wilt</i>}
          {u.id === 'revere' && <i>Lucky {u.hits % 7}/7</i>}
        </span>
      </button>
    )
  }

  return (
    <div className="fight">
      <header className="fight-top">
        <button onClick={() => setPaused(true)} aria-label="Pause">❚❚</button>
        <div><b>{stage.name}</b><small className={multiplier > 1.05 ? 'rage' : ''}>{multiplier > 1.05 ? `Enraged: ${multiplier < 10 ? multiplier.toFixed(1) : Math.round(multiplier)}x damage` : `Round ${Math.floor(fight.time) + 1}`}</small></div>
        <button aria-pressed={speed === 2} onClick={() => setSave((s) => ({ ...s, speed: s.speed === 1 ? 2 : 1 }))} aria-label="Double speed">{speed}x</button>
        <button aria-pressed={auto} onClick={() => setSave((s) => ({ ...s, auto: !s.auto }))}>Auto</button>
      </header>
      <ol className="queue" aria-label="Turn order">
        {upcoming(fight, 7).map((id, i) => {
          const u = unit(fight, id)
          return <li key={i} className={u.side}><img className="px" src={art(u.side === 'hero' ? `${u.id}-head.png` : `${u.art}.gif`)} alt={u.name} /></li>
        })}
      </ol>
      <div className={`foes n${fight.enemies.length}`}>{fight.enemies.map(card)}</div>
      <p className="call" role="status">{line && line.type === 'act' && <span key={beat.n}>{unit(fight, line.src).name}: {line.label}</span>}</p>
      <div className="team">{fight.heroes.map(card)}</div>

      <section className="hand">
        {hero ? (
          <>
            <p>{picking ? <>Choose {picking.target === 'ally' ? 'an ally' : 'an enemy'} for {picking.name}. <button onClick={() => setPicking(null)}>Back</button></> : `${HEROES[hero].name}'s turn`}</p>
            <div className="cards">
              {skillsOf(fight, hero).map((s) => {
                const el = weapon(hero), name = s.id === 'meteor' && el ? METEOR_NAMES[el] : s.name
                return (
                  <button key={s.id} disabled={s.wait > 0} aria-pressed={picking?.id === s.id} onClick={() => (s.target ? setPicking({ ...s, name }) : choose(s.id))}>
                    <b>{name}</b><small>{s.wait > 0 ? `Ready in ${s.wait} ${s.wait === 1 ? 'turn' : 'turns'}` : s.short}</small>
                  </button>
                )
              })}
            </div>
          </>
        ) : <p>{auto ? 'Auto is playing. Tap Auto to take over.' : '\u00a0'}</p>}
      </section>

      {paused && !fight.result && (
        <div className="over"><div className="panel">
          <h2>Paused</h2><p>{stage.tip}</p>
          <button className="btn wide" onClick={() => setPaused(false)}>Keep fighting</button>
          <button className="btn alt wide" onClick={() => onLeave(null)}>Leave fight</button>
        </div></div>
      )}
      {fight.result && <Result save={save} stageIndex={stageIndex} fight={fight} onRetry={onRetry} onLeave={onLeave} />}
    </div>
  )
}

function Result({ save, stageIndex, fight, onRetry, onLeave }: { save: Save; stageIndex: number; fight: Fight; onRetry: () => void; onLeave: Props['onLeave'] }) {
  const stage = STAGES[stageIndex], win = fight.result === 'win'
  const left = Math.max(1, Math.round(enemyHealthLeft(fight) * 100)), best = Math.max(1, Math.round((save.best[stage.id] ?? 1) * 100))
  const goal = nextGoal(save, Date.now(), stageIndex, true)
  if (win) {
    const last = stageIndex === STAGES.length - 1
    return (
      <div className="over late"><div className="panel win">
        <h2>{stage.boss ? 'Loathing Oak falls!' : 'Victory!'}</h2>
        <p>Won in {fight.turns} turns.</p>
        <p className="note">Your chest now gains this much more every day:</p>
        <p className="haul"><Gains goods={GAINS[stage.id]} /></p>
        <button className="btn wide" onClick={() => onLeave(null, last ? stageIndex : stageIndex + 1)}>{last ? 'Home' : `On to ${STAGES[stageIndex + 1].name}`}</button>
      </div></div>
    )
  }
  return (
    <div className="over late"><div className="panel">
      <h2>{left <= 25 ? "So close" : "Defeated"}</h2>
      <p>{stage.boss ? `${stage.name} reached ${left}% health.` : `The enemies had ${left}% health left.`}{best < left ? ` Your best is ${best}%.` : ''}</p>
      <span className="hp"><i style={{ width: `${left}%` }} /></span>
      <p className="tip">{goal.text}</p>
      <button className="btn wide" onClick={onRetry}>Try again</button>
      <button className="btn alt wide" onClick={() => onLeave(goal.go === 'battle' ? null : goal.go)}>{goal.go === 'battle' ? 'Home' : 'Get stronger'}</button>
    </div></div>
  )
}
