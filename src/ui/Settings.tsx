import { useState } from 'react'
import { STAGES } from '../rules/content'
import { newSave, setCleared, type Save } from '../rules/economy'
import type { SetSave } from './Home'

const testing = import.meta.env.DEV || new URLSearchParams(location.search).has('test')

export function SettingsScreen({ save, setSave, onReset }: { save: Save; setSave: SetSave; onReset: () => void }) {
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
    <main className="prefs">
      <h1>Settings</h1>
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
            <button className="btn alt" onClick={() => setSave((s) => ({ ...s, powerOverride: o ? null : 1 }))}>{o ? 'Use real stats' : 'Set strength'}</button>
          </div>
          {o && <label className="slider">Team strength, gear ignored {Math.round(o * 100)}<input type="range" min="50" max="220" value={Math.round(o * 100)} onChange={(e) => { const v = +e.target.value / 100; setSave((s) => ({ ...s, powerOverride: v })) }} /></label>}
        </>
      )}
      <h3>Start over</h3>
      {sure ? (
        <div className="grid2">
          <button className="btn alt" onClick={() => setSure(false)}>Keep my save</button>
          <button className="btn" onClick={() => { setSave(newSave(Date.now())); onReset() }}>Erase it</button>
        </div>
      ) : <button className="btn alt wide" onClick={() => setSure(true)}>Erase my save</button>}
    </main>
  )
}
