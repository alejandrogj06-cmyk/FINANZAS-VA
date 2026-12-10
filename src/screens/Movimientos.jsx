import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useApp } from '../App'
import { Glass } from '../components/ui'
import { euro, fechaLarga, mesNombre } from '../lib/format'
import { catById, boteById, nombre, validar, avisoTitular } from '../lib/calc'

export default function Movimientos() {
  const { movs, cfg, abrirMov } = useApp()
  const [q, setQ] = useState('')
  const [tipo, setTipo] = useState('todos')
  const [quien, setQuien] = useState('todos')
  const [limite, setLimite] = useState(80)

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase()
    return [...movs]
      .filter((m) => (tipo === 'todos' || m.tipo === tipo) && (quien === 'todos' || m.quien === quien))
      .filter((m) => !t || [m.concepto, m.nota, catById(cfg, m.categoria)?.nombre, boteById(cfg, m.bote)?.nombre, String(m.importe).replace('.', ',')].some((x) => x && String(x).toLowerCase().includes(t)))
      .sort((a, b) => (a.fecha === b.fecha ? (b.created_at || '').localeCompare(a.created_at || '') : a.fecha < b.fecha ? 1 : -1))
  }, [movs, cfg, q, tipo, quien])

  const grupos = useMemo(() => {
    const g = []
    let mesAct = null
    for (const m of filtrados.slice(0, limite)) {
      const mk = m.fecha.slice(0, 7)
      if (mk !== mesAct) { g.push({ mes: mk, dias: [] }); mesAct = mk }
      const G = g[g.length - 1]
      let d = G.dias[G.dias.length - 1]
      if (!d || d.fecha !== m.fecha) { d = { fecha: m.fecha, movs: [], neto: 0 }; G.dias.push(d) }
      d.movs.push(m)
      d.neto += m.tipo === 'ingreso' ? m.importe : m.tipo === 'gasto' ? -m.importe : 0
    }
    return g
  }, [filtrados, limite])

  return (
    <div>
      <div className="titulo">Movimientos</div>
      <div className="stack">
        <Glass className="buscador"><Search size={18} className="tenue" /><input placeholder="Buscar concepto, categoría, importe…" value={q} onChange={(e) => setQ(e.target.value)} />{q && <button onClick={() => setQ('')}><X size={18} /></button>}</Glass>
        <div className="chips">
          {[['todos', 'Todos'], ['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['meta', 'Metas']].map(([v, l]) => <button key={v} className={`chipsel ${tipo === v ? 'on' : ''}`} onClick={() => setTipo(v)}>{l}</button>)}
          <span style={{ width: 1, background: 'rgb(var(--tinta) / .15)', margin: '4px 2px' }} />
          {[['todos', 'Todos'], ['c', cfg.personas.c], ['a', cfg.personas.a], ['v', cfg.personas.v]].map(([v, l]) => <button key={'q' + v} className={`chipsel ${quien === v ? 'on' : ''}`} onClick={() => setQuien(v)}>{v === 'todos' ? '👥' : l}</button>)}
        </div>
      </div>

      {filtrados.length === 0 && <Glass pad className="vacio" style={{ marginTop: 16 }}><div className="gran">🧾</div><div className="b">{movs.length ? 'Nada coincide con la búsqueda' : 'Todavía no hay movimientos'}</div><div className="peq tenue" style={{ marginTop: 6 }}>Pulsa + para apuntar uno</div></Glass>}

      {grupos.map((g) => (
        <div key={g.mes}>
          <div className="sec" style={{ marginTop: 22 }}>{mesNombre(g.mes)}</div>
          {g.dias.map((d) => (
            <div key={d.fecha}>
              <div className="dia"><span>{fechaLarga(d.fecha)}</span><span className={`num ${d.neto >= 0 ? 'c-ingreso' : 'tenue'}`}>{d.neto ? (d.neto > 0 ? '+' : '−') + euro(Math.abs(d.neto), true) : ''}</span></div>
              <Glass className="lista">
                {d.movs.map((m) => <FilaMov key={m.id} m={m} cfg={cfg} onClick={() => abrirMov(m)} />)}
              </Glass>
            </div>
          ))}
        </div>
      ))}
      {filtrados.length > limite && <button className="btn sec2" style={{ marginTop: 16 }} onClick={() => setLimite(limite + 100)}>Ver más</button>}
    </div>
  )
}

export function FilaMov({ m, cfg, onClick }) {
  const c = catById(cfg, m.categoria)
  const b = boteById(cfg, m.bote)
  const emoji = m.tipo === 'meta' ? b?.emoji || '✨' : c?.emoji || '•'
  const sub = [m.tipo === 'meta' ? b?.nombre : c?.nombre, m.tipo === 'gasto' && b ? `con ${b.nombre}` : null, nombre(cfg, m.quien)].filter(Boolean).join(' · ')
  const mal = Object.keys(validar(m, cfg)).length > 0
  const aviso = avisoTitular(m, cfg)
  const color = m.tipo === 'gasto' ? 'var(--txt)' : m.tipo === 'ingreso' ? 'var(--ingreso)' : 'var(--meta)'
  const signo = m.tipo === 'gasto' ? '−' : m.tipo === 'ingreso' ? '+' : ''
  const bg = m.tipo === 'gasto' ? 'rgba(255,107,139,.14)' : m.tipo === 'ingreso' ? 'rgba(52,224,161,.16)' : 'rgba(169,139,255,.18)'
  return (
    <button className="mov" onClick={onClick} style={{ width: '100%', textAlign: 'left' }}>
      <div className="emo" style={{ background: bg, borderColor: mal ? 'var(--gasto)' : aviso ? 'var(--naranja)' : undefined }}>{emoji}</div>
      <div style={{ minWidth: 0 }}>
        <div className="t">{m.concepto || c?.nombre || b?.nombre || 'Sin concepto'}</div>
        <div className="s">{sub}{m.nota ? ` · ${m.nota}` : ''}</div>
      </div>
      <div className="imp num" style={{ color }}>{signo}{euro(m.importe, true)}</div>
    </button>
  )
}
