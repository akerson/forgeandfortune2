// Vector art for the menus and the forge. Characters and gear stay as pixel art in public/art.
import { memo, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import type { SkillId } from '../rules/content'

const Svg = ({ children, box = '0 0 64 64', className }: { children: ReactNode; box?: string; className?: string }) => (
  <svg viewBox={box} className={className} aria-hidden="true">{children}</svg>
)
/** An outlined shape, and a plain one for shading on top of it. */
const O = ({ d, f, w = 3.5 }: { d: string; f: string; w?: number }) => <path d={d} fill={f} stroke="#1b1640" strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
const N = ({ d, f }: { d: string; f: string }) => <path d={d} fill={f} />
const GOLD = '#ffc542', WOOD = '#7a4526'

const Sword = () => (
  <><O d="M8 6L14 5L44 37L37 44L5 14z" f="#eaf1fb" /><N d="M12 7L43 38L40 41z" f="#9fb0ca" /><O d="M31 47L47 31L51 35L35 51z" f={GOLD} /><O d="M45 42L58 55L54 59L41 46z" f={WOOD} /></>
)
const Blade = ({ light = '#f2f7ff', dark = '#9fb0ca' }) => (
  <><O d="M50 5L58 7L59 14L29 45L20 36z" f={light} /><N d="M57 9L26 42L23 39z" f={dark} /><O d="M14 33L32 51L27 55L10 38z" f={GOLD} /><O d="M17 44L21 48L10 59L5 54z" f={WOOD} /></>
)
const Shield = () => <><O d="M32 5L55 12V32Q53 50 32 60Q11 50 9 32V12z" f="#dbe4f2" /><N d="M32 11L50 16V32Q48 46 32 54z" f="#8fa3c6" /></>
const Heart = ({ x = 0, y = 0, z = 1 }) => <g transform={`translate(${x} ${y}) scale(${z})`}><O d="M32 56Q6 38 6 22Q6 8 19 8Q28 8 32 17Q36 8 45 8Q58 8 58 22Q58 38 32 56z" f="#ff7f96" /></g>

export const Swords = () => <Svg><Sword /><g transform="matrix(-1 0 0 1 64 0)"><Sword /></g></Svg>
export const Chest = () => (
  <Svg><O d="M7 28Q7 10 20 10H44Q57 10 57 28z" f="#c4743c" /><O d="M7 28H57V54H7z" f="#a9592b" /><N d="M9 46h46v6H9z" f="#7a3d1b" /><O d="M14 11h7v43h-7zM43 11h7v43h-7z" f={GOLD} /><O d="M25 23h14v14H25z" f={GOLD} /><circle cx="32" cy="30" r="2.8" fill="#1b1640" /></Svg>
)
export const AnvilIcon = () => (
  <Svg><O d="M3 21Q12 27 20 27H61V37H46Q40 39 41 45Q42 49 51 51V57H13V51Q22 49 23 45Q24 39 18 36Q8 33 3 21z" f="#8f9dc0" /><O d="M3 21Q11 15 20 14H56L61 27H20Q10 27 3 21z" f="#dbe4f2" /></Svg>
)
export const Helm = () => <Svg><O d="M11 52V29Q12 9 32 7Q52 9 53 29V52L38 58V38H26V58z" f="#dbe4f2" /><N d="M34 9Q50 11 51 29V50L42 54V34Q42 18 34 9z" f="#9fb0ca" /><O d="M28 4h8v22h-8z" f="#e23d4b" /></Svg>
export const LoomIcon = () => <Svg><O d="M8 6h8v53H8zM48 6h8v53h-8z" f={WOOD} /><O d="M4 9H60V18H4z" f="#a9592b" /><path d="M20 19V50M26 19V50M32 19V50M38 19V50M44 19V50" stroke="#f6e3b4" strokeWidth="2.6" /><O d="M17 31H47V51H17z" f="#e2566a" /><N d="M19 36h26v4H19zM19 44h26v3H19z" f="#ffd257" /><O d="M4 50H60V57H4z" f="#a9592b" /></Svg>
export const BenchIcon = () => <Svg><O d="M9 38h9v21H9zM46 38h9v21h-9z" f={WOOD} /><O d="M3 31H61V41H3z" f="#c98345" /><O d="M22 31L32 12L42 31z" f="#5cc7ff" /><N d="M32 16L38 30H32z" f="#fff8" /><path d="M14 29a7 7 0 1 1 1 0" fill="none" stroke={GOLD} strokeWidth="4" /><O d="M46 31V21h7v10z" f={GOLD} /></Svg>
export const FurnaceIcon = () => <Svg><O d="M22 4H42V18H22z" f="#8f9dc0" /><O d="M8 57V30Q8 15 32 15T56 30V57z" f="#7d7396" /><path d="M10 30h11M43 30h11M9 43h9M46 43h9" stroke="#4d4368" strokeWidth="3" /><O d="M19 57V42Q19 30 32 30T45 42V57z" f="#45142a" /><N d="M23 57q-3-9 4-14 1 4 3 5 0-9 4-12 1 7 5 10 4 5 1 11z" f="#ff9426" /><N d="M28 57q-1-5 4-9 5 4 4 9z" f="#ffd35c" /></Svg>
export const Bag = () => <Svg><O d="M14 24Q14 8 32 8T50 24z" f="#a9592b" /><O d="M9 24H55V50Q55 57 48 57H16Q9 57 9 50z" f="#c98345" /><O d="M9 24H55V33Q32 43 9 33z" f="#a9592b" /><O d="M26 31h12v11H26z" f={GOLD} /></Svg>
export const Scroll = () => (
  <Svg><O d="M14 8H50V50Q50 57 43 57H20Q14 57 14 50z" f="#f6e3b4" /><O d="M8 8q0-4 5-4h34q5 0 5 5v4H14q-6 0-6-5z" f="#d9a866" /><path d="M23 25l4 4 7-8M23 41l4 4 7-8" fill="none" stroke="#2fa855" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><N d="M38 24h7v4h-7zM38 40h7v4h-7z" f="#a8814a" /></Svg>
)
export const Lock = () => (
  <Svg><path d="M20 30V21a12 12 0 0 1 24 0V30" fill="none" stroke="#1b1640" strokeWidth="13" /><path d="M20 30V21a12 12 0 0 1 24 0V30" fill="none" stroke="#c9cfe2" strokeWidth="6" /><O d="M12 29H52V56H12z" f={GOLD} /></Svg>
)
export const Up = () => <Svg className="up"><circle cx="32" cy="32" r="27" fill="#2fc45a" stroke="#fff" strokeWidth="5" /><N d="M32 13L48 32H38V49H26V32H16z" f="#fff" /></Svg>
export const Arrow = () => <Svg><path fill="#fff" stroke="#fff" strokeWidth="6" strokeLinejoin="round" d="M44 12L18 32L44 52z" /></Svg>
export const Pause = () => <Svg><path fill="#fff" d="M12 8h14v48H12zM38 8h14v48H38z" /></Svg>
export const Cog = () => <Svg><path fill="#fff" d="M27 5h10l2 8 5 2 7-4 7 7-4 7 2 5 8 2v8l-8 2-2 5 4 7-7 7-7-4-5 2-2 8H27l-2-8-5-2-7 4-7-7 4-7-2-5-8-2v-8l8-2 2-5-4-7 7-7 7 4 5-2zM32 22a11 11 0 1 0 0 22 11 11 0 0 0 0-22z" /></Svg>

export const SKILL_ICONS: Record<SkillId, ReactNode> = {
  strike: <Svg><Blade /></Svg>,
  doubleTap: <Swords />,
  coldCuts: <Svg><Blade light="#9fe3ff" dark="#4aa7e8" /><N d="M46 38h4v7l6-3 2 3-6 4 6 4-2 3-6-3v7h-4v-7l-6 3-2-3 6-4-6-4 2-3 6 3z" f="#fff" /></Svg>,
  riposte: <Svg><Shield /><g transform="translate(14 12) scale(.72)"><Blade /></g></Svg>,
  protect: <Svg><Shield /><N d="M28 20h8v8h8v8h-8v10h-8V36h-8v-8h8z" f={GOLD} /></Svg>,
  restore: <Svg><Heart /><N d="M28 18h8v8h8v8h-8v8h-8v-8h-8v-8h8z" f="#fff" /></Svg>,
  rejuvenate: <Svg><Heart x={14} y={-2} z={0.56} /><Heart x={-3} y={26} z={0.56} /><Heart x={31} y={26} z={0.56} /></Svg>,
  meteor: <Svg><O d="M60 3Q52 30 41 44L20 23Q36 12 60 3z" f={GOLD} /><O d="M36 23Q48 36 36 49Q23 60 11 50Q2 38 13 26Q25 14 36 23z" f="#b06a4a" /><N d="M14 32q5-7 11-5-2 6-8 8z" f="#7a4028" /></Svg>,
  apocalypse: <Svg><O d="M32 2L38 17L53 9L48 25L63 31L48 38L54 54L38 47L32 62L26 47L10 54L16 38L1 31L16 25L11 9L26 17z" f="#ffb52e" /><circle cx="32" cy="32" r="10" fill="#fff3c0" /></Svg>,
}

// Scenery

/** One colour for each stage. */
export const TINTS = ['#2f8f63', '#c48a22', '#8c3f74', '#3b8f8a', '#a8392f']
const grass = (c: string) => `color-mix(in srgb, ${c} 45%, #7fd36b)`, edge = (c: string) => `color-mix(in srgb, ${c} 42%, #1c4a3e)`, pine = (c: string) => `color-mix(in srgb, ${c} 30%, #173f3c)`
const tree = ([x, y, z]: number[]) => `M${x} ${y - z * 3}l${z * 0.9} ${z * 1.2}h-${z * 0.4}l${z * 0.9} ${z * 1.1}h-${z * 0.5}l${z * 0.9} ${z * 1.2}H${x - z * 1.8}l${z * 0.9}-${z * 1.2}h-${z * 0.5}l${z * 0.9}-${z * 1.1}h-${z * 0.4}z`
const Trees = ({ at, tint }: { at: number[][]; tint: string }) => <g style={{ fill: pine(tint) }}>{at.map((a) => <path key={a[0]} d={tree(a)} />)}</g>

/** The floating field that fights happen on. */
export const Ground = memo(({ stage }: { stage: number }) => (
  <Svg box="0 0 392 320" className="ground">
    <N d="M10 190Q20 268 92 296L150 318L196 332L246 318L300 296Q372 268 382 190z" f="#4b2f38" />
    <path style={{ fill: edge(TINTS[stage]) }} d="M6 180V196Q40 302 196 304T386 196V180z" />
    <ellipse cx="196" cy="182" rx="190" ry="110" style={{ fill: grass(TINTS[stage]) }} />
    <ellipse cx="196" cy="186" rx="150" ry="80" fill="#f3dfae" opacity=".3" />
    <Trees tint={TINTS[stage]} at={[[42, 138, 13], [20, 162, 10], [350, 138, 13], [374, 162, 10], [84, 108, 9], [310, 108, 9]]} />
  </Svg>
))

const SPECKS = [[9, 24], [20, 58], [86, 20], [93, 52], [30, 14], [72, 12], [6, 68], [90, 70]]
export const Motes = memo(() => <div className="motes" aria-hidden="true">{SPECKS.map(([x, y], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `-${i * 0.9}s`, scale: `${0.6 + (i % 3) * 0.35}` }} />)}</div>)

