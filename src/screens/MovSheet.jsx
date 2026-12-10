import { useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Sparkles, Trash2, AlertTriangle, Check } from 'lucide-react'
import { useApp } from '../App'
import { Hoja, Toggle, vibrar } from '../components/ui'
import { hoyISO, parseNum, uid } from '../lib/format'
import { validar, avisoTitular } from '../lib/calc'

const TIPOS = [
  { v: 'gasto', l: 'Gasto', I: ArrowUpRight, d: 'Sale dinero' },
  { v: 'ingreso', l: 'Ingreso', I: ArrowDownLeft, d: 'Entra dinero' },
  { v: 'meta', l: 'Meta', I: Sparkles, d: 'Aparto dinero' },
]

export default function MovSheet({ mov, onClose }) {
  const { cfg, yo, store, accion } = useApp()
  const [m, setM] = useState(null)
  const [txt, setTxt] = useState('')
  const [conBote, setConBote] = useState(false)
  const [intento, setIntento] = useState(false)
  const [borrar, setBorrar] = useState(false)

  useEffect(() => {
    if (!mov) return
    const base = mov.id ? { ...mov } : { fecha: hoyISO(), concepto: '', importe: '', tipo: 'gasto', quien: 'c', categoria: '', bote: '', nota: '' }
    setM(base)
    setTxt(mov.id ? String(mov.importe).replace('.', ',') : '')
    setConBote(!!(mov.id && mov.tipo === 'gasto' && mov.bote))
    setIntento(false)
    setBorrar(false)
  }, [mov, yo])

  if (!mov || !m) return null
  const set = (k, v) => setM((x) => ({ ...x, [k]: v }))
  const setTipo = (t) => {
    vibrar()
    setM((x) => ({ ...x, tipo: t, categoria: t === 'meta' ? '' : t === 'ingreso' ? (cfg.categorias.find((c) => c.tipo === 'ingreso')?.id || '') : x.tipo === 'gasto' ? x.categoria : '', bote: t === 'ingreso' ? '' : t === 'gasto' && !conBote ? '' : x.bote, quien: t === 'ingreso' && x.quien === 'c' ? yo : x.quien }))
  }
  const final = { ...m, importe: parseNum(txt), bote: m.tipo === 'gasto' && !conBote ? '' : m.bote }
  const err = validar(final, cfg)
  const aviso = avisoTitular(final, cfg)
  const cats = cfg.categorias.filter((c) => (m.tipo === 'ingreso' ? c.tipo === 'ingreso' : c.tipo !== 'ingreso'))
  const botes = cfg.botes.filter((b) => (m.tipo === 'gasto' ? b.tipo === 'bote' : true))
  const quienes = [{ k: 'c', l: cfg.personas.c, d: cfg.cuentaComun || 'Cuenta común' }, { k: 'a', l: cfg.personas.a }, { k: 'v', l: cfg.personas.v }]

  const guardar = () => {
    setIntento(true)
    if (Object.keys(err).length) { vibrar([20, 40, 20]); return }
    const row = { ...final, id: final.id || uid(), concepto: (final.concepto || '').trim() }
    onClose()
    accion(() => store.saveMovimiento(row), m.id ? 'Movimiento actualizado' : <><Check size={18} /> Apuntado</>)
  }
  const eliminar = () => { onClose(); accion(() => store.deleteMovimiento(m.id), 'Movimiento eliminado') }

  return (
    <Hoja abierta onClose={onClose} titulo={m.id ? 'Editar movimiento' : 'Nuevo movimiento'}>
      <div className="tipos">
        {TIPOS.map(({ v, l, I, d }) => (
          <button key={v} className={`tipo ${v} ${m.tipo === v ? 'on' : ''}`} onClick={() => setTipo(v)}><I size={20} />{l}<span className="mini" style={{ fontWeight: 600, opacity: 0.75 }}>{d}</span></button>
        ))}
      </div>

      <div className="importe-gr">
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center' }}><input inputMode="decimal" placeholder="0,00" value={txt} onChange={(e) => setTxt(e.target.value.replace(/[^\d,.]/g, ''))} data-autofocus={!m.id ? '' : undefined} style={{ color: m.tipo === 'gasto' ? 'var(--gasto)' : m.tipo === 'ingreso' ? 'var(--ingreso)' : 'var(--meta)', width: txt ? `${Math.max(2, txt.length) * 0.62}em` : '3.4em', maxWidth: '80%' }} /><span className="tenue" style={{ fontSize: 34, fontWeight: 800, marginLeft: 6 }}>€</span></div>
        {intento && err.importe && <div className="error">{err.importe}</div>}
      </div>

      <label className="campo"><span>Concepto</span><input className="inp" placeholder={m.tipo === 'gasto' ? 'Mercadona, gasolina…' : m.tipo === 'ingreso' ? 'Nómina…' : 'Apartar para…'} value={m.concepto} onChange={(e) => set('concepto', e.target.value)} enterKeyHint="done" /></label>

      <div className="campo"><span>{m.tipo === 'ingreso' ? '¿Quién cobra?' : m.tipo === 'gasto' ? '¿Quién paga?' : '¿De quién es la meta?'}</span>
        <div className="chips">
          {quienes.map((q) => <button key={q.k} className={`chipsel ${m.quien === q.k ? 'on' : ''}`} onClick={() => { vibrar(); set('quien', q.k) }}>{q.l}{q.d ? <span className="tenue" style={{ fontWeight: 600 }}> · {q.d}</span> : null}</button>)}
        </div>
      </div>

      {m.tipo !== 'meta' && (
        <div className="campo"><span>Categoría</span>
          <div className="catgrid">
            {cats.map((c) => <button key={c.id} className={`catbtn ${m.categoria === c.id ? 'on' : ''}`} onClick={() => { vibrar(); set('categoria', c.id) }}><span className="e">{c.emoji || '•'}</span>{c.nombre}</button>)}
          </div>
          {intento && err.categoria && <div className="error">{err.categoria}</div>}
        </div>
      )}

      {m.tipo === 'gasto' && (
        <div className="entre campo" style={{ padding: '4px 4px 6px' }}>
          <div><div className="b">¿Pagado con dinero de un bote?</div><div className="mini tenue">No cuenta contra el presupuesto del mes</div></div>
          <Toggle on={conBote} onChange={(v) => { setConBote(v); if (!v) set('bote', '') }} />
        </div>
      )}

      {(m.tipo === 'meta' || (m.tipo === 'gasto' && conBote)) && (
        <div className="campo"><span>{m.tipo === 'meta' ? 'Bote o cartera' : 'Bote'}</span>
          <div className="catgrid">
            {botes.map((b) => <button key={b.id} className={`catbtn ${m.bote === b.id ? 'on' : ''}`} onClick={() => { vibrar(); set('bote', b.id) }}><span className="e">{b.emoji || '🫙'}</span>{b.nombre}</button>)}
          </div>
          {intento && err.bote && <div className="error">{err.bote}</div>}
        </div>
      )}
      {aviso && <div className="aviso"><AlertTriangle size={16} />{aviso}</div>}

      <div className="grid2">
        <label className="campo"><span>Fecha</span><input type="date" className="inp" value={m.fecha} onChange={(e) => set('fecha', e.target.value)} /></label>
        <label className="campo"><span>Nota (opcional)</span><input className="inp" value={m.nota || ''} onChange={(e) => set('nota', e.target.value)} /></label>
      </div>

      <button className="btn pri" onClick={guardar}>{m.id ? 'Guardar cambios' : 'Apuntar'}</button>
      {m.id && (borrar
        ? <div className="grid2" style={{ marginTop: 10 }}><button className="btn sec2" onClick={() => setBorrar(false)}>Cancelar</button><button className="btn peligro" onClick={eliminar}>Sí, eliminar</button></div>
        : <button className="btn peligro" style={{ marginTop: 10 }} onClick={() => setBorrar(true)}><Trash2 size={18} /> Eliminar</button>)}
    </Hoja>
  )
}
