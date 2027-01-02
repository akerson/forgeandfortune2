// The bag, a page for each piece, and selling.
import { useCallback, useState } from 'react'
import { HEROES, HERO_IDS, type HeroId } from '../rules/content'
import { bagCap, bagUsed, priceOfAll, same, sell, spares, unsell, upgradeFor, type Pile, type Save } from '../rules/economy'
import { PART_IDS, QUALITIES, RESOURCES, SLOT_NAMES, blueprint, canUse, priceOf, slotOf, type GearType, type Piece } from '../rules/items'
import { Change, GOOD_NAMES, GoodArt, Panel, PieceArt, StatBox, Tile, art, brag, brief, changes, vars } from './bits'
import { Options } from './Heroes'
import type { SetSave } from './Home'
import { Arrow, Up } from './icons'

type Say = (text: string, undo?: () => void) => void
const keyOf = (p: Piece) => `${p.id}:${p.q}`

/** Everything in the bag. What heroes wear is on the Heroes screen. */
export function GearScreen({ save, setSave, say, onOpen }: { save: Save; setSave: SetSave; say: Say; onOpen: (p: Piece) => void }) {
  // How many to sell of each pile, or null when not selling.
  const [picks, setPicks] = useState<Record<string, number> | null>(null)
  const bag = spares(save), used = bagUsed(save), cap = bagCap(save)
  // Counts are capped, in case a pile shrank since it was picked.
  const count = (p: Pile) => Math.min(p.n, picks?.[keyOf(p)] ?? 0)
  const gone = bag.map((p) => ({ ...p, n: count(p) })).filter((p) => p.n), total = gone.reduce((n, p) => n + p.n, 0), gold = priceOfAll(gone)
  const sellAll = () => {
    setSave((s) => sell(s, gone)); setPicks(null)
    say(`Sold ${total} for ${gold} gold`, () => setSave((s) => unsell(s, gone)))
  }
  return (
    <>
      <div className="all">
        <h1>
          <span>Gear <small className={used >= cap ? 'bad' : ''} aria-label={`${used} of ${cap} spaces used`}>{used}/{cap}</small></span>
          {picks ? <button onClick={() => setPicks(Object.fromEntries(bag.filter((p) => !p.q).map((p) => [keyOf(p), p.n])))}>Pick Common</button> : bag.length > 0 && <button onClick={() => setPicks({})}>Sell</button>}
        </h1>
        <p className="stuff">{[...RESOURCES, ...PART_IDS.filter((p) => p !== 'fire' && p !== 'water')].map((g) => {
          const n = g === 'silk' || g === 'heartwood' ? save.parts[g] : save.bag[g as 'iron' | 'wood' | 'cloth']
          return <span key={g} role="img" aria-label={`${n} ${GOOD_NAMES[g]}`}><GoodArt of={g} />{brief(n)}</span>
        })}</p>
        <div className="cards">{bag.map((p) => {
          const n = count(p), { name, trinket } = blueprint(p.id)
          return (
            <button key={keyOf(p)} className={`card ${n ? 'on' : ''}`} aria-pressed={picks ? n > 0 : undefined} onClick={() => (picks ? setPicks({ ...picks, [keyOf(p)]: (n + 1) % (p.n + 1) }) : onOpen({ id: p.id, q: p.q }))}>
              <Tile q={p.q} good={n > 0} note={n ? `${n}/${p.n}` : p.n > 1 ? `x${p.n}` : undefined} label={`${QUALITIES[p.q]}${p.n > 1 ? `, ${p.n} of them` : ''}`}><PieceArt id={p.id} />{!picks && upgradeFor(save, p) && <Up />}</Tile>
              <span>
                <b className={`w${p.q}`}>{name}</b>
                {picks ? <small className="price"><GoodArt of="gold" />{priceOf(p)}{p.n > 1 && ' each'}</small>
                  : trinket ? <small>{brag(save, p)}</small> : changes(save, p, null).map((x) => <small key={x.text} className={x.up ? '' : 'less'}>{x.text}</small>)}
              </span>
            </button>
          )
        })}</div>
        {!bag.length && <p className="note">Pieces you craft show up here.</p>}
      </div>
      {picks && (
        <div className="row sellbar">
          <button className="btn alt small" onClick={() => setPicks(null)}>Back</button>
          <button className="btn" disabled={!total} onClick={sellAll}>{total ? <>Sell {total} <small><GoodArt of="gold" />{gold}</small></> : 'Sell'}</button>
        </div>
      )}
    </>
  )
}