// Forge

/** One layer of flames as a looping set of outlines. Tips sway while the base stays put. */
function flames(count: number, height: number, sway: number, phase: number) {
  const w = 200 / count, v = 72, f = (n: number) => n.toFixed(1)
  return Array.from({ length: 9 }, (_, k) => {
    let d = `M-20 100V${v}`
    for (let i = -1; i <= count; i++) {
      const a = (k / 8) * Math.PI * 2 + phase + i * 1.9, x = i * w
      const tall = height * (0.72 + 0.28 * Math.sin(i * 2.6 + phase)) * (1 + 0.1 * Math.sin(a + 1))
      const tip = x + w / 2 + Math.sin(a) * sway, mid = Math.sin(a - 0.9) * sway * 0.45
      d += `L${f(x)} ${v}C${f(x + w * 0.02 + mid * 0.3)} ${f(v - tall * 0.35)} ${f(x + w * 0.34 + mid)} ${f(v - tall * 0.5)} ${f(tip)} ${f(v - tall)}`
        + `C${f(x + w * 0.72 + mid)} ${f(v - tall * 0.55)} ${f(x + w * 0.98 + mid * 0.3)} ${f(v - tall * 0.3)} ${f(x + w)} ${v}`
    }
    return `${d}V100H-20z`
  })
}
const FIRE = [
  { fill: '#e8541f', secs: 3.4, paths: flames(4, 66, 13, 0) },
  { fill: '#ff9426', secs: 2.9, paths: flames(5, 48, 11, 2) },
  { fill: '#ffd35c', secs: 2.3, paths: flames(6, 30, 8, 4) },
]
export const Hearth = memo(() => {
  const ref = useRef<HTMLDivElement>(null)
  // CSS cannot stop this kind of animation, so reduced motion is handled here.
  useEffect(() => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) ref.current?.querySelectorAll('svg').forEach((s) => s.pauseAnimations()) }, [])
  return (
    <div className="hearth" ref={ref} aria-hidden="true">
      {FIRE.map(({ fill, secs, paths }) => (
        <svg key={fill} viewBox="0 0 200 100" preserveAspectRatio="none"><path fill={fill} d={paths[0]}><animate attributeName="d" dur={`${secs}s`} repeatCount="indefinite" values={paths.join(';')} /></path></svg>
      ))}
    </div>
  )
})

