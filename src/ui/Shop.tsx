// The workshop: one station at a time in the middle, improved over hours or days.
import { useCallback, useState, type ReactNode } from 'react'
import { MELT, SHOP, STATIONS, build, buildCost, canBuild, clock, melt, owned, setFavor, type Save, type Station } from '../rules/economy'
import { GOODS, PARTS, PART_IDS, RESOURCES, type Part } from '../rules/items'
import { CostTile, GOOD_NAMES, GoodArt, Panel, Sides, Tile, duration } from './bits'
import type { SetSave } from './Home'
import { AnvilIcon, Arrow, BenchIcon, Chest, FurnaceIcon, LoomIcon } from './icons'

export const STATION_ICONS: Record<Station, ReactNode> = { anvil: <AnvilIcon />, loom: <LoomIcon />, bench: <BenchIcon />, furnace: <FurnaceIcon />, store: <Chest /> }

type Props = { save: Save; setSave: SetSave; now: number; at: Station; setAt: (x: Station) => void; say: (text: string) => void; onFinish: () => void }
export function ShopScreen({ save, setSave, now, at, setAt, say, onFinish }: Props) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState<Part>('fire')
  const close = useCallback(() => setOpen(false), [])
  const { name, does } = SHOP[at], level = save.shop[at], next = buildCost(save, at)
  const left = save.build ? (save.build.end - clock(save, now)) / 3_600_000 : 0, mine = save.build?.station === at
  const needs = next && !mine ? GOODS.filter((g) => next.cost[g]) : [], short = needs.find((g) => owned(save, g) < next!.cost[g]!)
  const turn = (by: number) => setAt(STATIONS[(STATIONS.indexOf(at) + by + STATIONS.length) % STATIONS.length])
  const use = level > 1 && { furnace: 'Swap parts', store: 'Set chest', anvil: '', loom: '', bench: '' }[at]
  const start = () => { setSave((s) => build(s, at, Date.now())); say(`${name} is being improved`) }

  return (
    <>
      <main className="mid">
        <Sides items={needs.map((g) => <CostTile key={g} save={save} of={g} n={next!.cost[g]!} />)} />
        <div className={`station ${mine && left > 0 ? 'working' : ''}`} key={`${at}${level}`}>{STATION_ICONS[at]}</div>
      </main>
      <div className="pick">
        <button onClick={() => turn(-1)} aria-label="Previous station"><Arrow /></button>
        <div>
          <p>Level {level} of 3</p>
          <h1>{name}</h1>
          {mine ? <p>{left > 0 ? `Level ${level + 1} in ${duration(left)}` : 'Finished!'}</p>
            : !next ? <p>Fully built</p>
            : save.build ? <p>Busy with the {SHOP[save.build.station].name}</p>
            : short ? <p className="bad">Need {next.cost[short]! - owned(save, short)} more {GOOD_NAMES[short].toLowerCase()}</p>
            : <p>Builds without using a craft slot</p>}
        </div>
        <button onClick={() => turn(1)} aria-label="Next station"><Arrow /></button>
      </div>
      <ol className="levels">{does.map((x, i) => <li key={x} className={i < level ? 'have' : i === level ? 'next' : ''}>{x}</li>)}</ol>
      <div className="bps" role="group" aria-label="Stations">
        {STATIONS.map((x) => (
          <button key={x} className={save.build?.station === x ? 'building' : ''} aria-pressed={x === at} aria-label={`${SHOP[x].name}, level ${save.shop[x]}${save.build?.station === x ? ', being improved' : ''}`} onClick={() => setAt(x)}>
            {STATION_ICONS[x]}<b>{save.shop[x]}</b>
          </button>
        ))}
      </div>
      <div className="row">
        {use && <button className="btn alt small" onClick={() => setOpen(true)}>{use}</button>}
        {mine && left <= 0 ? <button className="btn" onClick={onFinish}>Finish</button>
          : <button className="btn" disabled={!canBuild(save, at)} onClick={start}>{mine ? 'Building' : !next ? 'Complete' : <>Build <small>{next.hours > 24 ? `${next.hours / 24} days` : duration(next.hours)}</small></>}</button>}
      </div>

      {open && at === 'store' && (
        <Panel title="What should the chest favor?" onClose={close}>
          <div className="choices">{RESOURCES.map((r) => <Tile key={r} mat on={save.favor === r} label={GOOD_NAMES[r]} onClick={() => { setSave((s) => setFavor(s, r, Date.now())); say(`The chest now gives more ${r}`); close() }}><GoodArt of={r} /></Tile>)}</div>
          <p className="note">You get half as much again from now on. Change it whenever you like.</p>
        </Panel>
      )}
      {open && at === 'furnace' && (
        <Panel title="Swap parts" onClose={close}>
          <p className="note">Give {MELT} of these</p>
          <div className="choices">{PART_IDS.map((p) => <Tile key={p} mat on={p === from} note={save.parts[p]} label={`${PARTS[p]}, ${save.parts[p]} owned`} onClick={() => setFrom(p)}><GoodArt of={p} /></Tile>)}</div>
          <p className="note">Tap what you want 1 of</p>
          <div className="choices">{PART_IDS.filter((p) => p !== from).map((p) => <Tile key={p} mat className={save.parts[from] < MELT ? 'short' : ''} note="+1" label={`Get 1 ${PARTS[p]}`} onClick={() => setSave((s) => melt(s, from, p))}><GoodArt of={p} /></Tile>)}</div>
        </Panel>
      )}
    </>
  )
}
