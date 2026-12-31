import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { HEROES, HERO_IDS, STAGES, type HeroId } from '../rules/content'
import { CHEST, LEVEL, canFuse, chestAt, clock, collect, elementOf, heroPower, nextGoal, ready, spares, teamPower, upgradeFor, waiting, type Save } from '../rules/economy'
import { GAINS, RESOURCES, type Blueprint, type GearType, type Piece } from '../rules/items'
import { Badge, ElementIcon, Gains, Icon, PieceIcon, art } from './bits'
import { Reveal } from './Reveal'
import { ChestSheet, ForgeSheet, FuseSheet, GearSheet, HeroSheet, SettingsSheet } from './sheets'

export type Tab = 'chest' | 'heroes' | 'forge' | 'fuse' | 'gear' | 'settings'
export type SetSave = Dispatch<SetStateAction<Save>>

const TITLES: Record<Tab, string> = { chest: 'Chest', heroes: 'Heroes', forge: 'Forge', fuse: 'Fuse', gear: 'Gear and parts', settings: 'Settings' }

export function useNow(ms: number) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}

type Props = { save: Save; setSave: SetSave; stage: number; setStage: (n: number) => void; tab: Tab | null; setTab: (t: Tab | null) => void; onBattle: () => void }

export function Home({ save, setSave, stage: index, setStage, tab, setTab, onBattle }: Props) {
  const now = useNow(1000)
  const [hero, setHero] = useState<HeroId>('revere')
  const [line, setLine] = useState<GearType>('knife')
  const [reveal, setReveal] = useState<{ got: Piece[]; unlocked: Blueprint[] } | null>(null)
  const stage = STAGES[index], locked = index > save.cleared, beaten = index < save.cleared
  const current = Math.min(save.cleared, STAGES.length - 1)
  const { hours } = chestAt(save, now), done = ready(save, now).reduce((a, b) => a + b, 0)
  const working = save.slots.map((_, i) => waiting(save, i, now)[0]).filter(Boolean).sort((a, b) => a.end - b.end), next = working[0]
  const goal = nextGoal(save, now, current)
  const rating = Math.round(teamPower(save) * 100)

  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setTab(null) }
    addEventListener('keydown', close)
    return () => removeEventListener('keydown', close)
  }, [setTab])

  const open = () => {
    const r = collect(save, Date.now())
    if (!r.got.length) return
    setSave(r.save)
    setReveal({ got: r.got, unlocked: r.unlocked })
  }
  const toggle = (t: Tab) => setTab(tab === t ? null : t)
  const showHero = (h: HeroId) => { setHero(h); setTab('heroes') }

  const badges = {
    heroes: save.gold >= LEVEL.gold || spares(save).some((p) => upgradeFor(save, p)),
    forge: done > 0 || working.length < save.slots.length,
    fuse: spares(save).some((p) => canFuse(save, p)),
  }
  const follow = () => {
    // The hint is about the newest stage, so go there first if another one is showing.
    if (goal.go === 'battle') return index === current ? onBattle() : setStage(current)
    if (goal.go === 'forge' && done) return open()
    if (goal.hero) setHero(goal.hero)
    if (goal.line) setLine(goal.line)
    setTab(goal.go)
  }
  const nav = (t: Tab, label: string, icon: string) => (
    <button className="nav" aria-pressed={tab === t} onClick={() => toggle(t)}>
      <Icon src={icon} size={40} /><span>{label}</span>
      <Badge show={t in badges && badges[t as keyof typeof badges]} />
    </button>
  )

  return (
    <div className="home">
      <header className="top">
        <button className="pills" onClick={() => toggle('forge')} aria-label="Your resources">
          {RESOURCES.map((r) => <span className="pill" key={r}><Icon src={`${r}.svg`} />{save.bag[r]}</span>)}
          <span className="pill"><Icon src="gold.png" />{save.gold}</span>
        </button>
        <button className="cog" onClick={() => toggle('settings')} aria-label="Settings" aria-pressed={tab === 'settings'}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M10 2h4v3l2 1 2.500-1.800 2.300 3.300L18.500 9.500v3l2.300 2L18.500 18 16 17l-2 1v4h-4v-4l-2-1-2.500 1-2.300-3.500 2.300-2v-3L3.200 7.500l2.300-3.300L8 6l2-1z" /><circle cx="12" cy="11.500" r="3" fill="#0b2231" /></svg>
        </button>
      </header>

      <main className="scene" inert={tab !== null}>
        <div className="title">
          <button className="arrow" disabled={index === 0} onClick={() => setStage(index - 1)} aria-label="Previous stage">◀</button>
          <div>
            <p>Chapter 1 · {stage.label}</p>
            <h1>{stage.name}</h1>
          </div>
          <button className="arrow" disabled={index === STAGES.length - 1} onClick={() => setStage(index + 1)} aria-label="Next stage">▶</button>
        </div>
        <ol className="track" aria-label={`${save.cleared} of ${STAGES.length} fights won`}>
          {STAGES.map((s, i) => <li key={s.id} className={`${i < save.cleared ? 'won' : ''} ${i === index ? 'here' : ''} ${s.boss ? 'boss' : ''}`} />)}
        </ol>
        <p className="drops">{stage.boss ? (beaten ? 'Beaten. Everything in your chest fills faster.' : 'Win to fill everything in your chest faster') : <>{beaten ? 'Beaten. Your chest gains' : 'Win to add'} <Gains goods={GAINS[stage.id]} /> a day</>}</p>

        <div className={`foes n${stage.enemies.length} ${locked ? 'locked' : ''}`}>
          {stage.enemies.map((e) => (
            <figure key={e.id}>
              <Sprite name={e.art} size={(e.art === 'oak' ? 156 : 112) * (e.size ?? 1)} tint={e.art === 'ooze' && e.element === 'Water'} />
              <figcaption><ElementIcon of={e.element} size={18} />{e.name}</figcaption>
            </figure>
          ))}
        </div>

        <div className="team">
          {HERO_IDS.map((h) => {
            const el = HEROES[h].element ?? elementOf(save.heroes[h].weapon)
            return (
              <button key={h} onClick={() => showHero(h)} aria-label={`${HEROES[h].name}, rating ${Math.round(heroPower(save, h) * 100)}`}>
                <Sprite name={h} size={88} />
                <span className="tag">{el && <ElementIcon of={el} size={16} />}{Math.round(heroPower(save, h) * 100)}</span>
              </button>
            )
          })}
        </div>
      </main>

      <section className="dock" inert={tab !== null}>
        <button className="goal" onClick={follow}><b>Next up</b><span>{goal.text}</span></button>
        <div className="row">
          <button className="chest" onClick={() => toggle('chest')}>
            <Icon src="chest.svg" size={44} />
            <span>
              <b>Chest</b>
              <small>{hours >= CHEST.cap ? 'Full' : `${Math.floor(hours)}h of ${CHEST.cap}h`}</small>
              <i className="bar"><i style={{ width: `${(hours / CHEST.cap) * 100}%` }} /></i>
            </span>
            <Badge show={hours >= CHEST.nudge} />
          </button>
          <button className="chest" onClick={() => (done ? open() : toggle('forge'))}>
            {done ? <span className="parcel">?</span> : next ? <PieceIcon id={next.id} /> : <Icon src="forge.png" size={44} />}
            <span>
              <b>{done ? 'Reveal' : 'Forge'}</b>
              <small>{done ? `${done} finished` : next ? duration((next.end - clock(save, now)) / 3_600_000) : 'Nothing on'}</small>
              <i className="bar"><i style={{ width: done ? '100%' : next ? `${(1 - (next.end - clock(save, now)) / (next.hours * 3_600_000)) * 100}%` : 0 }} /></i>
            </span>
            <Badge show={done > 0} />
          </button>
        </div>
        <button className="cta" disabled={locked || beaten} onClick={onBattle}>
          <em>{locked ? `Win stage ${index} first` : beaten ? 'Each stage is won once' : `Rating ${rating} · auto needs about ${stage.need.auto}`}</em>
          {locked ? 'Locked' : beaten ? 'Beaten' : 'Battle'}
        </button>
      </section>

      {tab && (
        <>
          <button className="shade" onClick={() => setTab(null)} aria-label="Close" tabIndex={-1} />
          <section className="sheet" role="dialog" aria-label={TITLES[tab]}>
            <div className="sheet-head"><h2>{TITLES[tab]}</h2><button onClick={() => setTab(null)} aria-label="Close">✕</button></div>
            <div className="sheet-body" key={tab}>
              {tab === 'chest' && <ChestSheet save={save} setSave={setSave} />}
              {tab === 'heroes' && <HeroSheet save={save} setSave={setSave} hero={hero} setHero={setHero} />}
              {tab === 'forge' && <ForgeSheet save={save} setSave={setSave} onReveal={open} line={line} setLine={setLine} />}
              {tab === 'fuse' && <FuseSheet save={save} setSave={setSave} />}
              {tab === 'gear' && <GearSheet save={save} setSave={setSave} onHero={showHero} />}
              {tab === 'settings' && <SettingsSheet save={save} setSave={setSave} onReset={() => { setStage(0); setTab(null) }} />}
            </div>
          </section>
        </>
      )}
      {reveal && <Reveal save={save} setSave={setSave} {...reveal} onClose={() => setReveal(null)} />}

      <nav className="navbar" aria-label="Menu">
        {nav('heroes', 'Heroes', 'revere-head.png')}
        {nav('forge', 'Forge', 'forge.png')}
        <button className="nav hub" aria-pressed={tab === null} onClick={() => setTab(null)}>
          <span className="swords"><Icon src="sword-1.png" size={46} /><Icon src="sword-1.png" size={46} /></span><span>Home</span>
        </button>
        {nav('fuse', 'Fuse', 'fuse.png')}
        {nav('gear', 'Gear', 'chest-1.png')}
      </nav>
    </div>
  )
}

export const Sprite = ({ name, size, tint }: { name: string; size: number; tint?: boolean }) => (
  <img className={`sprite px ${tint ? 'watery' : ''}`} src={art(`${name}.gif`)} alt="" style={{ height: size }} />
)

export function duration(hours: number) {
  const s = Math.max(1, Math.ceil(hours * 3600))
  if (s < 300) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  const m = Math.max(1, Math.ceil(hours * 60))
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`
}
