// The stone gateway in the middle of the home screen, which opens onto the chosen stage.
import { memo, type ReactNode } from 'react'

type Look = { sky: string; glow: string; far: string; mid: string; near: string; ground: string; path: string; gem: string; sun: [x: number, y: number, r: number] }
const LOOKS: Look[] = [
  { sky: '#2c8f7a', glow: '#c9f0a0', far: '#7cc98a', mid: '#3f9a6c', near: '#1f6650', ground: '#57b05a', path: '#cfe39a', gem: '#6fe08a', sun: [200, 150, 30] },
  { sky: '#e8912c', glow: '#fff0a8', far: '#f0bd5c', mid: '#cf8a30', near: '#8a5320', ground: '#a8b548', path: '#f3e0a0', gem: '#ffd75e', sun: [160, 170, 46] },
  { sky: '#3b1d55', glow: '#d97a9c', far: '#8a4680', mid: '#5b2c63', near: '#331a42', ground: '#6a4a70', path: '#b58fa6', gem: '#d98bff', sun: [206, 112, 27] },
  { sky: '#1f6672', glow: '#bdf0d2', far: '#6cbba6', mid: '#3a877f', near: '#1b4f55', ground: '#4f9e70', path: '#c0dca6', gem: '#7fe8d8', sun: [160, 120, 34] },
  { sky: '#4a0f22', glow: '#ff8a4a', far: '#a63a35', mid: '#6b1f2c', near: '#35101f', ground: '#6e3a34', path: '#c98a5c', gem: '#ff6a5a', sun: [160, 190, 62] },
]

const P = ({ d, f, o }: { d: string; f: string; o?: number }) => <path d={d} fill={f} opacity={o} />
const Line = ({ d, c, w }: { d: string; c: string; w: number }) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" />
const Pine = ({ x, y, z, f }: { x: number; y: number; z: number; f: string }) => <P f={f} d={`M${x} ${y - z * 3.4}l${z} ${z * 1.3}h-${z * 0.4}l${z} ${z * 1.1}h-${z * 0.5}l${z} ${z}H${x - z * 2.1}l${z}-${z}h-${z * 0.5}l${z}-${z * 1.1}h-${z * 0.4}z`} />
const Trunk = ({ x, w, f }: { x: number; w: number; f: string }) => <P f={f} d={`M${x - w} 300Q${x - w * 0.5} 180 ${x - w * 0.8} 30h${w * 1.6}Q${x + w * 0.5} 180 ${x + w * 1.1} 300z`} />
const Comb = ({ r, at }: { r: number; at: [x: number, y: number, f: string][] }) => at.map(([x, y, f]) => (
  <P key={`${x}${y}`} f={f} d={`M${[0, 1, 2, 3, 4, 5].map((i) => `${(x + r * Math.sin((i * Math.PI) / 3)).toFixed(1)} ${(y - r * Math.cos((i * Math.PI) / 3)).toFixed(1)}`).join('L')}z`} />
))
/** A corner web: spokes from one point between two angles, with sagging threads across them. */
function Web({ x, y, r, from, to }: { x: number; y: number; r: number; from: number; to: number }) {
  const at = (i: number, d: number) => { const a = ((from + ((to - from) * i) / 4) * Math.PI) / 180; return `${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}` }
  let d = ''
  for (let i = 0; i <= 4; i++) d += `M${x} ${y}L${at(i, r)}`
  for (const k of [0.35, 0.62, 0.9]) for (let i = 0; i < 4; i++) d += `M${at(i, r * k)}Q${at(i + 0.5, r * k * 0.8)} ${at(i + 1, r * k)}`
  return <path d={d} fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.6" />
}

