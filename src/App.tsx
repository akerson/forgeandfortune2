import { useEffect, useState } from 'react'
import { STAGES } from './rules/content'
import { canFight, recordFight, type FightLog, type Save } from './rules/economy'
import { load, store } from './storage'
import { FightScreen } from './ui/FightScreen'
import { Home, type Tab } from './ui/Home'

export function App() {
  const [save, setSave] = useState<Save>(load)
  const [stage, setStage] = useState(() => Math.min(save.cleared, STAGES.length - 1))
  const [tab, setTab] = useState<Tab | null>(null)
  // A new number starts a fresh fight, so Retry is just the next number.
  const [fight, setFight] = useState<{ n: number; retry: boolean } | null>(null)

  useEffect(() => store(save), [save])

  const finish = (entry: FightLog) => setSave((s) => recordFight(s, stage, entry))
  const leave = (go: Tab | null, next = stage) => { setFight(null); setTab(go); setStage(next) }

  return (
    <div className="phone">
      {fight ? (
        <FightScreen
          key={fight.n} save={save} setSave={setSave} stageIndex={stage} retry={fight.retry}
          onFinish={finish} onRetry={() => setFight({ n: fight.n + 1, retry: true })} onLeave={leave}
        />
      ) : (
        <Home save={save} setSave={setSave} stage={stage} setStage={setStage} tab={tab} setTab={setTab} onBattle={() => { if (canFight(save, stage)) setFight({ n: Date.now(), retry: false }) }} />
      )}
    </div>
  )
}
