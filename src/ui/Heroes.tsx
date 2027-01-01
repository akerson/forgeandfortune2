import { useCallback, useState } from 'react'
import { ELEMENTS, HEROES, HERO_IDS, damageTaken, skillElement, statsAt, type HeroId } from '../rules/content'
import { LEVEL, armorElements, armorWorth, elementOf, heroPower, levelUp, same, spares, stockOf, upgradeFor, type Save } from '../rules/economy'
import { canUse, pieceName, piecePower, slotOf, type GearType, type Piece, type Slot } from '../rules/items'
import { Dot, ElementIcon, GoodArt, Panel, PieceArt, PieceTile, Tile, art, effect, fine, percent, vars } from './bits'
import type { Fresh, SetSave } from './Home'
import { Up } from './icons'

type Props = {
  save: Save; setSave: SetSave; hero: HeroId; setHero: (h: HeroId) => void
  fresh: Fresh; onGive: (h: HeroId, p: Piece) => void; onCraft: (line: GearType) => void
}

export function HeroScreen({ save, setSave, hero, setHero, fresh, onGive, onCraft }: Props) {
  const [panel, setPanel] = useState<Slot | 'about' | null>(null)
  const close = useCallback(() => setPanel(null), [])
  const h = HEROES[hero], mine = save.heroes[hero], rating = Math.round(heroPower(save, hero) * 100)
  const upgrades = spares(save).map((p) => ({ slot: slotOf(p.id), to: upgradeFor(save, p) })).filter((x) => x.to)
  const lineFor = (slot: Slot): GearType => (slot === 'weapon' ? h.weapon : slot)

  const slot = (sl: Slot) => {
    const p = mine[sl], better = upgrades.some((u) => u.slot === sl && u.to === hero)
    return (
      <Tile key={`${sl}${fresh?.slot === sl ? fresh.n : ''}`} q={p?.q} empty={!p} className={fresh?.slot === sl ? 'new' : ''}
        label={`${lineFor(sl)}: ${p ? pieceName(p) : 'empty'}${better ? ', better one in your bag' : ''}`} onClick={() => setPanel(sl)}>
        <PieceArt id={p?.id ?? `${lineFor(sl)}-1`} />{better && <Up />}
      </Tile>
    )
  }

  return (
    <>
      <main className="mid">
        <div className="sides"><div>{(['weapon', 'trinket'] as const).map(slot)}</div><div>{(['head', 'chest', 'boots'] as const).map(slot)}</div></div>
        <div className="bust" key={hero}><img src={art(`${hero}-cut.png`)} alt="" /></div>
      </main>
      <div className="who">
        <h1>{h.name}<button className="info" onClick={() => setPanel('about')} aria-label={`About ${h.name}`}>i</button></h1>
        <p>{h.role}, level {mine.level}. Rating <b>{rating}</b></p>
        {fresh && fresh.gain > 1e-9 && <span className="gain" key={fresh.n}>+{fine(fresh.gain)}</span>}
      </div>
      <button className="btn" disabled={save.gold < LEVEL.gold} onClick={() => setSave((s) => levelUp(s, hero))} aria-label={`Level up for ${LEVEL.gold} gold`}>Level up <small><GoodArt of="gold" />{LEVEL.gold}</small></button>
      <div className="team" role="group" aria-label="Choose a hero">
        {HERO_IDS.map((id) => (
          <button key={id} style={vars({ '--c': `var(--${id})` })} aria-pressed={id === hero} aria-label={HEROES[id].name} onClick={() => setHero(id)}>
            <span><img src={art(`${id}-cut.png`)} alt="" /></span><Dot show={id !== hero && upgrades.some((u) => u.to === id)} />
          </button>
        ))}
      </div>
      {panel === 'about' && <About save={save} hero={hero} onClose={close} />}
      {panel && panel !== 'about' && (
        <Options save={save} hero={hero} slot={panel} onClose={close} onGive={(p) => { setPanel(null); onGive(hero, p) }} onCraft={() => onCraft(lineFor(panel))} />
      )}
    </>
  )
}

function Options({ save, hero, slot, onClose, onGive, onCraft }: { save: Save; hero: HeroId; slot: Slot; onClose: () => void; onGive: (p: Piece) => void; onCraft: () => void }) {
  const worn = save.heroes[hero][slot]
  const worth = (p: Piece) => (slot === 'weapon' ? piecePower(p) : slot === 'trinket' ? p.q : armorWorth(p))
  const options = [
    ...spares(save).map(({ id, q }) => ({ p: { id, q }, from: null as HeroId | null })),
    ...HERO_IDS.filter((o) => o !== hero && save.heroes[o][slot]).map((o) => ({ p: save.heroes[o][slot]!, from: o as HeroId | null })),
  ].filter(({ p, from }) => slotOf(p.id) === slot && canUse(hero, p.id) && !same(worn, p) && !(from && stockOf(save, p.id)[p.q])).sort((a, b) => worth(b.p) - worth(a.p))
  const name = slot === 'weapon' ? HEROES[hero].weapon : slot
  return (
    <Panel title={`${HEROES[hero].name}'s ${name}`} onClose={onClose}>
      {worn && <div className="line"><PieceTile p={worn} /><span><b>{pieceName(worn)}</b><small>{effect(worn)}</small></span><em>Wearing</em></div>}
      {options.map(({ p, from }) => (
        <button key={`${p.id}${p.q}${from}`} className="line" onClick={() => onGive(p)}>
          <PieceTile p={p} /><span><b>{pieceName(p)}</b><small>{effect(p)}{from && `. Worn by ${HEROES[from].name}`}</small></span><u>{from ? 'Swap' : 'Equip'}</u>
        </button>
      ))}
      {!options.length && <p className="note">Nothing else in your bag fits here.</p>}
      <button className="btn" onClick={onCraft}>Craft one</button>
    </Panel>
  )
}

function About({ save, hero, onClose }: { save: Save; hero: HeroId; onClose: () => void }) {
  const h = HEROES[hero], stats = statsAt(hero, heroPower(save, hero)), pieces = armorElements(save, hero)
  const taken = ELEMENTS.map((e) => ({ e, change: damageTaken(pieces, e) - 1 })).filter((x) => Math.abs(x.change) > 1e-9)
  return (
    <Panel title={h.name} onClose={onClose}>
      <dl className="stats">
        {[['Stamina', Math.round(stats.max)], ['Power', Math.round(stats.pow)], ['Defense', stats.def], ['Speed', stats.spd], ['Crit', percent(stats.crit)]].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      </dl>
      <p className="note">Levels and gear raise stamina and power. A crit deals double damage.</p>
      {taken.map(({ e, change }) => <p className="note" key={e}><ElementIcon of={e} /> Armor: {percent(Math.abs(change))} {change < 0 ? 'less' : 'more'} damage from {e}</p>)}
      <dl className="skills">
        {h.skills.map((s) => {
          const el = s.hurts && skillElement(s.id, h.element, elementOf(save.heroes[hero].weapon))
          return (
            <div key={s.id}>
              <dt>{el && <ElementIcon of={el} />}{s.name}{s.cooldown > 0 && <small>Every {s.cooldown} turns</small>}</dt>
              <dd>{s.text}{s.id === 'strike' ? " Uses the weapon's element." : ''}</dd>
            </div>
          )
        })}
        <div><dt>{h.passive.name}<small>Always on</small></dt><dd>{h.passive.text}</dd></div>
      </dl>
    </Panel>
  )
}