/** What stands in the distance on each stage. */
const VIEWS: ((l: Look) => ReactNode)[] = [
  (l) => <>
    <P d="M0 250Q60 170 130 225Q200 150 320 235V360H0z" f={l.far} /><Pine x={96} y={236} z={13} f={l.mid} /><Pine x={228} y={232} z={15} f={l.mid} />
    <P d="M0 285Q50 205 110 262Q160 280 215 258Q270 205 320 280V360H0z" f={l.mid} />
  </>,
  (l) => <>
    <P d="M0 250Q90 190 170 236Q240 200 320 240V360H0z" f={l.far} /><P d="M0 272Q80 226 150 262Q230 230 320 268V360H0z" f={l.mid} />
  </>,
  (l) => <>
    <P d="M0 260L70 175L112 238L165 168L214 240L262 186L320 250V360H0z" f={l.far} />
    <Line d="M84 300Q92 210 76 150M84 218L60 180M85 196L106 164M242 300Q232 214 250 138M240 222L264 186M241 200L220 166" c={l.near} w={9} />
    <P d="M0 278Q70 246 150 272Q230 246 320 276V360H0z" f={l.mid} />
  </>,
  (l) => <>
    {[84, 132, 190, 238].map((x, i) => <Trunk key={x} x={x} w={9 + (i % 2) * 3} f={l.far} />)}
    <P d="M120 40L70 300H130L160 40zM196 40L176 300H236L230 40z" f="#fff" o={0.16} /><Trunk x={64} w={18} f={l.mid} /><Trunk x={256} w={18} f={l.mid} />
    <P d="M0 276Q80 252 160 272Q240 252 320 276V360H0z" f={l.mid} />
  </>,
  (l) => <>
    <P d="M0 262L60 196L104 246L160 182L216 246L262 192L320 258V360H0z" f={l.far} />
    <Line d="M78 300C70 240 100 220 84 170M84 226L58 196M86 204L112 178M244 300C252 240 222 214 238 160M238 222L264 192M237 198L212 172" c={l.near} w={10} />
    <P d="M0 280Q80 250 160 274Q240 250 320 280V360H0z" f={l.mid} />
  </>,
]
/** What hangs from the arch on each stage. */
const HANGING: ReactNode[] = [
  <>
    <P d="M58 150V120Q64 86 92 74Q96 110 104 74Q122 58 138 52Q142 92 150 50Q176 46 186 54Q190 82 198 58Q226 72 236 86Q242 130 250 104Q262 124 262 150V46H58z" f="#7fe06a" />
    <circle className="drip" cx="146" cy="92" r="4.5" fill="#7fe06a" />
  </>,
  <>
    <Comb r={13} at={[[72, 102, '#ffc845'], [95, 102, '#f5b53a'], [84, 82, '#ffd75e'], [107, 82, '#f0a52c']]} />
    <Comb r={11} at={[[238, 96, '#ffc845'], [228, 78, '#ffd75e']]} />
  </>,
  <><Web x={64} y={96} r={92} from={-18} to={96} /><Web x={252} y={92} r={62} from={82} to={190} /></>,
  <>
    <P d="M56 160Q70 92 130 56Q100 50 80 70Q60 90 56 160zM264 160Q250 92 190 56Q220 50 240 70Q260 90 264 160z" f="#2f7a55" />
    {[[74, 104], [92, 82], [116, 66], [246, 104], [228, 82], [204, 66]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="11" ry="6" transform={`rotate(${x < 160 ? -45 : 45} ${x} ${y})`} fill="#62b86b" />)}
  </>,
  <>
    <Line d="M56 300C84 240 48 200 76 130C88 100 70 90 90 66M264 300C236 240 272 206 244 140C232 108 250 96 228 68" c="#35101f" w={13} />
    <P d="M70 190l20-9-14 18zM250 196l-20-9 14 18zM72 130l22 3-20 9z" f="#35101f" />
  </>,
]

