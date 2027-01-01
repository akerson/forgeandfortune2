import { useCallback, useEffect, useState } from 'react'
import { HEROES, HERO_IDS } from '../rules/content'
import { FAST, canCraft, cancel, clock, craft, hoursFor, isUnlocked, missing, odds, plainest, ready, stockOf, totalOf, upNext, waiting, type Save } from '../rules/economy'
import { LINES, PART_IDS, QUALITIES, RESOURCES, before, blueprint, canUse, lineOf, pieceName, piecePower, plural, slotOf, type GearType, type Quality } from '../rules/items'
import { GOOD_NAMES, GoodArt, Panel, PieceArt, PieceTile, Tile, brag, brief, duration, effect, fine, percent, vars } from './bits'
import type { SetSave } from './Home'
import { Anvil, Arrow, Hammer, Hearth, Lock } from './icons'

const STRIKE_MS = 1900
type Props = { save: Save; setSave: SetSave; now: number; line: GearType; setLine: (t: GearType) => void; onReveal: () => void }

/** Who would wear this, whoever has the weakest piece in its slot first. */
export const wearers = (save: Save, id: string) => HERO_IDS.filter((h) => canUse(h, id)).sort((a, b) => piecePower(save.heroes[a][slotOf(id)]) - piecePower(save.heroes[b][slotOf(id)]))

