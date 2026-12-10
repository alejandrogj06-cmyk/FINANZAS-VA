import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { euro, mesNombre } from '../lib/format'

export const PALETA = ['#a98bff', '#4cc9ff', '#ff6b8b', '#34e0a1', '#ffc15e', '#ff8fd8', '#7aa2ff', '#5ef0e0', '#ff9a4d', '#c6f36b', '#e08bff', '#62b6ff', '#ffd76b', '#8ef5b8', '#ff7aa8', '#9fb4ff', '#6be3ff', '#ffb38a', '#b8a3ff', '#7cf7c9']
export const colorDe = (cfg, id) => {
  const i = cfg.categorias.findIndex((c) => c.id === id)
  return PALETA[(i < 0 ? 0 : i) % PALETA.length]
}
export const COLOR_TIPO = { gasto: 'var(--gasto)', ingreso: 'var(--ingreso)', meta: 'var(--meta)' }
export const colorUso = (u) => (u == null ? '#7aa2ff' : u > 1.005 ? 'linear-gradient(90deg,#ff7a95,#ff4d6d)' : u >= 0.995 ? 'linear-gradient(90deg,#a98bff,#7aa2ff)' : u >= 0.8 ? 'linear-gradient(90deg,#ffd76b,#ff9a4d)' : 'linear-gradient(90deg,#3df5c2,#4cc9ff)')

export const vibrar = (ms = 8) => { try { navigator.vibrate?.(ms) } catch {} }

export function Fondo() {
  return (
    <div className="fondo" aria-hidden>
      <div className="blob b1" /><div className="blob b2" /><div className="blob b3" /><div className="blob b4" />
      <div className="grano" />
    </div>
  )
}

export function Glass({ as: Tag = 'div', className = '', pad, press, fuerte, children, ...p }) {
  return <Tag className={`glass ${pad ? 'pad' : ''} ${press ? 'press' : ''} ${fuerte ? 'fuerte' : ''} ${className}`} {...p}>{children}</Tag>
}

export function Seg({ opciones, valor, onChange, className = '' }) {
  const ref = useRef(null)
  const [pill, setPill] = useState({ left: 4, width: 0 })
  useLayoutEffect(() => {
    const el = ref.current?.querySelector(`[data-v="${CSS.escape(String(valor))}"]`)
    if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth })
  }, [valor, opciones.length])
  return (
    <div ref={ref} className={`glass seg ${className}`}>
      <span className="pill" style={{ left: pill.left, width: pill.width }} />
      {opciones.map((o) => (
        <button key={o.v} data-v={o.v} className={o.v === valor ? 'on' : ''} onClick={() => { vibrar(); onChange(o.v) }}>{o.l}</button>
      ))}
    </div>
  )
}

// Bloquea la página de detrás sin que salte (también al abrir/cerrar el teclado del móvil)
let bloqueos = 0
let scrollGuardado = 0
function bloquearScroll() {
  if (bloqueos++ > 0) return
  scrollGuardado = window.scrollY
  const b = document.body.style
  b.position = 'fixed'; b.top = `-${scrollGuardado}px`; b.left = '0'; b.right = '0'; b.width = '100%'
}
function desbloquearScroll() {
  if (--bloqueos > 0) return
  const b = document.body.style
  b.position = ''; b.top = ''; b.left = ''; b.right = ''; b.width = ''
  window.scrollTo(0, scrollGuardado)
}

