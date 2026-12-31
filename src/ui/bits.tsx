import type { ReactNode } from 'react'
import type { Element } from '../rules/content'
import { GOODS, PARTS, blueprint, type Good, type Goods, type Part, type Quality } from '../rules/items'

export const art = (name: string) => `./art/${name}`
const ICONS: Record<Element, string> = { Fire: 'fire.png', Water: 'water.png', Nature: 'nature.png', Earth: 'earth.png' }

export const Icon = ({ src, size = 20 }: { src: string; size?: number }) => <img className="px" src={art(src)} alt="" width={size} height={size} />
export const ElementIcon = ({ of, size = 20 }: { of: Element; size?: number }) => <img className="px" src={art(ICONS[of])} alt={of} width={size} height={size} />

/** The tile shows the element, and the frame shows the quality. */
export const PieceIcon = ({ id, q = 0, size = 32 }: { id: string; q?: Quality; size?: number }) => (
  <span className={`gear ${blueprint(id).element ?? 'plain'} q${q}`}><Icon src={`${id}.png`} size={size} /></span>
)
export const PartIcon = ({ of, size = 20 }: { of: Part; size?: number }) => <img className="px" src={art(of === 'fire' || of === 'earth' ? `${of}-crystal.png` : `${of}.png`)} alt={PARTS[of]} width={size} height={size} />
export const GOOD_NAMES: Record<Good, string> = { gold: 'Gold', iron: 'Iron', wood: 'Wood', cloth: 'Cloth', ...PARTS }
export const GoodIcon = ({ of, size = 20 }: { of: Good; size?: number }) =>
  of in PARTS ? <PartIcon of={of as Part} size={size} /> : <img className="px" src={art(of === 'gold' ? 'gold.png' : `${of}.svg`)} alt={GOOD_NAMES[of]} width={size} height={size} />
/** What beating a stage adds to the chest each day. */
export const Gains = ({ goods }: { goods: Partial<Goods> }) => (
  <>{GOODS.filter((g) => goods[g]).map((g) => <span className="cost" key={g}><GoodIcon of={g} />+{goods[g]}</span>)}</>
)

export const Badge = ({ show }: { show: boolean }) => (show ? <span className="badge" role="img" aria-label="Something to do">!</span> : null)

export const Cost = ({ icon, have, need }: { icon: ReactNode; have: number; need: number }) => (
  <span className={`cost ${have < need ? 'short' : ''}`}>{icon}{have}/{need}</span>
)
