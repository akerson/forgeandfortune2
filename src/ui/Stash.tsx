// The chest.
import { STAGES } from '../rules/content'
import { chestAt, chestCap, openChest, perDay, whole, type Save } from '../rules/economy'
import { GAINS, GOODS } from '../rules/items'
import { GOOD_NAMES, Gains, GoodArt, Tile, brief, duration, percent } from './bits'
import type { SetSave } from './Home'

export function ChestScreen({ save, setSave, now, onDone }: { save: Save; setSave: SetSave; now: number; onDone: () => void }) {
  const { goods, hours } = chestAt(save, now), rate = perDay(save.cleared, save.favor), cap = chestCap(save), full = hours >= cap, next = STAGES[save.cleared]
  const shown = GOODS.filter((g) => rate[g] || whole(goods[g])), any = GOODS.some((g) => whole(goods[g]))
  return (
    <>
      <main className="mid"><div className="rays" /><div className="loot">{shown.map((g) => <Tile key={g} mat note={`+${brief(whole(goods[g]))}`} label={`${whole(goods[g])} ${GOOD_NAMES[g]}, ${rate[g]} a day`}><GoodArt of={g} /></Tile>)}</div></main>
      <div className="who">
        <h1>{full ? 'Chest full' : 'Filling up'}</h1>
        <p>{full ? 'Collect it to start it filling again' : `Full in ${duration(cap - hours)}`}</p>
      </div>
      <i className="meter"><i style={{ width: percent(hours / cap) }} /></i>
      {next ? <p className="tip">Beating {next.name} adds <Gains goods={GAINS[next.id]} /> a day</p> : <p className="tip">Every stage is beaten, so it fills as fast as it can</p>}
      <button className="btn" disabled={!any} onClick={() => { setSave((s) => openChest(s, Date.now()).save); onDone() }}>{any ? 'Collect' : 'Nothing yet'}</button>
    </>
  )
}