// The stones are the same on every stage: ten in the arch with a keystone in the middle, and four in each pillar.
const SHADES = ['#a7a3c6', '#8f8ab2', '#9b96bd', '#837ea8'], OUTER = 130, INNER = 104
const ARCH = Array.from({ length: 11 }, (_, i) => {
  const gap = 0.012, a = Math.PI * (i / 11 + gap), b = Math.PI * ((i + 1) / 11 - gap)
  const at = (t: number, d: number) => `${(160 - Math.cos(t) * d).toFixed(1)} ${(150 - Math.sin(t) * d).toFixed(1)}`
  return i !== 5 && <P key={i} f={SHADES[i % 4]} d={`M${at(a, INNER)}L${at(a, OUTER)}A${OUTER} ${OUTER} 0 0 1 ${at(b, OUTER)}L${at(b, INNER)}A${INNER} ${INNER} 0 0 0 ${at(a, INNER)}z`} />
})
const PILLARS = ([[27, [44, 30, 50, 38]], [262, [34, 48, 32, 48]]] as [number, number[]][]).map(([x, heights], side) => heights.map((h, i) => {
  const y = 153 + heights.slice(0, i).reduce((a, b) => a + b, 0)
  return <g key={`${x}${y}`}><rect x={x} y={y} width="31" height={h - 2} rx="3" fill={SHADES[(i + side * 2) % 4]} /><rect x={x} y={y} width="31" height="4" rx="2" fill="#fff" opacity=".2" /></g>
}))

export const Gateway = memo(({ stage }: { stage: number }) => {
  const l = LOOKS[stage], [x, y, r] = l.sun
  return (
    <svg viewBox="0 0 320 360" aria-hidden="true">
      <defs>
        <clipPath id="gate-hole"><path d="M58 322V150A102 102 0 0 1 262 150V322z" /></clipPath>
        <radialGradient id="gate-glow"><stop stopColor={l.glow} stopOpacity=".75" /><stop offset="1" stopColor={l.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id="gate-sky" x2="0" y2="1"><stop stopColor={l.sky} /><stop offset=".72" stopColor={l.glow} /></linearGradient>
      </defs>
      <ellipse cx="160" cy="180" rx="190" ry="200" fill="url(#gate-glow)" opacity=".5" />
      <ellipse cx="160" cy="346" rx="150" ry="13" fill="#0004" />
      <P d="M26 322V150A134 134 0 0 1 294 150V322z" f="#3a3160" />
      <g clipPath="url(#gate-hole)">
        <rect width="320" height="360" fill="url(#gate-sky)" />
        <circle cx={x} cy={y} r={r * 1.7} fill="#fff" opacity=".14" /><circle cx={x} cy={y} r={r} fill="#fffbe0" opacity=".85" />
        {VIEWS[stage](l)}
        <P d="M0 290Q160 262 320 290V360H0z" f={l.ground} />
        <P d="M148 274Q176 288 140 304Q96 326 104 360H226Q232 322 192 306Q160 292 172 274z" f={l.path} />
        {HANGING[stage]}
        <path d="M58 322V150A102 102 0 0 1 262 150V322" fill="none" stroke="#1a1238" strokeOpacity=".4" strokeWidth="14" />
      </g>
      {ARCH}{PILLARS}
      <P d="M136 12h48l-8 42h-32z" f="#c3bfe0" /><P d="M136 12h48l-2 8h-44z" f="#e6e3f7" />
      <P d="M160 22l11 11-11 13-11-13z" f={l.gem} /><P d="M160 22l11 11h-22z" f="#fff" o={0.45} />
      <rect x="14" y="318" width="292" height="15" rx="5" fill="#a7a3c6" /><rect x="14" y="318" width="292" height="5" rx="2.5" fill="#d6d3ec" />
      <rect y="333" width="320" height="16" rx="5" fill="#77719f" /><rect y="333" width="320" height="5" rx="2.5" fill="#9f9ac4" />
      <P d="M104 318H226L244 349H86z" f={l.path} o={0.55} />
      {[22, 298].map((x) => <g key={x} fill={l.ground}><ellipse cx={x} cy="318" rx="17" ry="7" /><ellipse cx={x + 6} cy="313" rx="9" ry="6" /></g>)}
    </svg>
  )
})