export function Hoja({ abierta, onClose, titulo, children }) {
  const ref = useRef(null)
  const cerrar = useRef(onClose)
  cerrar.current = onClose
  useLayoutEffect(() => {
    if (!abierta) return
    bloquearScroll()
    // Pone el cursor en la casilla principal sin mover la página
    const t = setTimeout(() => document.querySelector('.hoja [data-autofocus]')?.focus({ preventScroll: true }), 80)
    const esc = (e) => e.key === 'Escape' && cerrar.current()
    window.addEventListener('keydown', esc)
    // Teclado del móvil: la ventana se apoya justo encima y la casilla activa se centra dentro de ella
    const vv = window.visualViewport
    const ajustar = () => {
      const el = ref.current
      if (!el || !vv) return
      const teclado = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
      el.style.bottom = `${teclado}px`
      el.style.maxHeight = `${Math.round(vv.height * 0.94)}px`
    }
    let tf
    const alEnfocar = (e) => {
      const el = ref.current
      if (!el || !el.contains(e.target) || e.target.tagName !== 'INPUT') return
      clearTimeout(tf)
      tf = setTimeout(() => {
        ajustar()
        const r = e.target.getBoundingClientRect(), h = el.getBoundingClientRect()
        if (r.top < h.top + 60 || r.bottom > h.bottom - 20) el.scrollBy({ top: r.top - h.top - h.height / 3, behavior: 'smooth' })
      }, 280)
    }
    vv?.addEventListener('resize', ajustar)
    vv?.addEventListener('scroll', ajustar)
    document.addEventListener('focusin', alEnfocar)
    ajustar()
    return () => {
      clearTimeout(t)
      clearTimeout(tf)
      vv?.removeEventListener('resize', ajustar)
      vv?.removeEventListener('scroll', ajustar)
      document.removeEventListener('focusin', alEnfocar)
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur()
      window.removeEventListener('keydown', esc)
      desbloquearScroll()
    }
  }, [abierta])
  if (!abierta) return null
  // Se monta directamente en <body> para que siempre se coloque respecto a la pantalla
  return createPortal(
    <>
      <div className="velo" onClick={() => cerrar.current()} />
      <div ref={ref} className="glass hoja" role="dialog" aria-modal="true">
        <div className="asa" />
        {titulo && <h3>{titulo}</h3>}
        {children}
      </div>
    </>,
    document.body
  )
}

export function Toggle({ on, onChange }) {
  return <button type="button" className={`toggle ${on ? 'on' : ''}`} onClick={() => { vibrar(); onChange(!on) }} aria-pressed={on} />
}

export function Barra({ valor, color, alto }) {
  const w = Math.max(0, Math.min(1, valor || 0))
  return <div className="barra" style={alto ? { height: alto } : null}><i style={{ width: `${w * 100}%`, background: color }} /></div>
}

export function Anillo({ valor = 0, tam = 120, grosor = 12, colores = ['#a98bff', '#4cc9ff'], children }) {
  const r = (tam - grosor) / 2
  const C = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, Number.isFinite(valor) ? valor : 0))
  const id = useRef('g' + Math.random().toString(36).slice(2)).current
  return (
    <div style={{ position: 'relative', width: tam, height: tam, flex: 'none' }}>
      <svg width={tam} height={tam} style={{ transform: 'rotate(-90deg)' }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={colores[0]} /><stop offset="1" stopColor={colores[1]} /></linearGradient></defs>
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" style={{ stroke: 'rgb(var(--tinta) / .1)' }} strokeWidth={grosor} />
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={grosor} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - v)} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)', filter: `drop-shadow(0 0 6px ${colores[0]}88)` }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  )
}

