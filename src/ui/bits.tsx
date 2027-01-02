import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { BEATS, HEROES, beatenBy, damageTaken, type Element, type HeroId } from '../rules/content'
import { MARKS, boost, elementOf, owned, type Save } from '../rules/economy'
import { GOODS, PARTS, QUALITIES, STATS, STAT_NAMES, blueprint, pieceName, pieceStats, slotOf, trinketOf, type Good, type Goods, type Part, type Piece, type Quality, type Stat } from '../rules/items'

export const art = (name: string) => `./art/${name}`
const ICONS: Record<Element, string> = { Fire: 'fire.png', Water: 'water.png', Nature: 'nature.png' }
/** Lets inline styles set CSS variables. */
export const vars = (v: Record<`--${string}`, string | number>) => v as CSSProperties

export const Px = ({ src, alt = '' }: { src: string; alt?: string }) => <img className="px" src={art(src)} alt={alt} />
export const ElementIcon = ({ of }: { of: Element }) => <img className="px el" src={art(ICONS[of])} alt={of} />
export const PieceArt = ({ id }: { id: string }) => <Px src={`${id}.png`} />

export const GOOD_NAMES: Record<Good, string> = { gold: 'Gold', iron: 'Iron', wood: 'Wood', cloth: 'Cloth', ...PARTS }
const FILES: Record<Good, string> = { gold: 'gold.png', iron: 'iron.svg', wood: 'wood.svg', cloth: 'cloth.svg', fire: 'fire-crystal.png', water: 'water-crystal.png', silk: 'silk.png', heartwood: 'heartwood.png' }
export const GoodArt = ({ of }: { of: Good | Part }) => <Px src={FILES[of]} />
/** What beating a stage adds to the chest each day. */
export const Gains = ({ goods }: { goods: Partial<Goods> }) => (
  <span className="gains">{GOODS.filter((g) => goods[g]).map((g) => <span key={g} role="img" aria-label={`${goods[g]} ${GOOD_NAMES[g]}`}><GoodArt of={g} />+{goods[g]}</span>)}</span>
)
/** Large counts in little room: 1240 becomes 1.2k. */
export const brief = (n: number) => (n < 1000 ? `${n}` : n < 10000 ? `${Math.floor(n / 100) / 10}k` : `${Math.floor(n / 1000)}k`)

export const Dot = ({ show }: { show: boolean }) => (show ? <span className="dot" role="img" aria-label="Something to do">!</span> : null)

/** A framed square. The frame's colour is the quality. */
export const Tile = ({ q, mat, empty, on, note, good, label, onClick, disabled, children, className = '', expanded }: {
  q?: Quality; mat?: boolean; empty?: boolean; on?: boolean; note?: ReactNode; good?: boolean; label: string; onClick?: () => void; disabled?: boolean; children: ReactNode; className?: string; expanded?: boolean
}) => {
  const cls = `slot ${mat ? 'mat' : empty ? 'none' : `q${q ?? 0}`} ${on ? 'sel' : ''} ${className}`
  const inside = <>{children}{note !== undefined && <b className={good ? 'good' : ''}>{note}</b>}</>
  return onClick
    ? <button className={cls} aria-label={label} aria-pressed={on} aria-expanded={expanded} disabled={disabled} onClick={onClick}>{inside}</button>
    : <span className={cls} role="img" aria-label={label}>{inside}</span>
}

/** A panel over the bottom of the screen, for details that do not need to be seen all the time. */
export function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    // Runs before the screen's own Escape, which would leave the whole screen.
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose() } }
    addEventListener('keydown', close, true)
    return () => removeEventListener('keydown', close, true)
  }, [onClose])
  return (
    <>
      <button className="shade" onClick={onClose} aria-label="Close" tabIndex={-1} />
      <section className="sheet" role="dialog" aria-label={title}>
        <header><h2>{title}</h2><button onClick={onClose} aria-label="Close">✕</button></header>
        <div>{children}</div>
      </section>
    </>
  )
}

