import { useCallback, useEffect, useState } from 'react'
import { HEROES, HERO_IDS } from '../rules/content'
import { MARKS, canCraft, cancel, clock, craft, isUnlocked, madeOf, missing, odds, opens, ready, recipe, stockOf, totalOf, upNext, waiting, type Save } from '../rules/economy'
import { LINES, PART_IDS, QUALITIES, QUALITY_TIMES, RESOURCES, before, blueprint, lineOf, plural, type GearType } from '../rules/items'
import { CostTile, Mastery, Panel, PieceArt, Sides, StatBox, Tile, duration, percent } from './bits'
import type { SetSave } from './Home'
import { Anvil, Arrow, Hammer, Hearth, Lock } from './icons'

const STRIKE_MS = 1900, MOST = 9
const KINDS: Record<GearType, string> = { sword: 'Swords', staff: 'Staffs', knife: 'Knives', head: 'Caps', chest: 'Vests', boots: 'Boots', trinket: 'Trinkets' }
const usersOf = (t: GearType) => HERO_IDS.filter((h) => HEROES[h].weapon === t).map((h) => HEROES[h].name).join(', ')
type Props = { save: Save; setSave: SetSave; now: number; line: GearType; setLine: (t: GearType) => void; onCollect: () => void }

export function CraftScreen({ save, setSave, now, line, setLine, onCollect }: Props) {
  const t = clock(save, now)
  const [panel, setPanel] = useState<'jobs' | 'piece' | null>(null)
  const close = useCallback(() => setPanel(null), [])
  const [menu, setMenu] = useState(false)
  const [chosen, setChosen] = useState<string | null>(null)
  const [times, setTimes] = useState(1)
  const [strike, setStrike] = useState(0)
  useEffect(() => { if (strike) { const x = setTimeout(() => setStrike(0), STRIKE_MS); return () => clearTimeout(x) } }, [strike])
  useEffect(() => {
    if (!menu) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setMenu(false) } }
    addEventListener('keydown', key, true)
    return () => removeEventListener('keydown', key, true)
  }, [menu])

  const all = lineOf(line), furthest = [...all].reverse()
  // Open on the furthest piece that can be made right now.
  const b = all.find((x) => x.id === chosen) ?? furthest.find((x) => canCraft(save, x)) ?? furthest.find((x) => isUnlocked(save, x))!
  const open = isUnlocked(save, b), prev = before(b), short = missing(save, b), able = open && !short.length, made = madeOf(save, b.id)
  const { cost, used, auto, lacking } = recipe(save, b)
  const choose = (id: string | null) => { setChosen(id); setTimes(1); setStrike(0) }
  const show = (x: GearType) => { setLine(x); choose(null); setMenu(false) }
  const turn = (by: number) => show(LINES[(LINES.indexOf(line) + by + LINES.length) % LINES.length])

  // How many could be paid for, trying them one by one, and when that many would be done.
  const tries = [save]
  while (tries.length <= MOST) { const last = tries.at(-1)!, next = craft(last, b.id, now); if (next === last) break; tries.push(next) }
  const most = tries.length - 1, many = Math.max(1, Math.min(times, most)), old = new Set(save.slots.flat())
  const hours = able ? Math.max(...tries[many].slots.flat().filter((j) => !old.has(j)).map((j) => j.end - t)) / 3_600_000 : 0
  // Four slots only fit side by side with whole hours. Tapping one shows the exact time.
  const time = (h: number) => (save.slots.length > 3 && h >= 1 ? `${Math.floor(h)}h` : duration(h))
  const make = () => { setChosen(b.id); setStrike(Date.now()); setSave((s) => craft(s, b.id, Date.now(), many)); setTimes(1) }

  const needs = [
    b.uses && <Tile mat className={lacking && !strike ? 'short' : ''} note={auto ? 'auto' : `${used.length}/${b.uses.n}`} label={`${blueprint(b.uses.id).name}, ${auto ? 'made for you' : `${used.length} of ${b.uses.n}`}`}><PieceArt id={b.uses.id} /></Tile>,
    ...[...RESOURCES, ...PART_IDS].filter((g) => cost[g]).map((g) => <CostTile key={g} save={save} of={g} n={cost[g]!} calm={strike > 0} />),
  ].filter(Boolean)

  const marks = [...opens(b.id).map((x) => ({ at: x.after!, text: `Opens ${x.name}` })), ...MARKS].sort((x, y) => x.at - y.at), next = marks.find((m) => m.at > made)
  const spare = totalOf(save, b.id), users = usersOf(line)
  // Great and Epic copies are never used up, so say why owning some does not help.
  const fine = b.uses && stockOf(save, b.uses.id).slice(2).some(Boolean)

  return (
    <>
      <button className="lines" aria-expanded={menu} aria-haspopup="menu" onClick={() => setMenu(!menu)}>{KINDS[line]}<i><Arrow /></i></button>
      {menu && (
        <>
          <button className="away" aria-label="Close the menu" tabIndex={-1} onClick={() => setMenu(false)} />
          <div className="drop" role="menu" aria-label="What to craft">
            {LINES.map((x) => {
              const own = lineOf(x), have = own.filter((y) => isUnlocked(save, y))
              return (
                <button key={x} role="menuitemradio" aria-checked={x === line} onClick={() => show(x)}>
                  <PieceArt id={have.at(-1)!.id} /><span><b>{KINDS[x]}</b><small>{usersOf(x) || 'Everyone'}</small></span>{have.length < own.length && <em>{have.length} of {own.length}</em>}
                </button>
              )
            })}
          </div>
        </>
      )}
      <main className={`mid ${strike ? 'busy' : able ? '' : 'cold'}`}>
        <Sides key={`s${strike}`} items={needs} />
        <div className="fire">
          <Hearth />
          <div className="work" key={`w${strike}${b.id}`}><Anvil /><PieceArt id={b.id} />{strike > 0 && <Hammer />}</div>
        </div>
      </main>
      <div className="pick">
        <button onClick={() => turn(-1)} aria-label="Previous kind of gear"><Arrow /></button>
        <div>
          <p className="kind">For {users || 'everyone'}</p>
          <h1>{b.name}</h1>
          {!open ? <p className="bad">Make {b.after! - madeOf(save, prev!.id)} more {b.after! - madeOf(save, prev!.id) === 1 ? prev!.name : plural(prev!.name)}</p>
            : short.length && !strike ? <p className="bad">Need {short[0].n} {lacking && fine ? 'Common or Good' : 'more'} {lacking ? short[0].what : short[0].what.toLowerCase()}</p>
            : <p>{spare ? `${spare} spare in your bag` : 'None in your bag'}</p>}
        </div>
        <button onClick={() => turn(1)} aria-label="Next kind of gear"><Arrow /></button>
      </div>
      <StatBox save={save} p={{ id: b.id, q: 0 }} />
      <button className="marks" onClick={() => setPanel('piece')}><Mastery key={b.id} n={made} />{next ? `Made ${made} of ${next.at}. ${next.text}` : 'Mastered!'} <span className="info">i</span></button>
      <div className="bps" role="group" aria-label="Recipes">
        {all.map((x) => {
          const ok = isUnlocked(save, x)
          return <button key={x.id} className={ok ? '' : 'locked'} aria-pressed={x === b} aria-label={`${x.name}${ok ? '' : ', locked'}`} onClick={() => choose(x.id)}><PieceArt id={x.id} />{!ok && <i><Lock /></i>}</button>
        })}
      </div>
      <div className="row">
        <div className="many">
          <button disabled={many <= 1} onClick={() => setTimes(many - 1)} aria-label="Fewer">−</button><span aria-label={`Make ${many}`}>{many}</span><button disabled={many >= most} onClick={() => setTimes(many + 1)} aria-label="More">+</button>
        </div>
        <button className="btn" disabled={!able} onClick={make}>Craft {able && <small>{duration(hours)}</small>}</button>
      </div>
      <div className={`jobs ${save.slots.length > 3 ? 'four' : ''}`}>
        {save.slots.map((jobs, i) => {
          const going = waiting(save, i, now), job = going[0], finished = ready(save, now)[i], more = going.length - (finished ? 0 : 1)
          return (
            <button key={i} className={finished ? 'done' : ''} aria-label={`Slot ${i + 1}: ${finished ? `${finished} finished, tap to collect` : job ? `${blueprint(job.id).name}, ${duration((job.end - t) / 3_600_000)} left` : 'empty'}`} onClick={() => (finished ? onCollect() : setPanel('jobs'))}>
              <i>{finished ? '✓' : job && <PieceArt id={job.id} />}</i>{finished ? 'Done' : job ? time((job.end - t) / 3_600_000) : 'Empty'}{jobs.length > 0 && more > 0 && <b>+{more}</b>}
            </button>
          )
        })}
      </div>

      {panel === 'jobs' && <Jobs save={save} setSave={setSave} now={now} onClose={close} />}
      {panel === 'piece' && (
        <Panel title={`Mastering the ${b.name}`} onClose={close}>
          {marks.map((m) => <div className="line" key={m.at + m.text}><span><b>{m.text}</b><small>Make {m.at}</small></span><em>{made >= m.at ? 'Yours' : `${made}/${m.at}`}</em></div>)}
          <p className="note">Every copy counts once you collect it, and you keep these for good.</p>
          <dl className="luck" aria-label="Chance of each quality">{odds(save, b.id).map((n, q) => <div key={q} className={`q${q}`}><dt>{QUALITIES[q]}</dt><dd>{percent(n)}</dd><small>{q ? `+${percent(QUALITY_TIMES[q] - 1)} stats` : 'As shown'}</small></div>)}</dl>
          {b.uses && <p className="note">Recipes never use up your Great or Epic pieces.</p>}
        </Panel>
      )}
    </>
  )
}

function Jobs({ save, setSave, now, onClose }: { save: Save; setSave: SetSave; now: number; onClose: () => void }) {
  const t = clock(save, now), queued = new Set(upNext(save, now).map((x) => x.job))
  const jobs = save.slots.flatMap((_, slot) => waiting(save, slot, now).map((job) => ({ job, slot }))).sort((a, b) => a.job.end - b.job.end)
  return (
    <Panel title="Being made" onClose={onClose}>
      {jobs.map(({ job, slot }) => (
        <div className="line" key={`${slot}-${job.end}`}>
          <Tile mat label=""><PieceArt id={job.id} /></Tile>
          <span><b>{blueprint(job.id).name}</b><small>{queued.has(job) ? 'Waiting' : 'Working'}. Done in {duration((job.end - t) / 3_600_000)}</small></span>
          <button className="btn alt small" onClick={() => setSave((s) => cancel(s, slot, job.end, Date.now()))}>Cancel</button>
        </div>
      ))}
      <p className="note">{jobs.length ? 'Cancelling returns everything you paid.' : 'Nothing is being made.'} New pieces go to whichever slot is free soonest, and finished work waits for you.</p>
    </Panel>
  )
}
