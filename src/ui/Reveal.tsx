import { useEffect, useState } from 'react'
import { HEROES } from '../rules/content'
import { equip, stockOf, upgradeFor, type Save } from '../rules/economy'
import { pieceName, piecePower, type Blueprint, type Piece } from '../rules/items'
import { PieceIcon } from './bits'
import type { SetSave } from './Home'

/** Finished pieces, still wrapped. They are already saved, so closing early loses nothing. */
export function Reveal({ save, setSave, got, unlocked, onClose }: { save: Save; setSave: SetSave; got: Piece[]; unlocked: Blueprint[]; onClose: () => void }) {
  const [shown, setShown] = useState<number[]>([])
  const [all, setAll] = useState(false)
  const [given, setGiven] = useState<string[]>([])
  const over = shown.length === got.length, last = shown.at(-1)
  // Once everything is open, name the best of the batch.
  const named = last === undefined ? null : over ? got.reduce((a, b) => (b.q > a.q ? b : a)) : got[last]
  const show = (i: number) => setShown((s) => (s.includes(i) ? s : [...s, i]))

  useEffect(() => {
    if (!all || over) return
    const t = setTimeout(() => show(got.findIndex((_, i) => !shown.includes(i))), last !== undefined && got[last].q > 1 ? 700 : 220)
    return () => clearTimeout(t)
  }, [all, shown])

  const best = [...got].sort((a, b) => piecePower(b) - piecePower(a)).find((p) => stockOf(save, p.id)[p.q] && upgradeFor(save, p))
  const hero = best && upgradeFor(save, best)

  return (
    <div className="over"><div className="panel reveal" role="dialog" aria-label="Finished pieces">
      <h2>{over ? 'All revealed' : 'Fresh from the forge'}</h2>
      <div className={`tiles ${got.length === 1 ? 'one' : ''}`}>
        {got.map((p, i) => shown.includes(i)
          ? <span key={i} className={`tile open q${p.q}`}><PieceIcon {...p} /></span>
          : <button key={i} className="tile" onClick={() => show(i)} aria-label="Reveal this piece">?</button>)}
      </div>
      <p className={`named q${named?.q ?? 0}`} role="status">{named ? pieceName(named) : 'Tap one to see how it turned out.'}</p>
      {over && unlocked.map((b) => <p className="tip" key={b.id}>New blueprint: <b>{b.name}</b></p>)}
      {given.map((g) => <p className="note" key={g}>{g}</p>)}
      {!over && got.length > 1 && <button className="btn wide" disabled={all} onClick={() => setAll(true)}>Reveal all</button>}
      {over && best && hero && <button className="btn wide" onClick={() => { setSave((s) => equip(s, hero, best)); setGiven((g) => [...g, `${HEROES[hero].name} now has the ${pieceName(best)}.`]) }}>Give {pieceName(best)} to {HEROES[hero].name}</button>}
      {over && <button className={`btn wide ${best ? 'alt' : ''}`} onClick={onClose}>{best ? 'Keep for later' : 'Done'}</button>}
    </div></div>
  )
}
