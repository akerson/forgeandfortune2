import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { BEATS, beatenBy, damageTaken, type Element } from '../rules/content'
import { elementOf } from '../rules/economy'
import { GOODS, PARTS, QUALITIES, blueprint, piecePower, slotOf, trinketOf, type Good, type Goods, type Part, type Piece, type Quality } from '../rules/items'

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
/** Small bonuses need the decimal: a third of a set can be under 1%. */
export const fine = (n: number) => `${Math.round(n * 1000) / 10}%`
/** What a piece does, in a few words. */
export function brag(p: Piece) {
  const t = trinketOf(p)
  return t ? { mend: `Heals ${fine(t.amount)} a turn`, swift: `First turn ${percent(t.amount)} sooner`, focus: `Skills ${fine(t.amount)} stronger` }[t.kind] : `+${fine(piecePower(p))} power`
}
/** The same in full. */
export function effect(p: Piece) {
  const e = elementOf(p), t = trinketOf(p)
  if (t) return { mend: `Heals ${fine(t.amount)} of stamina at the start of each turn`, swift: `First turn comes ${percent(t.amount)} sooner`, focus: `Second and third skills are ${fine(t.amount)} stronger` }[t.kind]
  const extra = !e ? '' : slotOf(p.id) === 'weapon' ? `. 2x damage to ${BEATS[e]}` : `. ${percent(1 - damageTaken([e], BEATS[e]))} less damage from ${BEATS[e]}, more from ${beatenBy(e)}`
  return `+${fine(piecePower(p))} stamina and power${extra}`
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
