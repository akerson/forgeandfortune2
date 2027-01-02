import { useEffect } from 'react'
import { HEROES, type HeroId } from '../rules/content'
import { gearWorth, stockOf, upgradeFor, type Finished, type Save } from '../rules/economy'
import { QUALITIES, blueprint, pieceName, type Piece, type Quality } from '../rules/items'
import { Mastery, PieceTile } from './bits'
import { Motes } from './icons'

/** Everything that just finished. It is already in the bag, so closing loses nothing. */
export function FreshWork({ save, got, left, onClose, onGive }: { save: Save; got: Finished[]; left: number; onClose: () => void; onGive: (h: HeroId, p: Piece) => void }) {
  // Closes on Escape, before the screen behind hears it.
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose() } }
    addEventListener('keydown', close, true)
    return () => removeEventListener('keydown', close, true)
  }, [onClose])
  // Offers the piece that would help someone most.
  const offers = got.flatMap((g) => g.qs.map((q) => ({ id: g.id, q }))).flatMap((p) => { const hero = stockOf(save, p.id)[p.q] ? upgradeFor(save, p) : undefined; return hero ? [{ p, hero }] : [] })
  const best = offers.sort((a, b) => gearWorth(b.hero, b.p) - gearWorth(a.hero, a.p))[0]
  return (
    <div className={`scr rev fresh q${Math.max(...got.map((g) => g.qs[0]))}`} role="dialog" aria-label="Finished work">
      <div className="flash" /><div className="rays" /><Motes />
      <h1>Fresh from the forge</h1>
      <div className="haulup">
        {got.map((g) => (
          <div className="line" key={g.id}>
            <PieceTile p={{ id: g.id, q: g.qs[0] }} className="new" note={g.qs.length > 1 ? `x${g.qs.length}` : undefined} />
            <span>
              <b>{blueprint(g.id).name}</b>
              <small className="got">{([3, 2, 1, 0] as Quality[]).filter((q) => g.qs.includes(q)).map((q) => <span key={q} className={`w${q}`}>{g.qs.length > 1 && `${g.qs.filter((x) => x === q).length} `}{QUALITIES[q]}</span>)}</small>
              <Mastery n={g.to} from={g.from} />
              {g.news.length ? g.news.map((x) => <small className="win" key={x}>{x}</small>) : <small>Made {g.to} so far</small>}
            </span>
          </div>
        ))}
      </div>
      <div className="low">
        {left > 0 && <p>Your bag is full. {left} more {left > 1 ? 'are' : 'is'} waiting.</p>}
        {best && <p>{HEROES[best.hero].name} could use the {pieceName(best.p)}</p>}
        <div className="row">
          <button className={`btn ${best ? 'alt' : ''}`} onClick={onClose}>Done</button>
          {best && <button className="btn" onClick={() => { onClose(); onGive(best.hero, best.p) }}>Give to {HEROES[best.hero].name}</button>}
        </div>
      </div>
    </div>
  )
}
