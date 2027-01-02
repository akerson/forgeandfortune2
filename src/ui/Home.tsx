import { useCallback, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { STAGES, type HeroId } from '../rules/content'
import { CHEST, LEVEL, SHOP, STATIONS, built, canBuild, chestAt, chestCap, clock, collect, equip, finishBuild, nextGoal, ready, same, spares, upgradeFor, waiting, type Finished, type Save, type Station } from '../rules/economy'
import { slotOf, type GearType, type Piece, type Slot } from '../rules/items'
import { Dot, ElementIcon, GOOD_NAMES, GoodArt, Sprite, brief, changes, duration, percent, useNow, vars } from './bits'
import { CraftScreen } from './Craft'
import { Gateway } from './Gateway'
import { GearScreen, ItemScreen, type Looking } from './Gear'
import { HeroScreen } from './Heroes'
import { AnvilIcon, Arrow, Bag, Chest, Cog, FurnaceIcon, Helm, Motes, Scroll, Swords, TINTS } from './icons'
import { FreshWork } from './Reveal'
import { STATION_ICONS, ShopScreen } from './Shop'
import { ChestScreen } from './Stash'
import { SettingsScreen } from './Settings'

/** Every screen but the home screen, which is null. */
export type Tab = 'chest' | 'heroes' | 'forge' | 'shop' | 'gear' | 'item' | 'settings'
export type SetSave = Dispatch<SetStateAction<Save>>
/** A piece that was just put on, so its slot can show it. */
export type Fresh = { slot: Slot; gains: string[]; n: number } | null

// Where each enemy stands in the gateway, front one first, and how wide it is drawn. Both are percentages.
// LIFT is how far up from the bottom each one stands, so they do not line up.
const SPOTS = [[24, 50], [10, 36, 60], [17, 42], [14, 40], [14]], LIFT = [13, 9, 11]
const WIDTHS: Record<string, number> = { ooze: 25, bee: 31, minimush: 27, spider: 42, scout: 33, oak: 50 }

type Props = { save: Save; setSave: SetSave; stage: number; setStage: (n: number) => void; tab: Tab | null; setTab: (t: Tab | null) => void; onBattle: () => void }

export function Home({ save, setSave, stage: index, setStage, tab, setTab, onBattle }: Props) {
  const now = useNow(1000)
  const [hero, setHero] = useState<HeroId>('revere')
  const [line, setLine] = useState<GearType>('knife')
  const [reveal, setReveal] = useState<{ got: Finished[]; left: number } | null>(null)
  const [fresh, setFresh] = useState<Fresh>(null)
  const [toast, setToast] = useState<{ text: string; n: number; undo?: () => void } | null>(null)
  const [looking, setLooking] = useState<Looking | null>(null)
  const current = Math.min(save.cleared, STAGES.length - 1)
  const [station, setStation] = useState<Station>(() => STATIONS.find((x) => canBuild(save, x)) ?? save.build?.station ?? 'anvil')
  const { hours } = chestAt(save, now), cap = chestCap(save), up = built(save, now), done = ready(save, now).reduce((a, b) => a + b, 0)
  const working = save.slots.map((_, i) => waiting(save, i, now)[0]).filter(Boolean).sort((a, b) => a.end - b.end)

  const say = (text: string, undo?: () => void) => setToast({ text, n: Date.now(), undo })
  const go = (t: Tab | null) => { setFresh(null); setToast(null); setTab(t) }
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t) } }, [toast])
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape' && !reveal) go(null) }
    addEventListener('keydown', close)
    return () => removeEventListener('keydown', close)
  }, [reveal])

  const closeReveal = useCallback(() => setReveal(null), [])
  const open = () => {
    const r = collect(save, Date.now())
    if (!r.got.length) { if (r.left) { go('gear'); say('Your bag is full. Sell something to make room.') } return }
    setSave(r.save)
    setReveal({ got: r.got, left: r.left })
  }
  /** Takes the new level of whatever was being improved. */
  const finish = () => {
    const at = save.build!.station, { name, does } = SHOP[at]
    setSave((s) => finishBuild(s, Date.now()))
    setStation(at)
    go('shop')
    say(`${name} is now level ${save.shop[at] + 1}. ${does[save.shop[at]]}.`)
  }
  /** Puts a piece on a hero and shows it landing. */
  const give = (h: HeroId, p: Piece) => {
    const slot = slotOf(p.id), gains = changes(save, p, save.heroes[h][slot]).filter((x) => x.up).map((x) => x.text)
    setSave((s) => equip(s, h, p))
    setHero(h)
    setFresh({ slot, gains, n: Date.now() })
    setToast(null)
    setTab('heroes')
  }
  const look = (x: Looking) => { setLooking(x); setFresh(null); setTab('item') }
  // A piece can leave while its page is open, for example by being sold.
  const shown = looking && (looking.hero ? same(save.heroes[looking.hero][slotOf(looking.p.id)], looking.p) : spares(save).some((p) => same(p, looking.p))) ? looking : null
  const craftLine = (t: GearType) => { setLine(t); go('forge') }
  const follow = () => {
    const goal = nextGoal(save, now, current)
    // The hint is about the newest stage, so show that one.
    if (goal.go === 'battle') { setStage(current); say(goal.text); return }
    if (goal.go === 'forge' && done) return open()
    if (goal.go === 'shop' && up) return finish()
    if (goal.station) setStation(goal.station)
    if (goal.hero) setHero(goal.hero)
    if (goal.line) setLine(goal.line)
    go(goal.go)
    say(goal.text)
  }

  const badges: Partial<Record<Tab, boolean>> = {
    heroes: save.gold >= LEVEL.gold || spares(save).some((p) => upgradeFor(save, p)),
    forge: done > 0 || working.length < save.slots.length,
    shop: up || STATIONS.some((x) => canBuild(save, x)),
  }
  const nav = (t: Tab | null, label: string, icon: ReactNode) => (
    <button aria-current={tab === t || (tab === 'item' && t === (shown?.hero ? 'heroes' : 'gear')) ? 'page' : undefined} onClick={() => go(t)}>
      <i>{icon}</i>{label}<Dot show={tab !== t && !!t && !!badges[t]} />
    </button>
  )
  const tint = { chest: '#7a45d6', heroes: `var(--${hero})`, forge: '#4a2236', shop: '#8a5a2c', gear: '#2f7f86', item: '#2f7f86', settings: '#33407a' }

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
                <i><Chest /></i>Chest<small>{hours >= cap ? 'Full' : `${Math.floor(hours)}h of ${cap}h`}</small><Dot show={hours >= CHEST.nudge} />
              </button>
              <button onClick={() => (done ? open() : go('forge'))}>
                <i><AnvilIcon /></i>Craft<small>{done ? `${done} ready` : working[0] ? duration((working[0].end - clock(save, now)) / 3_600_000) : 'Empty'}</small><Dot show={done > 0} />
              </button>
            </div>
            <div className="rail right">
              <button onClick={follow}><i><Scroll /></i>Next up</button>
              <button onClick={() => (up ? finish() : go('shop'))}>
                <i>{STATION_ICONS[save.build?.station ?? 'furnace']}</i>Workshop<small>{up ? 'Built!' : save.build ? duration((save.build.end - clock(save, now)) / 3_600_000) : 'Idle'}</small><Dot show={up} />
              </button>
            </div>
          </>
        } />}
        {tab === 'chest' && <ChestScreen save={save} setSave={setSave} now={now} onDone={() => { go(null); say('Collected') }} />}
        {tab === 'heroes' && <HeroScreen save={save} setSave={setSave} hero={hero} setHero={(h) => { setFresh(null); setHero(h) }} fresh={fresh} onGive={give} onCraft={craftLine} onLook={(p) => look({ p, hero })} />}
        {tab === 'forge' && <CraftScreen save={save} setSave={setSave} now={now} line={line} setLine={setLine} onCollect={open} />}
        {tab === 'shop' && <ShopScreen save={save} setSave={setSave} now={now} at={station} setAt={setStation} say={say} onFinish={finish} />}
        {(tab === 'gear' || (tab === 'item' && !shown)) && <GearScreen save={save} setSave={setSave} say={say} onOpen={(p) => look({ p, hero: null })} />}
        {tab === 'item' && shown && <ItemScreen save={save} setSave={setSave} say={say} at={shown} onLook={look} onBack={() => setTab(shown.hero ? 'heroes' : 'gear')} onGive={give} onCraft={craftLine} />}
        {tab === 'settings' && <SettingsScreen save={save} setSave={setSave} onReset={() => { setStage(0); go(null) }} />}

        <nav aria-label="Menu">
          {nav('heroes', 'Heroes', <Helm />)}
          {nav('forge', 'Craft', <AnvilIcon />)}
          {nav(null, 'Home', <Swords />)}
          {nav('gear', 'Gear', <Bag />)}
          {nav('shop', 'Workshop', <FurnaceIcon />)}
        </nav>
        <div className="toast" role="status">{toast && <p key={toast.n}>{toast.text}{toast.undo && <button onClick={() => { toast.undo!(); setToast(null) }}>Undo</button>}</p>}</div>
      </div>
      {reveal && <FreshWork save={save} {...reveal} onClose={closeReveal} onGive={give} />}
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
          <p>{beaten ? 'Your chest fills faster' : locked ? `Win ${STAGES[index - 1].name} first` : stage.id in save.best ? `Best try left ${percent(save.best[stage.id])} of their health` : 'Not tried yet'}</p>
        </div>
        <button disabled={index === STAGES.length - 1} onClick={() => setStage(index + 1)} aria-label="Next stage"><Arrow /></button>
      </div>
      <button className="btn" disabled={locked || beaten} onClick={onBattle}>{locked ? 'Locked' : beaten ? 'Beaten' : 'Battle'}</button>
    </>
  )
}