/** A piece being looked at. `hero` is who wears it, or null if it is in the bag. */
export type Looking = { p: Piece; hero: HeroId | null }

type ItemProps = {
  save: Save; setSave: SetSave; say: Say; at: Looking; onLook: (x: Looking) => void; onBack: () => void
  onGive: (h: HeroId, p: Piece) => void; onCraft: (line: GearType) => void
}
/** One piece: what it does, who could wear it, and what it sells for. */
export function ItemScreen({ save, setSave, say, at: { p, hero }, onLook, onBack, onGive, onCraft }: ItemProps) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const b = blueprint(p.id), slot = slotOf(p.id), bag = spares(save), left = bag.find((x) => same(x, p))?.n ?? 0
  // The arrows go through the bag, or through what this hero wears.
  const near: Piece[] = hero ? SLOT_NAMES.flatMap((x) => save.heroes[hero][x] ?? []) : bag, i = near.findIndex((x) => same(x, p))
  const turn = (by: number) => { const { id, q } = near[(i + by + near.length) % near.length]; onLook({ p: { id, q }, hero }) }
  const sellOne = () => {
    const pile = [{ ...p, n: 1 }]
    setSave((s) => sell(s, pile))
    say(`Sold for ${priceOf(p)} gold`, () => setSave((s) => unsell(s, pile)))
    if (left < 2) onBack()
  }
  return (
    <>
      <button className="back" onClick={onBack}><i><Arrow /></i>{hero ? HEROES[hero].name : 'All gear'}</button>
      <main className="mid"><div className={`show big q${p.q}`} key={keyOf(p)}><PieceArt id={p.id} /></div></main>
      <div className="pick">
        <button onClick={() => turn(-1)} disabled={near.length < 2} aria-label="Previous piece"><Arrow /></button>
        <div><p><b className={`w${p.q}`}>{QUALITIES[p.q]}</b>, {hero ? `worn by ${HEROES[hero].name}` : `${left} in your bag`}</p><h1>{b.name}</h1></div>
        <button onClick={() => turn(1)} disabled={near.length < 2} aria-label="Next piece"><Arrow /></button>
      </div>
      <StatBox save={save} p={p} />
      <div className="row">
        {hero ? <button className="btn alt small" onClick={() => onCraft(b.type)}>Craft</button>
          : <button className="btn alt small" onClick={sellOne}>Sell <small><GoodArt of="gold" />{priceOf(p)}</small></button>}
        <button className="btn" onClick={() => setOpen(true)}>{hero ? 'Swap' : 'Equip'}</button>
      </div>
      {open && hero && <Options save={save} hero={hero} slot={slot} onClose={close} onGive={(x) => onGive(hero, x)} onCraft={() => onCraft(b.type)} />}
      {open && !hero && (
        <Panel title={`Who wears the ${b.name}?`} onClose={close}>
          {HERO_IDS.filter((h) => canUse(h, p.id)).map((h) => {
            const worn = save.heroes[h][slot], has = same(worn, p)
            return (
              <button className="line" key={h} disabled={has} onClick={() => onGive(h, p)}>
                <span className="face" style={vars({ '--c': `var(--${h})` })}><img src={art(`${h}-cut.png`)} alt="" /></span>
                <span><b>{HEROES[h].name}</b><small>{worn ? `Has ${QUALITIES[worn.q]} ${blueprint(worn.id).name}` : 'Has nothing there'}</small>{!has && <small><Change save={save} hero={h} p={p} worn={worn} bare /></small>}</span>
                {has ? <em>Has one</em> : <u>Equip</u>}
              </button>
            )
          })}
        </Panel>
      )}
    </>
  )
}
