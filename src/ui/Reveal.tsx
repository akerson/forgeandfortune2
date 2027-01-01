import { useEffect, useState } from 'react'
import { HEROES, type HeroId } from '../rules/content'
import { equip, stockOf, upgradeFor, type Save } from '../rules/economy'
import { QUALITIES, blueprint, pieceName, piecePower, slotOf, type Blueprint, type Piece } from '../rules/items'
import { PieceArt, PieceTile, brag, fine } from './bits'
import type { SetSave } from './Home'
import { Motes } from './icons'

type Props = { save: Save; setSave: SetSave; got: Piece[]; unlocked: Blueprint[]; onClose: () => void; onGive: (h: HeroId, p: Piece) => void }

/** Finished pieces, one at a time. They are already saved, so closing early loses nothing. */
export function Reveal({ save, setSave, got, unlocked, onClose, onGive }: Props) {
  const [at, setAt] = useState(0)
  const [all, setAll] = useState(false)
  const last = at === got.length - 1, p = got[at]
  const wants = (x: Piece) => (stockOf(save, x.id)[x.q] ? upgradeFor(save, x) : undefined)
  // The full list offers its strongest useful piece.
  const offer = all ? [...got].sort((a, b) => piecePower(b) - piecePower(a)).find(wants) : p, hero = offer && wants(offer)
  const next = () => (last || all ? onClose() : setAt(at + 1))

  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose() } }
    addEventListener('keydown', close, true)
    return () => removeEventListener('keydown', close, true)
  }, [onClose])

  const give = () => {
    if (!offer || !hero) return
    if (last || all) { onClose(); onGive(hero, offer) } else { setSave((s) => equip(s, hero, offer)); next() }
  }
  const worn = hero && offer && save.heroes[hero][slotOf(offer.id)]
  const buttons = (
    <div className="row">
      {hero && <button className="btn alt" onClick={next}>Keep</button>}
      {hero ? <button className="btn" onClick={give}>Give to {HEROES[hero].name}</button> : <button className="btn" onClick={next}>{last || all ? 'Done' : 'Next'}</button>}
    </div>
  )
  const news = (last || all) && unlocked.length > 0 && <p className="unlocked">New blueprint: {unlocked.map((b) => b.name).join(', ')}</p>

  if (all) {
    return (
      <div className="scr rev q0" role="dialog" aria-label="Finished pieces">
        <Motes />
        <div className="loot wide">{got.map((x, i) => <PieceTile key={i} p={x} />)}</div>
        <div className="low"><h1>{got.length} finished</h1>{offer && hero ? <p>{HEROES[hero].name} could use the {pieceName(offer)}</p> : <p>They are in your bag</p>}{news}{buttons}</div>
      </div>
    )
  }
  return (
    <div className={`scr rev q${p.q}`} role="dialog" aria-label="Finished piece" key={at}>
      <div className="flash" /><div className="rays" /><Motes />
      {got.length > 1 && <div className="count">{at + 1} of {got.length}{!last && <button onClick={() => setAll(true)}>Show all</button>}</div>}
      <div className="prize"><PieceArt id={p.id} /></div>
      <div className="low" role="status">
        <div className="pips" role="img" aria-label={`Quality ${p.q + 1} of 4`}>{QUALITIES.map((q, i) => <i key={q} className={i <= p.q ? 'on' : ''} style={{ animationDelay: `${0.6 + i * 0.18}s` }} />)}</div>
        <h1>{QUALITIES[p.q]}{p.q > 0 && '!'}</h1>
        <h2>{blueprint(p.id).name}</h2>
        <p>{hero && piecePower(p) > piecePower(worn ?? null) + 1e-9 ? <>+{fine(piecePower(worn ?? null))} to <b>+{fine(piecePower(p))}</b> power</> : brag(p)}</p>
        {news}{buttons}
      </div>
    </div>
  )
}