export const Anvil = memo(() => {
  const line = { stroke: '#21131f', strokeWidth: 3, strokeLinejoin: 'round' } as const
  return (
    <Svg box="0 0 240 150" className="anvil">
      <defs>
        <linearGradient id="iron-side" x2="0" y2="1"><stop stopColor="#565064" /><stop offset=".45" stopColor="#3a3245" /><stop offset="1" stopColor="#51303a" /></linearGradient>
        <linearGradient id="iron-top" x2="1"><stop stopColor="#b9a9ac" /><stop offset=".5" stopColor="#8f8794" /><stop offset="1" stopColor="#b59d9b" /></linearGradient>
      </defs>
      <ellipse cx="122" cy="145" rx="104" ry="7" fill="#1d0c16" opacity=".55" />
      <path fill="url(#iron-side)" {...line} d="M4 40Q34 56 70 56H236V86H184Q164 92 166 110Q168 120 198 126V145H46V126Q76 120 78 110Q80 92 66 84Q24 76 4 40z" />
      <path fill="url(#iron-top)" {...line} d="M4 40Q36 24 72 20H218L236 56H70Q34 56 4 40z" />
      <path fill="#ffe0b0" opacity=".55" d="M30 50Q50 54 70 54.5H235V58H70Q48 58 30 50z" /><path fill="#21131f" d="M200 28h11l3 8h-11z" />
      <g fill="#ff8a35">
        <path opacity=".85" d="M10 48Q32 76 68 82L70 86Q28 78 10 48z" /><path opacity=".7" d="M231 60h4v24h-34v-4h30zM48 128l28-7 2 4-26 7v11h-4zM196 128l-26-7-3 4 25 7v11h4z" />
        <path opacity=".35" d="M81 92q5 9 1 20l-5 6q5-14 4-26zM163 92q-5 9-1 20l5 6q-5-14-4-26z" />
      </g>
    </Svg>
  )
})

export const Hammer = () => (
  <>
    <div className="hammer"><Svg><O d="M34 30L40 24L62 54Q62 60 56 61z" f={WOOD} /><O d="M8 26L30 6L42 20L20 41z" f="#aab8d4" /><N d="M12 26L30 10L34 15L16 31z" f="#f2f7ff" /><O d="M4 27L10 21L25 39L19 45z" f="#7384a8" /></Svg></div>
    <div className="sparks">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--a': `${i * 30 + (i % 3) * 9}deg`, '--r': `${56 + (i % 4) * 15}px` } as CSSProperties} />)}</div>
  </>
)
