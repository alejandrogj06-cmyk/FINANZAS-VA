import { useMemo, useState } from 'react'
import { Pencil } from 'lucide-react'
import { useApp } from '../App'
import { Glass, Barra, Hoja, colorUso } from '../components/ui'
import { euro, porc, parseNum } from '../lib/format'
import { presupuestoMes, nombre } from '../lib/calc'

export default function Presupuesto() {
  const { movs, cfg, mes, store, accion } = useApp()
  const p = useMemo(() => presupuestoMes(movs, cfg, mes), [movs, cfg, mes])
  const [edit, setEdit] = useState(null) // {tipo:'cat'|'ing', id, nombre, valor}
  const [val, setVal] = useState('')

  const abrir = (e) => { setEdit(e); setVal(e.valor ? String(e.valor).replace('.', ',') : '') }
  const guardar = () => {
    const n = val.trim() === '' ? null : parseNum(val)
    let cfg2
    if (edit.tipo === 'ing') cfg2 = { ...cfg, ingresosPrevistos: { ...cfg.ingresosPrevistos, [edit.id]: n } }
    else if (edit.hipoteca) cfg2 = { ...cfg, hipoteca: { ...cfg.hipoteca, cuota: n } }
    else cfg2 = { ...cfg, categorias: cfg.categorias.map((c) => (c.id === edit.id ? { ...c, presupuesto: n } : c)) }
    setEdit(null)
    accion(() => store.saveConfig(cfg2), 'Presupuesto actualizado')
  }

  const usoTotal = p.totalMensual ? p.totalGastado / p.totalMensual : 0
  const pl = p.plan
  const tramos = [
    { l: 'Gastos mensuales', v: pl.gastos, c: '#ff6b8b' },
    { l: 'Reserva anuales', v: pl.reserva, c: '#ffc15e' },
    { l: 'Botes', v: pl.botes, c: '#a98bff' },
    { l: 'Inversión', v: pl.inversion, c: '#7aa2ff' },
    { l: 'Ahorro libre', v: Math.max(0, pl.libre), c: '#4cc9ff' },
  ]
  const totTramos = tramos.reduce((s, t) => s + t.v, 0) || 1

  return (
    <div className="stack">
      <Glass className="heroe" fuerte>
        <div className="etq">Gastado del presupuesto mensual</div>
        <div className="cifra num">{euro(p.totalGastado)} <span className="tenue" style={{ fontSize: 20, fontWeight: 700 }}>/ {euro(p.totalMensual)}</span></div>
        <Barra valor={usoTotal} color={colorUso(usoTotal)} alto={14} />
        <div className="entre peq" style={{ marginTop: 8 }}><span className="muted">{porc(usoTotal)} usado</span><span className={p.totalMensual - p.totalGastado < 0 ? 'c-gasto b' : 'c-ingreso b'}>{p.totalMensual - p.totalGastado >= 0 ? `Quedan ${euro(p.totalMensual - p.totalGastado)}` : `Pasado ${euro(p.totalGastado - p.totalMensual)}`}</span></div>
      </Glass>

      <div className="sec">Ingresos previstos</div>
      <Glass pad className="lista">
        {p.ingresos.map((i) => (
          <button key={i.k} className="catrow" style={{ width: '100%', textAlign: 'left' }} onClick={() => abrir({ tipo: 'ing', id: i.k, nombre: `Ingreso previsto · ${i.k === 'c' ? 'Común (otros)' : nombre(cfg, i.k)}`, valor: i.previsto })}>
            <div className="emo">{i.k === 'a' ? '🧑' : i.k === 'v' ? '👩' : '🤝'}</div>
            <div>
              <div className="entre"><span className="b">{i.k === 'c' ? 'Común (otros)' : nombre(cfg, i.k)}</span><span className="mini tenue">{euro(i.real)} de {euro(i.previsto)}</span></div>
              <div style={{ marginTop: 7 }}><Barra valor={i.previsto ? i.real / i.previsto : 0} color="linear-gradient(90deg,#3df5c2,#34e0a1)" /></div>
              {i.real > 0 && <div className="mini tenue" style={{ marginTop: 4 }}>Diferencia {i.real - i.previsto >= 0 ? '+' : ''}{euro(i.real - i.previsto, true)}</div>}
            </div>
            <Pencil size={15} className="tenue" />
          </button>
        ))}
      </Glass>

      <div className="sec">Gastos mensuales</div>
      <Glass pad className="lista">
        {p.mensuales.map((c) => (
          <button key={c.cat.id} className="catrow" style={{ width: '100%', textAlign: 'left' }} onClick={() => abrir({ tipo: 'cat', id: c.cat.id, hipoteca: c.cat.hipoteca, nombre: c.cat.hipoteca ? 'Cuota de la hipoteca' : `Presupuesto · ${c.cat.nombre}`, valor: c.presupuesto })}>
            <div className="emo">{c.cat.emoji}</div>
            <div style={{ minWidth: 0 }}>
              <div className="entre"><span className="b" style={{ fontSize: 14.5 }}>{c.cat.nombre}</span><span className="mini tenue num">{euro(c.gastado)} / {c.presupuesto ? euro(c.presupuesto) : '—'}</span></div>
              <div style={{ marginTop: 7 }}><Barra valor={c.presupuesto ? c.uso : c.gastado ? 1 : 0} color={colorUso(c.presupuesto ? c.uso : c.gastado ? 1 : 0)} /></div>
              <div className="mini tenue" style={{ marginTop: 4 }}>{c.cat.grupo || 'Sin grupo'}{c.cat.hipoteca ? ' · cuota de la hipoteca' : ''}{c.presupuesto ? ` · ${c.disponible >= 0 ? `quedan ${euro(c.disponible)}` : `pasado ${euro(-c.disponible)}`}` : ''}</div>
            </div>
            <span className="b num peq" style={{ color: c.presupuesto ? (c.uso >= 1 ? 'var(--gasto)' : c.uso >= 0.8 ? 'var(--ambar)' : 'var(--ingreso)') : 'var(--txt3)' }}>{c.presupuesto ? porc(c.uso) : '—'}</span>
          </button>
        ))}
      </Glass>

      <div className="sec">Gastos anuales · se aparta cada mes</div>
      <Glass pad className="lista">
        {p.anuales.map((a) => (
          <button key={a.cat.id} className="catrow" style={{ width: '100%', textAlign: 'left' }} onClick={() => abrir({ tipo: 'cat', id: a.cat.id, nombre: `Importe anual · ${a.cat.nombre}`, valor: a.importe })}>
            <div className="emo">{a.cat.emoji}</div>
            <div>
              <div className="entre"><span className="b">{a.cat.nombre}</span>{a.estado && <span className={`chip mini ${a.estado === 'Pagado' ? 'c-ingreso' : 'c-ambar'}`} style={{ padding: '3px 8px' }}>{a.estado}</span>}</div>
              {a.importe ? <>
                <div style={{ marginTop: 7 }}><Barra valor={a.pagado / a.importe} color="linear-gradient(90deg,#ffd76b,#ff9a4d)" /></div>
                <div className="mini tenue" style={{ marginTop: 4 }}>{euro(a.importe)}/año · aparta {euro(a.alMes)}/mes · apartado {euro(a.apartado)} · pagado {euro(a.pagado)}</div>
              </> : <div className="mini tenue" style={{ marginTop: 4 }}>Toca para poner el importe anual</div>}
            </div>
            <Pencil size={15} className="tenue" />
          </button>
        ))}
      </Glass>

      <div className="sec">Plan mensual · si todo va según lo previsto</div>
      <Glass pad>
        <div className="entre"><span className="muted peq">Ingresos previstos</span><span className="b num" style={{ fontSize: 22 }}>{euro(pl.ingresos)}</span></div>
        <div style={{ display: 'flex', height: 18, borderRadius: 99, overflow: 'hidden', margin: '14px 0', boxShadow: 'inset 0 1px 2px rgba(0,0,0,.3)' }}>
          {tramos.map((t) => <i key={t.l} style={{ width: `${(t.v / totTramos) * 100}%`, background: t.c, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.45)' }} />)}
        </div>
        <table className="tabla">
          <tbody>
            {tramos.map((t) => <tr key={t.l}><td><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 3, background: t.c, marginRight: 8 }} />{t.l}</td><td className="num b">{euro(t.l === 'Ahorro libre' ? pl.libre : t.v)}</td><td className="num tenue" style={{ width: 52 }}>{porc(pl.ingresos ? (t.l === 'Ahorro libre' ? pl.libre : t.v) / pl.ingresos : 0)}</td></tr>)}
            <tr><td className="b">Ahorro total previsto</td><td className="num b c-libre">{euro(pl.ahorro)}</td><td className="num tenue">{porc(pl.ingresos ? pl.ahorro / pl.ingresos : 0)}</td></tr>
          </tbody>
        </table>
        <div className="mini tenue" style={{ marginTop: 10 }}>Los gastos pagados con un bote no cuentan contra el presupuesto: ya los reservaste antes con una meta.</div>
      </Glass>

      <Hoja abierta={!!edit} onClose={() => setEdit(null)} titulo={edit?.nombre}>
        <div className="importe-gr"><input inputMode="decimal" data-autofocus="" placeholder="0 €" value={val} onChange={(e) => setVal(e.target.value.replace(/[^\d,.]/g, ''))} /></div>
        <button className="btn pri" onClick={guardar}>Guardar</button>
      </Hoja>
    </div>
  )
}