export function ForgeScreen({ save, setSave, now, line, setLine, onReveal }: Props) {
  const t = clock(save, now)
  const [panel, setPanel] = useState<'jobs' | 'piece' | null>(null)
  const close = useCallback(() => setPanel(null), [])
  const [chosen, setChosen] = useState<string | null>(null)
  const [picks, setPicks] = useState<Quality[] | null>(null)
  const [strike, setStrike] = useState(0)
  useEffect(() => { if (strike) { const x = setTimeout(() => setStrike(0), STRIKE_MS); return () => clearTimeout(x) } }, [strike])

  const blueprints = lineOf(line)
  // Open on the furthest piece that can be made right now.
  const b = blueprints.find((x) => x.id === chosen) ?? [...blueprints].reverse().find((x) => canCraft(save, x)) ?? [...blueprints].reverse().find((x) => isUnlocked(save, x))!
  const unlocked = isUnlocked(save, b), prev = before(b), short = missing(save, b), able = unlocked && !short.length
  // Picks go stale when their pieces are used up.
  const have = b.uses ? stockOf(save, b.uses.id) : null
  const valid = picks && b.uses && picks.length === b.uses.n && picks.every((q) => picks.filter((x) => x === q).length <= have![q])
  const used = valid ? picks : plainest(save, b), chances = odds(used ?? [])
  const choose = (id: string | null) => { setChosen(id); setPicks(null); setStrike(0) }
  const turn = (by: number) => { setLine(LINES[(LINES.indexOf(line) + by + LINES.length) % LINES.length]); choose(null) }
  const swap = (i: number) => {
    if (!used || !have) return
    for (let step = 1; step <= 4; step++) {
      const q = ((used[i] + step) % 4) as Quality, next = used.map((x, n) => (n === i ? q : x))
      if (next.filter((x) => x === q).length <= have[q]) { setPicks(next); return }
    }
  }
  const make = (times: number) => {
    setChosen(b.id)
    setStrike(Date.now())
    setSave((s) => { for (let i = 0; i < times; i++) s = craft(s, b.id, Date.now(), times === 1 ? used ?? undefined : undefined); return s })
  }

  const needs = [
    ...Array.from({ length: used ? b.uses?.n ?? 0 : 1 }, (_, i) => b.uses && (used
      ? <PieceTile p={{ id: b.uses.id, q: used[i] }} label={`Ingredient: ${pieceName({ id: b.uses.id, q: used[i] })}. Tap to swap.`} onClick={() => swap(i)} />
      : <Tile mat className="short" note={`${totalOf(save, b.uses.id)}/${b.uses.n}`} label={`${blueprint(b.uses.id).name}, ${totalOf(save, b.uses.id)} of ${b.uses.n}`}><PieceArt id={b.uses.id} /></Tile>)),
    ...[...RESOURCES.map((g) => ({ g, n: b.cost[g], own: save.bag[g] })), ...PART_IDS.map((g) => ({ g, n: b.parts?.[g], own: save.parts[g] }))].map(({ g, n, own }) => n && (
      <Tile mat className={own < n && !strike ? 'short' : ''} note={`${brief(own)}/${n}`} label={`${GOOD_NAMES[g]}, ${own} of ${n}`}><GoodArt of={g} /></Tile>
    )),
  ].filter(Boolean)
  const half = Math.ceil(needs.length / 2)
  const side = (from: number, to: number) => <div>{needs.slice(from, to).map((x, i) => <div key={i} className="ing" style={vars({ '--i': from + i, '--to': from ? '-36cqw' : '36cqw' })}>{x}</div>)}</div>

  const users = HERO_IDS.filter((h) => HEROES[h].weapon === line).map((h) => HEROES[h].name).join(', ')
  const first = wearers(save, b.id)[0], worn = save.heroes[first][slotOf(b.id)], made = save.crafted[b.id] ?? 0
  const left = b.after ? b.after - (save.crafted[prev!.id] ?? 0) : 0

  return (
    <>
      <div className="jobs">
        {save.slots.map((jobs, i) => {
          const going = waiting(save, i, now), job = going[0], finished = ready(save, now)[i]
          return (
            <button key={i} className={finished ? 'done' : ''} aria-label={`Slot ${i + 1}: ${finished ? `${finished} finished, tap to reveal` : job ? `${blueprint(job.id).name}, ${duration((job.end - t) / 3_600_000)} left` : 'empty'}`} onClick={() => (finished ? onReveal() : setPanel('jobs'))}>
              <i>{finished ? '?' : job && <PieceArt id={job.id} />}</i>{finished ? 'Reveal' : job ? duration((job.end - t) / 3_600_000) : 'Empty'}{jobs.length > finished + 1 && <b>+{jobs.length - finished - 1}</b>}
            </button>
          )
        })}
      </div>
      <main className={`mid ${strike ? 'busy' : able ? '' : 'cold'}`}>
        <div className="sides" key={`s${strike}`}>{side(0, half)}{side(half, needs.length)}</div>
        <div className="fire">
          <Hearth />
          <div className="work" key={`w${strike}${b.id}`}><Anvil /><PieceArt id={b.id} />{strike > 0 && <Hammer />}</div>
        </div>
      </main>
      <div className="pick">
        <button onClick={() => turn(-1)} aria-label="Previous kind of gear"><Arrow /></button>
        <div>
          <p className="kind">{line}{users && ` for ${users}`}</p>
          <h1>{b.name}</h1>
          {!unlocked ? <p className="bad">Make {left} more {left === 1 ? prev!.name : plural(prev!.name)} to unlock</p>
            : short.length && !strike ? <p className="bad">Need {short[0].n} more {short[0].what.toLowerCase()}</p>
            : <p><b>{brag({ id: b.id, q: 0 })}</b>{slotOf(b.id) !== 'trinket' && `. ${HEROES[first].name} has ${worn ? `+${fine(piecePower(worn))}` : 'none'}`}</p>}
        </div>
        <button onClick={() => turn(1)} aria-label="Next kind of gear"><Arrow /></button>
      </div>
      <button className="odds" onClick={() => setPanel('piece')}>
        <span className="bar">{chances.map((c, q) => <i key={q} className={`q${q}`} style={{ flex: c }} />)}</span>{percent(1 - chances[0])} chance of better quality <span className="info">i</span>
      </button>
      <div className="bps" role="group" aria-label="Blueprints">
        {blueprints.map((x) => {
          const ok = isUnlocked(save, x), n = totalOf(save, x.id)
          return (
            <button key={x.id} className={`${x.element ?? ''} ${ok ? '' : 'locked'}`} aria-pressed={x === b} aria-label={`${x.name}${ok ? `, have ${n}` : ', locked'}`} onClick={() => choose(x.id)}>
              <PieceArt id={x.id} />{ok ? n > 0 && <b>{n}</b> : <i><Lock /></i>}
            </button>
          )
        })}
      </div>
      <div className="row">
        {!b.uses && <button className="btn alt small" disabled={!able} onClick={() => make(5)} aria-label="Craft 5">x5</button>}
        <button className="btn" disabled={!able} onClick={() => make(1)}>Craft <small>{duration(hoursFor(save, b))}</small></button>
      </div>

      {panel === 'jobs' && <Jobs save={save} setSave={setSave} now={now} onClose={close} />}
      {panel === 'piece' && (
        <Panel title={b.name} onClose={close}>
          <p>{effect({ id: b.id, q: 0 })}</p>
          <ol className="chances" aria-label="Chance of each quality">{QUALITIES.map((name, q) => <li key={name} className={`q${q}`}><b>{percent(chances[q])}</b>{name}</li>)}</ol>
          {b.uses && <p className="note">Better ingredients raise your odds. Tap one to swap it.</p>}
          <p className="note">{made < FAST.after ? `Made ${made} of ${FAST.after}. After that, it takes half the time.` : `Made ${made}, so it takes half the time.`}</p>
        </Panel>
      )}
    </>
  )
}

function Jobs({ save, setSave, now, onClose }: { save: Save; setSave: SetSave; now: number; onClose: () => void }) {
  const t = clock(save, now), queued = new Set(upNext(save, now).map((x) => x.job))
  const jobs = save.slots.flatMap((_, slot) => waiting(save, slot, now).map((job) => ({ job, slot }))).sort((a, b) => a.job.end - b.job.end)
  return (
    <Panel title="In the forge" onClose={onClose}>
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
