import { useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { STAGES, type HeroId } from '../rules/content'
import { CHEST, LEVEL, canFuse, chestAt, clock, collect, equip, nextGoal, ready, spares, teamPower, upgradeFor, waiting, type Save } from '../rules/economy'
import { piecePower, slotOf, type Blueprint, type GearType, type Piece, type Slot } from '../rules/items'
import { Dot, ElementIcon, GOOD_NAMES, GoodArt, Sprite, brief, duration, useNow, vars } from './bits'
import { ForgeScreen } from './Forge'
import { Gateway } from './Gateway'
import { HeroScreen } from './Heroes'
import { AnvilIcon, Arrow, Bag, Chest, Cog, Crystals, Helm, Motes, Scroll, Swords, TINTS } from './icons'
import { Reveal } from './Reveal'
import { ChestScreen, FuseScreen, GearScreen } from './Stash'
import { SettingsScreen } from './Settings'

/** Every screen but the home screen, which is null. */
export type Tab = 'chest' | 'heroes' | 'forge' | 'fuse' | 'gear' | 'settings'
export type SetSave = Dispatch<SetStateAction<Save>>
/** A piece that was just put on, so its slot can show it. */
export type Fresh = { slot: Slot; gain: number; n: number } | null

// Where each enemy stands in the gateway, front one first, and how wide it is drawn. Both are percentages.
// LIFT is how far up from the bottom each one stands, so they do not line up.
const SPOTS = [[24, 50], [10, 36, 60], [17, 42], [14, 40], [14]], LIFT = [13, 9, 11]
const WIDTHS: Record<string, number> = { ooze: 25, bee: 31, minimush: 27, spider: 42, scout: 33, oak: 50 }

type Props = { save: Save; setSave: SetSave; stage: number; setStage: (n: number) => void; tab: Tab | null; setTab: (t: Tab | null) => void; onBattle: () => void }

export function Home({ save, setSave, stage: index, setStage, tab, setTab, onBattle }: Props) {
  const now = useNow(1000)
  const [hero, setHero] = useState<HeroId>('revere')
  const [line, setLine] = useState<GearType>('knife')
  const [reveal, setReveal] = useState<{ got: Piece[]; unlocked: Blueprint[] } | null>(null)
  const [fresh, setFresh] = useState<Fresh>(null)
  const [toast, setToast] = useState<{ text: string; n: number } | null>(null)
  const current = Math.min(save.cleared, STAGES.length - 1)
  const { hours } = chestAt(save, now), done = ready(save, now).reduce((a, b) => a + b, 0)
  const working = save.slots.map((_, i) => waiting(save, i, now)[0]).filter(Boolean).sort((a, b) => a.end - b.end)

  const say = (text: string) => setToast({ text, n: Date.now() })
  const go = (t: Tab | null) => { setFresh(null); setToast(null); setTab(t) }
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t) } }, [toast])
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape' && !reveal) go(null) }
    addEventListener('keydown', close)
    return () => removeEventListener('keydown', close)
  }, [reveal])

  const open = () => {
    const r = collect(save, Date.now())
    if (!r.got.length) return
    setSave(r.save)
    setReveal({ got: r.got, unlocked: r.unlocked })
  }
  /** Puts a piece on a hero and shows it landing. */
  const give = (h: HeroId, p: Piece) => {
    const slot = slotOf(p.id), gain = piecePower(p) - piecePower(save.heroes[h][slot])
    setSave((s) => equip(s, h, p))
    setHero(h)
    setFresh({ slot, gain, n: Date.now() })
    setToast(null)
    setTab('heroes')
  }
  const follow = () => {
    const goal = nextGoal(save, now, current)
    // The hint is about the newest stage, so show that one.
    if (goal.go === 'battle') { setStage(current); say(goal.text); return }
    if (goal.go === 'forge' && done) return open()
    if (goal.hero) setHero(goal.hero)
    if (goal.line) setLine(goal.line)
    go(goal.go)
    say(goal.text)
  }

  const badges: Partial<Record<Tab, boolean>> = {
    heroes: save.gold >= LEVEL.gold || spares(save).some((p) => upgradeFor(save, p)),
    forge: done > 0 || working.length < save.slots.length,
    fuse: spares(save).some((p) => canFuse(save, p)),
  }
  const nav = (t: Tab | null, label: string, icon: ReactNode) => (
    <button aria-current={tab === t ? 'page' : undefined} onClick={() => go(t)}>
      <i>{icon}</i>{label}<Dot show={tab !== t && !!t && !!badges[t]} />
    </button>
  )
  const tint = { chest: '#7a45d6', heroes: `var(--${hero})`, forge: '#4a2236', fuse: '#3d4aa8', gear: '#2f7f86', settings: '#33407a' }

  return (
    <div className="full">
      <div className={`scr ${tab ?? 'home'}`} style={vars({ '--h': tab ? tint[tab] : TINTS[index] })} inert={!!reveal}>
        <Motes />
        <header className="top">
          {([['gold', save.gold], ['fire', save.parts.fire], ['water', save.parts.water]] as const).map(([g, n]) => (
            <span className="pill" key={g} role="img" aria-label={`${n} ${GOOD_NAMES[g]}`}><GoodArt of={g} />{brief(n)}</span>
          ))}
          <button className="cog" onClick={() => go(tab === 'settings' ? null : 'settings')} aria-label="Settings" aria-pressed={tab === 'settings'}><Cog /></button>
        </header>

        {!tab && <Stage save={save} index={index} setStage={setStage} onBattle={onBattle} rails={
          <>
            <div className="rail left">
              <button onClick={() => go('chest')}>
                <i><Chest /></i>Chest<small>{hours >= CHEST.cap ? 'Full' : `${Math.floor(hours)}h of ${CHEST.cap}h`}</small><Dot show={hours >= CHEST.nudge} />
              </button>
              <button onClick={() => (done ? open() : go('forge'))}>
                <i><AnvilIcon /></i>Forge<small>{done ? `${done} ready` : working[0] ? duration((working[0].end - clock(save, now)) / 3_600_000) : 'Empty'}</small><Dot show={done > 0} />
              </button>
            </div>
            <div className="rail right"><button onClick={follow}><i><Scroll /></i>Next up</button></div>
          </>
        } />}
        {tab === 'chest' && <ChestScreen save={save} setSave={setSave} now={now} onDone={() => { go(null); say('Collected') }} />}
        {tab === 'heroes' && <HeroScreen save={save} setSave={setSave} hero={hero} setHero={(h) => { setFresh(null); setHero(h) }} fresh={fresh} onGive={give} onCraft={(t) => { setLine(t); go('forge') }} />}
        {tab === 'forge' && <ForgeScreen save={save} setSave={setSave} now={now} line={line} setLine={setLine} onReveal={open} />}
        {tab === 'fuse' && <FuseScreen save={save} setSave={setSave} onFused={(p) => setReveal({ got: [p], unlocked: [] })} />}
        {tab === 'gear' && <GearScreen save={save} onGive={give} />}
        {tab === 'settings' && <SettingsScreen save={save} setSave={setSave} onReset={() => { setStage(0); go(null) }} />}

        <nav aria-label="Menu">
          {nav('heroes', 'Heroes', <Helm />)}
          {nav('forge', 'Forge', <AnvilIcon />)}
          {nav(null, 'Home', <Swords />)}
          {nav('fuse', 'Fuse', <Crystals />)}
          {nav('gear', 'Gear', <Bag />)}
        </nav>
        <div className="toast" role="status">{toast && <p key={toast.n}>{toast.text}</p>}</div>
      </div>
      {reveal && <Reveal save={save} setSave={setSave} {...reveal} onClose={() => setReveal(null)} onGive={give} />}
    </div>
  )
}