export const percent = (n: number) => `${Math.round(n * 100)}%`
/** Small bonuses need the decimal. */
export const fine = (n: number) => `${Math.round(n * 1000) / 10}%`
const signed = (k: Stat, n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n)}${k === 'crit' ? '%' : ''} ${STAT_NAMES[k]}`
/** How a hero's stats change if this piece replaces the one they wear. */
export const changes = (s: Save, p: Piece, worn: Piece | null) => {
  const a = pieceStats(p, boost(s, p.id)), b = pieceStats(worn, boost(s, p.id))
  return STATS.map((k) => ({ k, n: (a[k] ?? 0) - (b[k] ?? 0) })).filter((x) => x.n).map(({ k, n }) => ({ text: signed(k, n), up: n > 0 }))
}
/** What giving a hero this piece would change, next to what they wear now. */
export function Change({ save, hero, p, worn, bare }: { save: Save; hero: HeroId; p: Piece; worn: Piece | null; bare?: boolean }) {
  const name = HEROES[hero].name, list = changes(save, p, worn)
  if (!worn && !bare) return <>{name} has nothing there</>
  if (blueprint(p.id).trinket) return <>{bare ? brag(save, p) : `${name} has the ${pieceName(worn!)}`}</>
  return <span className="change">{bare ? 'Change' : name}: {list.length ? list.map((x) => <span key={x.text} className={x.up ? 'more' : 'less'}>{x.text}</span>) : 'no change'}</span>
}
/** What a piece does, in a few words. */
export function brag(s: Save, p: Piece) {
  const t = trinketOf(p, boost(s, p.id))
  return t ? { mend: `Heals ${fine(t.amount)} a turn`, swift: `First turn ${percent(t.amount)} sooner`, focus: `Skills ${fine(t.amount)} stronger` }[t.kind] : changes(s, p, null).map((x) => x.text).join(', ')
}
/** What a piece's element does for whoever wears it. */
export function elementText(p: Piece) {
  const e = elementOf(p)
  return !e ? '' : slotOf(p.id) === 'weapon' ? `2x damage to ${BEATS[e]}` : `${percent(1 - damageTaken([e], BEATS[e]))} less damage from ${BEATS[e]}, more from ${beatenBy(e)}`
}
/** What a piece does, in full. */
export function effect(s: Save, p: Piece) {
  const t = trinketOf(p, boost(s, p.id)), element = elementText(p)
  if (t) return { mend: `Heals ${fine(t.amount)} of stamina at the start of each turn`, swift: `First turn comes ${percent(t.amount)} sooner`, focus: `Second and third skills are ${fine(t.amount)} stronger` }[t.kind]
  return `${brag(s, p)}${element && `. ${element}`}`
}
/** How much of something is owned, out of how much is needed. */
export const CostTile = ({ save, of: g, n, calm }: { save: Save; of: Good; n: number; calm?: boolean }) => {
  const own = owned(save, g)
  return <Tile mat className={own < n && !calm ? 'short' : ''} note={`${brief(own)}/${brief(n)}`} label={`${GOOD_NAMES[g]}, ${own} of ${n}`}><GoodArt of={g} /></Tile>
}
/** Tiles split between the left and right of the centre. */
export function Sides({ items }: { items: ReactNode[] }) {
  const half = Math.ceil(items.length / 2)
  return <div className="sides">{[items.slice(0, half), items.slice(half)].map((list, k) => <div key={k}>{list.map((x, i) => <div key={i} className="ing" style={vars({ '--i': k * half + i, '--to': k ? '-36cqw' : '36cqw' })}>{x}</div>)}</div>)}</div>
}
/** A piece's stats in a row of boxes, and what its element does. */
export function StatBox({ save, p }: { save: Save; p: Piece }) {
  const stats = pieceStats(p, boost(save, p.id)), element = elementText(p)
  return (
    <div className="statbox">
      {trinketOf(p) ? <p>{brag(save, p)}</p> : <dl>{STATS.filter((k) => stats[k]).map((k) => <div key={k}><dt>{STAT_NAMES[k]}</dt><dd className={stats[k]! < 0 ? 'less' : ''}>{stats[k]! < 0 && '−'}{Math.abs(stats[k]!)}{k === 'crit' && '%'}</dd></div>)}</dl>}
      {element && <p>{element}</p>}
    </div>
  )
}
/** Progress towards mastering a piece. `from` makes it fill up from an earlier count. */
export function Mastery({ n, from = n }: { n: number; from?: number }) {
  const [shown, setShown] = useState(from), last = MARKS.at(-1)!.at
  useEffect(() => { const t = setTimeout(() => setShown(n), 350); return () => clearTimeout(t) }, [n])
  return <span className="track"><i style={{ width: percent(Math.min(1, shown / last)) }} />{MARKS.map((m) => <b key={m.at} className={shown >= m.at ? 'hit' : ''} style={{ left: percent(m.at / last) }} />)}</span>
}
export const PieceTile = (props: { p: Piece; on?: boolean; note?: ReactNode; good?: boolean; label?: string; onClick?: () => void; className?: string }) => (
  <Tile {...props} q={props.p.q} label={props.label ?? `${QUALITIES[props.p.q]} ${blueprint(props.p.id).name}`}><PieceArt id={props.p.id} /></Tile>
)


export const Sprite = ({ name, tint }: { name: string; tint?: boolean }) => <img className={`sprite ${tint ? 'watery' : ''}`} src={art(`${name}.gif`)} alt="" />

export function useNow(ms: number) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}
export function duration(hours: number) {
  const s = Math.max(1, Math.ceil(hours * 3600))
  if (s < 300) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  const m = Math.max(1, Math.ceil(hours * 60))
  return m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`
}
