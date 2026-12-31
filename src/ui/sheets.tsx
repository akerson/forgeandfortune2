import { useState } from 'react'
import { BEATS, ELEMENTS, HEROES, HERO_IDS, STAGES, beatenBy, damageTaken, skillElement, statsAt, type HeroId } from '../rules/content'
import {
  CHEST, FAST, FUSE, LEVEL, armorElements, armorWorth, canCraft, canFuse, cancel, chestAt, clock, craft, elementOf, equip, fuse, heroPower, hoursFor, isUnlocked,
  levelUp, missing, newSave, odds, openChest, perDay, plainest, ready, same, setCleared, spares, stockOf, upNext, waiting, whole, type Save,
} from '../rules/economy'
import { GOODS, LINES, PARTS, PART_IDS, QUALITIES, RESOURCES, SLOT_NAMES, before, blueprint, canUse, lineOf, pieceName, piecePower, plural, slotOf, trinketOf, type GearType, type Piece, type Quality, type Slot } from '../rules/items'
import { Cost, ElementIcon, GOOD_NAMES, GoodIcon, Icon, PartIcon, PieceIcon, art } from './bits'
import { duration, useNow, type SetSave } from './Home'

type P = { save: Save; setSave: SetSave }

const percent = (n: number) => `${Math.round(n * 100)}%`
/** Small bonuses need the decimal: a third of a set can be under 1%. */
const fine = (n: number) => `${Math.round(n * 1000) / 10}%`
function effect(p: Piece) {
  const e = elementOf(p), t = trinketOf(p)
  if (t) return { mend: `Heals ${fine(t.amount)} of stamina at the start of each turn`, swift: `First turn comes ${percent(t.amount)} sooner`, focus: `Second and third skills are ${fine(t.amount)} stronger` }[t.kind]
  const extra = !e ? '' : slotOf(p.id) === 'weapon' ? ` · 2x damage to ${BEATS[e]}` : ` · ${percent(1 - damageTaken([e], BEATS[e]))} less from ${BEATS[e]}, more from ${beatenBy(e)}`
  return `+${fine(piecePower(p))} stamina and power${extra}`
}
const slotName = (slot: Slot, h: HeroId) => (slot === 'weapon' ? HEROES[h].weapon : slot)

