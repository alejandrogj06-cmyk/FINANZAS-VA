import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Home, List, PiggyBank, Plus, Target, Settings, ChevronLeft, ChevronRight, CloudOff } from 'lucide-react'
import { store, supabase, MODO_DEMO } from './lib/store'
import { addMes, mesNombre, mesKey } from './lib/format'
import { Fondo, Glass, Seg, Toast, vibrar } from './components/ui'
import Inicio from './screens/Inicio'
import Movimientos from './screens/Movimientos'
import Presupuesto from './screens/Presupuesto'
import Ahorro from './screens/Ahorro'
import Ajustes from './screens/Ajustes'
import MovSheet from './screens/MovSheet'
import Login from './screens/Login'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

export default function App() {
  const [sesion, setSesion] = useState(MODO_DEMO ? { user: { email: 'demo' } } : undefined)

  useEffect(() => {
    if (MODO_DEMO) return
    supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  if (sesion === undefined) return <><Fondo /></>
  if (!sesion) return <><Fondo /><Login /></>
  return <Principal sesion={sesion} />
}

function Principal({ sesion }) {
  const [data, setData] = useState(() => store.cached?.() || null)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('inicio')
  const [mes, setMes] = useState(mesKey(new Date()))
  const [vista, setVista] = useState('conj')
  const [editando, setEditando] = useState(null) // null | {} nuevo | mov
  const [toast, setToast] = useState(null)
  const [offline, setOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const off = store.subscribe(setData)
    store.load().then(setData).catch((e) => setError(e.message || String(e)))
    const on = () => { setOffline(false); store.refresh?.().catch(() => {}) }
    const of = () => setOffline(true)
    const vis = () => document.visibilityState === 'visible' && navigator.onLine && store.refresh?.().catch(() => {})
    window.addEventListener('online', on); window.addEventListener('offline', of); document.addEventListener('visibilitychange', vis)
    return () => { off(); window.removeEventListener('online', on); window.removeEventListener('offline', of); document.removeEventListener('visibilitychange', vis) }
  }, [])

  const avisar = useCallback((m) => { setToast(m); clearTimeout(window.__t); window.__t = setTimeout(() => setToast(null), 2600) }, [])
  const yo = useMemo(() => {
    const email = (sesion.user?.email || '').toLowerCase()
    return data?.config?.usuarios?.[email] || 'a'
  }, [sesion, data])

  const accion = useCallback(async (fn, ok) => {
    try { await fn(); if (ok) { vibrar(12); avisar(ok) } } catch (e) { avisar('⚠️ ' + (e.message || 'No se pudo guardar')) }
  }, [avisar])

  if (!data) return (
    <><Fondo /><div className="login"><Glass pad className="vacio">{error ? <><div className="gran">⚠️</div><div className="b">No se pudo cargar</div><div className="peq tenue" style={{ marginTop: 6 }}>{error}</div><button className="btn sec2" style={{ marginTop: 16 }} onClick={() => location.reload()}>Reintentar</button></> : <div className="b">Cargando…</div>}</Glass></div></>
  )

  const ctx = { data, cfg: data.config, movs: data.movimientos, saldos: data.saldos, mes, setMes, vista, setVista, yo, sesion, accion, avisar, abrirMov: setEditando, setTab, store }
  const P = data.config.personas

  return (
    <Ctx.Provider value={ctx}>
      <Fondo />
      <div className="app">
        <header className="cab">
          <div className="marca"><div className="logo">VA</div><div>FINANZAS VA<small>{MODO_DEMO ? 'Modo demo · sin sincronizar' : `Hola, ${P[yo]}`}</small></div></div>
          <div className="fila" style={{ gap: 8 }}>
            {offline && <Glass className="ico-btn" title="Sin conexión"><CloudOff size={18} color="#ffc15e" /></Glass>}
            <Glass as="button" press className="ico-btn" onClick={() => setTab('ajustes')} aria-label="Ajustes"><Settings size={19} /></Glass>
          </div>
        </header>

        {tab !== 'ajustes' && tab !== 'movs' && (
          <div className="stack" style={{ marginBottom: 14 }}>
            <SelectorMes />
            {tab === 'inicio' && <Seg opciones={[{ v: 'conj', l: 'Conjunto' }, { v: 'a', l: P.a }, { v: 'v', l: P.v }]} valor={vista} onChange={setVista} />}
          </div>
        )}

        <main key={tab} className="anim-in">
          {tab === 'inicio' && <Inicio />}
          {tab === 'movs' && <Movimientos />}
          {tab === 'presu' && <Presupuesto />}
          {tab === 'ahorro' && <Ahorro />}
          {tab === 'ajustes' && <Ajustes />}
        </main>
      </div>

      <nav className="glass fuerte tabbar">
        <Tab id="inicio" icon={Home} l="Inicio" tab={tab} setTab={setTab} />
        <Tab id="movs" icon={List} l="Movimientos" tab={tab} setTab={setTab} />
        <button className="fab" onClick={() => { vibrar(14); setEditando({}) }} aria-label="Añadir movimiento"><Plus size={30} strokeWidth={2.6} /></button>
        <Tab id="presu" icon={Target} l="Presupuesto" tab={tab} setTab={setTab} />
        <Tab id="ahorro" icon={PiggyBank} l="Ahorro" tab={tab} setTab={setTab} />
      </nav>

      <MovSheet mov={editando} onClose={() => setEditando(null)} />
      <Toast msg={toast} />
    </Ctx.Provider>
  )
}

function Tab({ id, icon: I, l, tab, setTab }) {
  return <button className={`tab ${tab === id ? 'on' : ''}`} onClick={() => { vibrar(); setTab(id); window.scrollTo({ top: 0 }) }}><I size={23} strokeWidth={tab === id ? 2.4 : 1.9} />{l}</button>
}

export function SelectorMes() {
  const { mes, setMes, cfg } = useApp()
  const min = addMes(cfg.inicio, -1)
  return (
    <Glass className="mesbar">
      <button className="ico-btn" onClick={() => { vibrar(); setMes(addMes(mes, -1)) }} disabled={mes <= min} style={{ opacity: mes <= min ? 0.3 : 1 }} aria-label="Mes anterior"><ChevronLeft /></button>
      <button className="mes" onClick={() => setMes(mesKey(new Date()))}>{mesNombre(mes)}{mes !== mesKey(new Date()) && <small>Toca para volver a hoy</small>}</button>
      <button className="ico-btn" onClick={() => { vibrar(); setMes(addMes(mes, 1)) }} aria-label="Mes siguiente"><ChevronRight /></button>
    </Glass>
  )
}