export function Donut({ datos, tam = 200, grosor = 26, centro }) {
  const total = datos.reduce((s, d) => s + d.valor, 0)
  const r = (tam - grosor) / 2
  const C = 2 * Math.PI * r
  let acc = 0
  const gap = datos.length > 1 ? 3 : 0
  return (
    <div style={{ position: 'relative', width: tam, height: tam, margin: '0 auto' }}>
      <svg width={tam} height={tam} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" style={{ stroke: 'rgb(var(--tinta) / .08)' }} strokeWidth={grosor} />
        {total > 0 && datos.map((d, i) => {
          const len = (d.valor / total) * C
          const el = <circle key={i} cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={d.color} strokeWidth={grosor} strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={-acc} strokeLinecap="butt" style={{ filter: `drop-shadow(0 0 5px ${d.color}66)` }} />
          acc += len
          return el
        })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{centro}</div>
    </div>
  )
}

// Barras dobles ingresos/gastos + línea de ahorro
export function Grafico12({ serie, mesSel, onMes, hasta }) {
  const reales = serie.filter((s) => !hasta || s.mes <= hasta)
  const W = 340, H = 170, pb = 22, pt = 10
  const max = Math.max(1, ...serie.map((s) => Math.max(s.ingresos, s.gastos)))
  const min = Math.min(0, ...serie.map((s) => s.ahorro))
  const rango = max - min
  const y = (v) => pt + (H - pt - pb) * (1 - (v - min) / rango)
  const bw = W / serie.length
  const pts = reales.map((s, i) => `${i * bw + bw / 2},${y(s.ahorro)}`).join(' ')
  const hayDatos = serie.some((s) => s.ingresos || s.gastos)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id="gi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5ef5c0" /><stop offset="1" stopColor="#34e0a1" stopOpacity=".35" /></linearGradient>
        <linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff8fa6" /><stop offset="1" stopColor="#ff6b8b" stopOpacity=".35" /></linearGradient>
      </defs>
      <line x1="0" x2={W} y1={y(0)} y2={y(0)} style={{ stroke: 'rgb(var(--tinta) / .15)' }} />
      {serie.map((s, i) => {
        const x = i * bw
        const sel = s.mes === mesSel
        return (
          <g key={s.mes} onClick={() => onMes?.(s.mes)} style={{ cursor: 'pointer' }}>
            {sel && <rect x={x + 1} y={0} width={bw - 2} height={H - 4} rx="9" style={{ fill: 'rgb(var(--tinta) / .08)' }} />}
            <rect x={x + bw * 0.18} y={y(s.ingresos)} width={bw * 0.3} height={Math.max(0, y(0) - y(s.ingresos))} rx="3" fill="url(#gi)" />
            <rect x={x + bw * 0.52} y={y(s.gastos)} width={bw * 0.3} height={Math.max(0, y(0) - y(s.gastos))} rx="3" fill="url(#gg)" />
            <text x={x + bw / 2} y={H - 4} textAnchor="middle" fontSize="9.5" fontWeight={sel ? 800 : 600} style={{ fill: sel ? 'var(--txt)' : 'var(--txt3)' }}>{mesNombre(s.mes, true).split(' ')[0]}</text>
          </g>
        )
      })}
      {hayDatos && <polyline points={pts} fill="none" stroke="#4cc9ff" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 4px #4cc9ff)' }} />}
      {hayDatos && reales.map((s, i) => <circle key={i} cx={i * bw + bw / 2} cy={y(s.ahorro)} r={s.mes === mesSel ? 4 : 2.4} fill="#fff" stroke="#4cc9ff" strokeWidth="1.5" />)}
    </svg>
  )
}

export function Area({ puntos, color = '#4cc9ff', alto = 120, etiquetas }) {
  const id = useRef('a' + Math.random().toString(36).slice(2)).current
  if (!puntos.length) return null
  const W = 340, H = alto, p = 6
  const max = Math.max(...puntos), min = Math.min(...puntos)
  const r = max - min || 1
  const x = (i) => p + (i / Math.max(1, puntos.length - 1)) * (W - 2 * p)
  const y = (v) => p + (H - 2 * p - 14) * (1 - (v - min) / r)
  const d = puntos.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".45" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${d} L${x(puntos.length - 1)},${H - 14} L${x(0)},${H - 14} Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 5px ${color})` }} />
      {etiquetas && etiquetas.map((t, i) => <text key={i} x={i === 0 ? p : W - p} y={H - 2} textAnchor={i === 0 ? 'start' : 'end'} fontSize="10" style={{ fill: 'var(--txt3)' }} fontWeight="600">{t}</text>)}
    </svg>
  )
}

export function Toast({ msg }) {
  if (!msg) return null
  return <div className="glass fuerte toast">{msg}</div>
}

export const Euro = ({ v, dec, className = '' }) => <span className={`num ${className}`}>{euro(v, dec)}</span>
