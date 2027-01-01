// The chest, fusing and spare gear.
import { useEffect, useState } from 'react'
import { HEROES, STAGES, type HeroId } from '../rules/content'
import { CHEST, FUSE, canFuse, chestAt, fuse, openChest, perDay, same, spares, upgradeFor, whole, type Save } from '../rules/economy'
import { GAINS, GOODS, blueprint, pieceName, piecePower, slotOf, type Piece, type Quality } from '../rules/items'
import { GOOD_NAMES, Gains, GoodArt, PieceArt, PieceTile, Tile, brag, brief, duration, fine, percent } from './bits'
import { wearers } from './Forge'
import type { SetSave } from './Home'

export function ChestScreen({ save, setSave, now, onDone }: { save: Save; setSave: SetSave; now: number; onDone: () => void }) {
  const { goods, hours } = chestAt(save, now), rate = perDay(save.cleared), full = hours >= CHEST.cap, next = STAGES[save.cleared]
  const shown = GOODS.filter((g) => rate[g] || whole(goods[g])), any = GOODS.some((g) => whole(goods[g]))
  return (
    <>
      <main className="mid"><div className="rays" /><div className="loot">{shown.map((g) => <Tile key={g} mat note={`+${brief(whole(goods[g]))}`} label={`${whole(goods[g])} ${GOOD_NAMES[g]}, ${rate[g]} a day`}><GoodArt of={g} /></Tile>)}</div></main>
      <div className="who">
        <h1>{full ? 'Chest full' : 'Filling up'}</h1>
        <p>{full ? 'Collect it to start it filling again' : `Full in ${duration(CHEST.cap - hours)}`}</p>
      </div>
      <i className="meter"><i style={{ width: percent(hours / CHEST.cap) }} /></i>
      {next ? <p className="tip">Beating {next.name} adds <Gains goods={GAINS[next.id]} /> a day</p> : <p className="tip">Every stage is beaten, so it fills as fast as it can</p>}
      <button className="btn" disabled={!any} onClick={() => { setSave((s) => openChest(s, Date.now()).save); onDone() }}>{any ? 'Collect' : 'Nothing yet'}</button>
    </>
  )
}

const Nothing = ({ title, text }: { title: string; text: string }) => <main className="mid"><div className="who"><h1>{title}</h1><p>{text}</p></div></main>

export function FuseScreen({ save, setSave, onFused }: { save: Save; setSave: SetSave; onFused: (p: Piece) => void }) {
  const [sel, setSel] = useState<Piece | null>(null)
  const [joining, setJoining] = useState<Piece | null>(null)
  const items = spares(save).filter((p) => p.q < 3).sort((a, b) => Number(canFuse(save, b)) - Number(canFuse(save, a)) || b.n - a.n)
  useEffect(() => {
    if (!joining) return
    const t = setTimeout(() => { setSave((s) => fuse(s, joining)); setJoining(null); onFused({ id: joining.id, q: (joining.q + 1) as Quality }) }, 650)
    return () => clearTimeout(t)
  }, [joining])

  const p = items.find((x) => same(sel, x)) ?? items[0]
  if (!p) return <Nothing title="Nothing to fuse" text={`${FUSE} of the same piece and quality become 1 better one`} />
  const ok = p.n >= FUSE, better = { id: p.id, q: (p.q + 1) as Quality }
  return (
    <>
      <main className="mid">
        <div className={`trio ${ok ? '' : 'few'} ${joining ? 'joining' : ''}`}>
          <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 10L50 57L12 82M50 57L88 82" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="3 3" fill="none" /></svg>
          {Array.from({ length: FUSE }, (_, i) => <Tile key={i} q={p.q} empty={i >= p.n} label={i < p.n ? pieceName(p) : 'Missing'}><PieceArt id={p.id} /></Tile>)}
          <div className={`core q${better.q}`}><PieceArt id={p.id} /></div>
        </div>
      </main>
      <div className="who">
        <h1 className="long">{pieceName(better)}</h1>
        <p>{!ok ? `Needs ${FUSE - p.n} more ${pieceName(p)}` : piecePower(p) ? <>+{fine(piecePower(p))} to <b>+{fine(piecePower(better))}</b> power</> : brag(better)}</p>
      </div>
      <div className="strip" role="group" aria-label="Spare gear">
        {items.map((x) => <PieceTile key={`${x.id}${x.q}`} p={x} on={x === p} note={`${Math.min(x.n, FUSE)}/${FUSE}`} good={x.n >= FUSE} label={`${pieceName(x)}, ${x.n} spare`} onClick={() => { if (!joining) setSel(x) }} />)}
      </div>
      <button className="btn" disabled={!ok || !!joining} onClick={() => { setSel(p); setJoining({ id: p.id, q: p.q }) }}>Fuse</button>
    </>
  )
}

export function GearScreen({ save, onGive }: { save: Save; onGive: (h: HeroId, p: Piece) => void }) {
  const [sel, setSel] = useState<Piece | null>(null)
  const items = spares(save), p = items.find((x) => same(sel, x)) ?? items.find((x) => upgradeFor(save, x)) ?? items[0]
  const part = (g: 'iron' | 'wood' | 'cloth' | 'silk' | 'heartwood') => {
    const n = g === 'silk' || g === 'heartwood' ? save.parts[g] : save.bag[g]
    return <span key={g} role="img" aria-label={`${n} ${GOOD_NAMES[g]}`}><GoodArt of={g} />{brief(n)}</span>
  }
  const parts = <div className="sides parts"><div>{(['iron', 'wood', 'cloth'] as const).map(part)}</div><div>{(['silk', 'heartwood'] as const).map(part)}</div></div>
  if (!p) return <>{parts}<Nothing title="No spare gear" text="Pieces nobody is wearing show up here" /></>
  const better = upgradeFor(save, p), hero = better ?? wearers(save, p.id).find((h) => !same(save.heroes[h][slotOf(p.id)], p)), worn = hero && save.heroes[hero][slotOf(p.id)]
  return (
    <>
      <main className="mid">{parts}<div className={`show q${p.q}`} key={`${p.id}${p.q}`}><PieceArt id={p.id} /></div></main>
      <div className="who">
        <h1 className="long">{pieceName(p)}</h1>
        <p><b>{brag(p)}</b>{hero && (worn ? `. ${HEROES[hero].name} has ${blueprint(p.id).trinket ? `the ${blueprint(worn.id).name}` : `+${fine(piecePower(worn))}`}` : `. ${HEROES[hero].name} has nothing there`)}</p>
      </div>
      <div className="grid" role="group" aria-label="Spare gear">{items.map((x) => <PieceTile key={`${x.id}${x.q}`} p={x} on={x === p} note={x.n > 1 ? x.n : undefined} label={`${pieceName(x)}, ${x.n} spare`} onClick={() => setSel(x)} />)}</div>
      <button className={`btn ${better ? '' : 'plain'}`} disabled={!hero} onClick={() => hero && onGive(hero, { id: p.id, q: p.q })}>{hero ? `${better ? 'Give to' : 'Swap to'} ${HEROES[hero].name}` : 'Everyone has one'}</button>
    </>
  )
}