export function HeroSheet({ save, setSave, hero, setHero }: P & { hero: HeroId; setHero: (h: HeroId) => void }) {
  const [slot, setSlot] = useState<Slot | null>(null)
  const h = HEROES[hero], mine = save.heroes[hero], element = elementOf(mine.weapon)
  const stats = statsAt(hero, heroPower(save, hero))
  const options = slot ? [
    ...spares(save).map((p) => ({ p: { id: p.id, q: p.q }, from: null as HeroId | null })),
    ...HERO_IDS.filter((o) => o !== hero && save.heroes[o][slot]).map((o) => ({ p: save.heroes[o][slot]!, from: o as HeroId | null })),
  ].filter(({ p, from }) => slotOf(p.id) === slot && canUse(hero, p.id) && !same(mine[slot], p) && !(from && stockOf(save, p.id)[p.q])).sort((a, b) => (slot === 'weapon' ? piecePower(b.p) - piecePower(a.p) : slot === 'trinket' ? b.p.q - a.p.q : armorWorth(b.p) - armorWorth(a.p))) : []
  const worn = slot && mine[slot], pieces = armorElements(save, hero)
  const taken = ELEMENTS.map((e) => ({ e, change: damageTaken(pieces, e) - 1 })).filter((x) => Math.abs(x.change) > 1e-9)
  return (
    <>
      <div className="tabs" role="group" aria-label="Choose a hero">
        {HERO_IDS.map((id) => <button key={id} aria-pressed={id === hero} onClick={() => { setHero(id); setSlot(null) }}><Icon src={`${id}-head.png`} size={48} />{HEROES[id].name}</button>)}
      </div>
      <div className="hero-card">
        <img className="px" src={art(`${hero}-portrait.png`)} alt="" />
        <div>
          <h3>{h.name}</h3>
          <p>{h.role}{h.element && ` · ${h.element}`} · Level {mine.level}</p>
          <p className="big">{Math.round(heroPower(save, hero) * 100)} <small>rating</small></p>
          <button className="btn" disabled={save.gold < LEVEL.gold} onClick={() => setSave((s) => levelUp(s, hero))}>
            Level up <Cost icon={<Icon src="gold.png" size={16} />} have={save.gold} need={LEVEL.gold} />
          </button>
        </div>
      </div>
      <dl className="stats">
        {[['Stamina', Math.round(stats.max)], ['Power', Math.round(stats.pow)], ['Defense', stats.def], ['Speed', stats.spd], ['Crit', percent(stats.crit)]].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      </dl>
      <p className="note">Levels and gear raise stamina and power. A crit deals double damage.</p>
      <div className="slots" role="group" aria-label="Gear">
        {SLOT_NAMES.map((sl) => {
          const p = mine[sl]
          return (
            <button key={sl} className={p ? '' : 'empty'} aria-expanded={slot === sl} aria-label={`${slotName(sl, hero)}: ${p ? pieceName(p) : 'empty'}`} onClick={() => setSlot(slot === sl ? null : sl)}>
              <PieceIcon id={p?.id ?? `${slotName(sl, hero)}-1`} q={p?.q} /><small>{slotName(sl, hero)}</small>
            </button>
          )
        })}
      </div>
      {taken.length > 0 && <p className="taken">Armor: {taken.map(({ e, change }) => <span key={e}><ElementIcon of={e} size={16} />{percent(Math.abs(change))} {change < 0 ? 'less' : 'more'} damage from {e}</span>)}</p>}
      {!slot && <p className="note">Tap a slot to see or change what is in it.</p>}
      {slot && (
        <div className="options">
          {worn && <div className="line"><PieceIcon {...worn} /><span><b>{pieceName(worn)}</b><small>{effect(worn)}</small></span><em>Wearing</em></div>}
          {options.map(({ p, from }) => (
            <button key={`${p.id}${p.q}${from}`} className="line" onClick={() => { setSave((s) => equip(s, hero, p)); setSlot(null) }}>
              <PieceIcon {...p} /><span><b>{pieceName(p)}</b><small>{effect(p)}{from && ` · Worn by ${HEROES[from].name}`}</small></span><u>{from ? 'Swap' : 'Equip'}</u>
            </button>
          ))}
          {!options.length && <p className="note">Nothing else fits yet. Craft something at the Forge.</p>}
        </div>
      )}
      <h3>Skills</h3>
      <dl className="skills">
        {h.skills.map((s) => {
          const el = s.hurts && skillElement(s.id, h.element, element)
          return (
            <div key={s.id}>
              <dt><span>{el && <ElementIcon of={el} size={16} />}{s.name}</span>{s.cooldown > 0 && <small>Every {s.cooldown} turns</small>}</dt>
              <dd>{s.text}{s.id === 'strike' ? " Uses the weapon's element." : ''}</dd>
            </div>
          )
        })}
        <div><dt>{h.passive.name}<small>Always on</small></dt><dd>{h.passive.text}</dd></div>
      </dl>
    </>
  )
}

export function ChestSheet({ save, setSave }: P) {
  const now = useNow(1000), { goods, hours } = chestAt(save, now), rate = perDay(save.cleared)
  const shown = GOODS.filter((g) => rate[g] || whole(goods[g])), any = GOODS.some((g) => whole(goods[g]))
  return (
    <>
      <p className="note">{hours >= CHEST.cap ? 'Full. Collect it to start it filling again.' : `Fills for ${CHEST.cap} hours. Full in ${duration(CHEST.cap - hours)}.`}</p>
      <i className="bar"><i style={{ width: percent(hours / CHEST.cap) }} /></i>
      <div className="parts goods">{shown.map((g) => <span key={g}><GoodIcon of={g} size={36} /><b>{whole(goods[g])}</b>{GOOD_NAMES[g]}<small>{rate[g]} a day</small></span>)}</div>
      <button className="btn wide" disabled={!any} onClick={() => setSave((s) => openChest(s, Date.now()).save)}>{any ? 'Collect' : 'Nothing to collect yet'}</button>
      <p className="note">{save.cleared < STAGES.length ? 'Beating a stage makes it fill faster for good.' : 'You have beaten every stage, so it fills as fast as it can.'}</p>
    </>
  )
}

export function ForgeSheet({ save, setSave, onReveal, line, setLine }: P & { onReveal: () => void; line: GearType; setLine: (t: GearType) => void }) {
  const now = useNow(1000), t = clock(save, now), done = ready(save, now).reduce((a, b) => a + b, 0)
  const [open, setOpen] = useState<{ slot: number; end: number } | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const [picks, setPicks] = useState<Quality[] | null>(null)
  const blueprints = lineOf(line)
  // Open on the furthest piece that can be made right now.
  const b = blueprints.find((x) => x.id === chosen) ?? [...blueprints].reverse().find((x) => canCraft(save, x)) ?? [...blueprints].reverse().find((x) => isUnlocked(save, x))!
  const unlocked = isUnlocked(save, b), prev = before(b)
  const queue = upNext(save, now), picked = open && save.slots[open.slot].find((j) => j.end === open.end && j.end > t)
  const pick = (slot: number, end: number) => setOpen(open?.slot === slot && open.end === end ? null : { slot, end })
  // Picks go stale when their pieces are used up.
  const have = b.uses ? stockOf(save, b.uses.id) : null
  const valid = picks && b.uses && picks.length === b.uses.n && picks.every((q) => picks.filter((x) => x === q).length <= have![q])
  const used = valid ? picks : plainest(save, b), chances = odds(used ?? [])
  const choose = (id: string | null) => { setChosen(id); setPicks(null) }
  const swap = (i: number) => {
    if (!used || !have) return
    for (let step = 1; step <= 4; step++) {
      const q = ((used[i] + step) % 4) as Quality, next = used.map((x, n) => (n === i ? q : x))
      if (next.filter((x) => x === q).length <= have[q]) { setPicks(next); return }
    }
  }
  const short = missing(save, b)
  const make = (times: number) => {
    setChosen(b.id)
    setSave((s) => { for (let i = 0; i < times; i++) s = craft(s, b.id, Date.now(), times === 1 ? used ?? undefined : undefined); return s })
  }

  return (
    <>
      <div className="stations">
        {save.slots.map((jobs, i) => {
          const left = waiting(save, i, now), job = left[0], finished = jobs.length - left.length
          return (
            <button key={i} className={`station ${finished ? 'done' : ''}`} aria-pressed={!!job && job === picked} aria-label={`Slot ${i + 1}`} onClick={() => (finished ? onReveal() : job && pick(i, job.end))}>
              {finished ? <span className="parcel">?</span> : job ? <PieceIcon id={job.id} /> : <span className="gear plain" />}
              <b>{finished ? `${finished} finished` : job ? duration((job.end - t) / 3_600_000) : 'Empty'}</b>
              <i className="bar"><i style={{ width: job ? percent(1 - (job.end - t) / (job.hours * 3_600_000)) : 0 }} /></i>
              <small>{finished ? 'Tap to reveal' : job ? 'Working' : 'Ready for work'}</small>
            </button>
          )
        })}
      </div>
      {done > 0 && <button className="btn wide" onClick={onReveal}>Reveal {done} {done === 1 ? 'piece' : 'pieces'}</button>}
      {queue.length > 0 && (
        <div className="queue-list">
          <p className="note">{queue.length} queued. All done in {duration((Math.max(...save.slots.flat().map((j) => j.end)) - t) / 3_600_000)}.</p>
          <div>{queue.map(({ job, slot }) => <button key={`${slot}-${job.end}`} aria-pressed={job === picked} aria-label={`Queued: ${blueprint(job.id).name}`} onClick={() => pick(slot, job.end)}><PieceIcon id={job.id} /></button>)}</div>
        </div>
      )}
      {open && picked && (
        <div className="line">
          <PieceIcon id={picked.id} />
          <span><b>{blueprint(picked.id).name}</b><small>Done in {duration((picked.end - t) / 3_600_000)}. Cancelling returns everything.</small></span>
          <button className="btn alt" onClick={() => { setSave((s) => cancel(s, open.slot, open.end, Date.now())); setOpen(null) }}>Cancel</button>
        </div>
      )}

      <div className="recipes" role="group" aria-label="What to make">
        {LINES.map((x) => <button key={x} aria-pressed={line === x} onClick={() => { setLine(x); choose(null) }}><b>{x}</b><small>{HERO_IDS.filter((h) => HEROES[h].weapon === x).map((h) => HEROES[h].name).join(', ') || 'Anyone'}</small></button>)}
      </div>
      <div className="path" style={{ gridTemplateColumns: `repeat(${blueprints.length}, 1fr)` }} role="group" aria-label="Blueprints">
        {blueprints.map((x) => {
          const ok = isUnlocked(save, x), before1 = before(x)
          return (
            <button key={x.id} className={ok ? '' : 'locked'} aria-pressed={x === b} aria-label={x.name} onClick={() => choose(x.id)}>
              <PieceIcon id={x.id} />
              <small>{ok ? `Have ${stockOf(save, x.id).reduce((n, c) => n + c, 0)}` : `${save.crafted[before1!.id] ?? 0}/${x.after} made`}</small>
            </button>
          )
        })}
      </div>

      <div className="plan">
        <header><h3>{b.name}</h3><span>{duration(hoursFor(save, b))}</span></header>
        <p>Common: {effect({ id: b.id, q: 0 })}</p>
        {!unlocked ? <p className="note">Make {b.after! - (save.crafted[prev!.id] ?? 0)} more {b.after! - (save.crafted[prev!.id] ?? 0) === 1 ? prev!.name : plural(prev!.name)} to unlock this.</p> : (
          <>
            <div className="needs">
              {b.uses && Array.from({ length: b.uses.n }, (_, i) => (
                <button key={i} disabled={!used} onClick={() => swap(i)} aria-label={`Ingredient: ${used ? pieceName({ id: b.uses!.id, q: used[i] }) : blueprint(b.uses!.id).name}`}>
                  <PieceIcon id={b.uses!.id} q={used?.[i]} /><small className={used ? '' : 'short'}>{used ? QUALITIES[used[i]] : 'Need'}</small>
                </button>
              ))}
              <span className="costs">
                {RESOURCES.filter((r) => b.cost[r]).map((r) => <Cost key={r} icon={<Icon src={`${r}.svg`} />} have={save.bag[r]} need={b.cost[r]!} />)}
                {PART_IDS.filter((p) => b.parts?.[p]).map((p) => <Cost key={p} icon={<PartIcon of={p} />} have={save.parts[p]} need={b.parts![p]!} />)}
              </span>
            </div>
            <ol className="odds" aria-label="Chance of each quality">{QUALITIES.map((name, q) => <li key={name} className={`q${q}`}><b>{percent(chances[q])}</b>{name}</li>)}</ol>
            {b.uses && have && have.filter(Boolean).length > 1 && <p className="note">Tap an ingredient to swap it. Better ones raise your odds.</p>}
            <div className="make">
              <button className="btn" disabled={short.length > 0} onClick={() => make(1)}>{short.length ? `Need ${short[0].n} ${short[0].what}` : 'Craft'}</button>
              {!b.uses && <button className="btn alt" disabled={short.length > 0} onClick={() => make(5)}>Craft 5</button>}
            </div>
            {(save.crafted[b.id] ?? 0) < FAST.after && <p className="note">Made {save.crafted[b.id] ?? 0} of {FAST.after}. After that, it takes half the time.</p>}
          </>
        )}
      </div>
      <p className="note">Pieces go to whichever slot is free soonest. You pay when you queue one, and finished work waits for you.</p>
    </>
  )
}

export function FuseSheet({ save, setSave }: P) {
  const [made, setMade] = useState<{ p: Piece; n: number } | null>(null)
  const items = spares(save).filter((p) => p.q < 3).sort((a, b) => Number(canFuse(save, b)) - Number(canFuse(save, a)) || b.n - a.n)
  return (
    <>
      <p className="note">{FUSE} of the same piece and quality become 1 of the next quality. It always works. Gear your heroes are wearing is never used.</p>
      {made && <div className="made" key={made.n}><span className="glow"><PieceIcon {...made.p} /></span><h3 className={`q${made.p.q}`}>{pieceName(made.p)}</h3><p>{effect(made.p)}</p></div>}
      {items.map((p) => (
        <article key={`${p.id}${p.q}`} className="line">
          <PieceIcon id={p.id} q={p.q} />
          <span><b>{pieceName(p)}</b><small>{Math.min(p.n, FUSE)} of {FUSE}{p.n > FUSE ? ` · ${p.n} spare` : ''}</small></span>
          <button className="btn" disabled={!canFuse(save, p)} onClick={() => { setSave((s) => fuse(s, p)); setMade({ p: { id: p.id, q: (p.q + 1) as Quality }, n: (made?.n ?? 0) + 1 }) }}>Fuse</button>
        </article>
      ))}
      {!items.length && <p className="note">Nothing to fuse yet. Spare pieces show up here.</p>}
    </>
  )
}

export function GearSheet({ save, onHero }: P & { onHero: (h: HeroId) => void }) {
  const items = spares(save)
  return (
    <>
      <h3>Parts</h3>
      <div className="parts">{PART_IDS.map((p) => <span key={p}><PartIcon of={p} size={36} /><b>{save.parts[p]}</b><small>{PARTS[p]}</small></span>)}</div>
      <h3>Spare gear</h3>
      {items.map((p) => (
        <article key={`${p.id}${p.q}`} className="line">
          <PieceIcon id={p.id} q={p.q} />
          <span><b>{pieceName(p)}{p.n > 1 && ` ×${p.n}`}</b><small>{effect(p)}</small></span>
          <div className="acts"><button onClick={() => onHero(HERO_IDS.filter((h) => canUse(h, p.id)).sort((a, b) => piecePower(save.heroes[a][slotOf(p.id)]) - piecePower(save.heroes[b][slotOf(p.id)]))[0])}>Equip</button></div>
        </article>
      ))}
      {!items.length && <p className="note">No spare gear. Everything you own is being worn.</p>}
    </>
  )
}

const testing = import.meta.env.DEV || new URLSearchParams(location.search).has('test')

export function SettingsSheet({ save, setSave, onReset }: P & { onReset: () => void }) {
  const [sure, setSure] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const copy = async () => {
    const text = JSON.stringify(save.log)
    let ok = false
    try { await navigator.clipboard.writeText(text); ok = true } catch {
      // Phones on a plain Wi-Fi address have no clipboard API, so use the older route.
      const box = document.createElement('textarea')
      box.value = text
      box.style.cssText = 'position:fixed;top:0;opacity:0;user-select:text;-webkit-user-select:text'
      document.body.append(box)
      box.select()
      ok = document.execCommand('copy')
      box.remove()
    }
    setCopied(ok ? `Copied ${save.log.length} fights` : 'This browser blocked copying')
  }
  const o = save.powerOverride
  return (
    <>
      <button className="btn alt wide" onClick={copy}>{copied ?? 'Copy test log'}</button>
      <p className="note">The log holds fights, turns, time, skills and retries. No personal details.</p>
      {testing && (
        <>
          <h3>Tester tools</h3>
          <div className="grid2">
            <button className="btn alt" onClick={() => setSave((s) => ({ ...s, skipped: s.skipped + 12 }))}>Skip 12 hours</button>
            <button className="btn alt" onClick={() => setSave((s) => setCleared(s, STAGES.length, Date.now()))}>Open all stages</button>
            <button className="btn alt" onClick={() => setSave((s) => ({ ...s, skipped: s.skipped + 1 }))}>Skip 1 hour</button>
            <button className="btn alt" onClick={() => setSave((s) => ({ ...s, gold: s.gold + 500, bag: { iron: s.bag.iron + 200, wood: s.bag.wood + 200, cloth: s.bag.cloth + 200 }, parts: { fire: s.parts.fire + 10, water: s.parts.water + 10, silk: s.parts.silk + 10, heartwood: s.parts.heartwood + 10 } }))}>Add resources</button>
            <button className="btn alt" onClick={() => setSave((s) => ({ ...s, powerOverride: o ? null : 1 }))}>{o ? 'Use real rating' : 'Set rating'}</button>
          </div>
          {o && <label className="slider">Team rating {Math.round(o * 100)}<input type="range" min="50" max="220" value={Math.round(o * 100)} onChange={(e) => { const v = +e.target.value / 100; setSave((s) => ({ ...s, powerOverride: v })) }} /></label>}
        </>
      )}
      <h3>Start over</h3>
      {sure ? (
        <div className="grid2">
          <button className="btn alt" onClick={() => setSure(false)}>Keep my save</button>
          <button className="btn" onClick={() => { setSave(newSave(Date.now())); onReset() }}>Erase it</button>
        </div>
      ) : <button className="btn alt wide" onClick={() => setSure(true)}>Erase my save</button>}
    </>
  )
}