function Stage({ save, index, setStage, onBattle, rails }: { save: Save; index: number; setStage: (n: number) => void; onBattle: () => void; rails: ReactNode }) {
  const stage = STAGES[index], locked = index > save.cleared, beaten = index < save.cleared
  return (
    <>
      <main className="mid">
        {rails}
        <div className="gate">
          <Gateway stage={index} />
          {stage.enemies.map((e, i) => (
            <figure key={`${index}-${i}`} className={locked ? 'locked' : ''} style={{ left: `${SPOTS[index][i]}%`, bottom: `${LIFT[i]}%`, width: `${stage.boss ? 72 : WIDTHS[e.art]}%` }}>
              <Sprite name={e.art} tint={e.art === 'ooze' && e.element === 'Water'} />
              <figcaption aria-label={`${e.name}, ${e.element}`}><ElementIcon of={e.element} /></figcaption>
            </figure>
          ))}
        </div>
      </main>
      <div className="pick">
        <button disabled={index === 0} onClick={() => setStage(index - 1)} aria-label="Previous stage"><Arrow /></button>
        <div>
          <p>{stage.label}</p>
          <h1>{stage.name}</h1>
          <p>{beaten ? 'Your chest fills faster' : locked ? `Win ${STAGES[index - 1].name} first` : `Rating ${Math.round(teamPower(save) * 100)}. Auto needs about ${stage.need.auto}`}</p>
        </div>
        <button disabled={index === STAGES.length - 1} onClick={() => setStage(index + 1)} aria-label="Next stage"><Arrow /></button>
      </div>
      <button className="btn" disabled={locked || beaten} onClick={onBattle}>{locked ? 'Locked' : beaten ? 'Beaten' : 'Battle'}</button>
    </>
  )
}
