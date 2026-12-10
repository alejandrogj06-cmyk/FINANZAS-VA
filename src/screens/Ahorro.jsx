import { useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { useApp } from '../App'
import { Glass, Seg, Anillo, Barra, Hoja, Area } from '../components/ui'
import { euro, porc, parseNum, mesNombre, mesKey } from '../lib/format'
import { botesEstado, carterasEstado, fotoSaldos, filaSaldos, hipotecaTabla, nombre, mesSaldosIniciales } from '../lib/calc'

export default function Ahorro() {
  const [sub, setSub] = useState('botes')
  return (
    <div className="stack">
      <Seg opciones={[{ v: 'botes', l: 'Botes' }, { v: 'inv', l: 'Inversión' }, { v: 'saldos', l: 'Saldos' }, { v: 'hipo', l: 'Hipoteca' }]} valor={sub} onChange={setSub} />
      <div key={sub} className="anim-in stack">
        {sub === 'botes' && <Botes />}
        {sub === 'inv' && <Inversion />}
        {sub === 'saldos' && <Saldos />}
        {sub === 'hipo' && <Hipoteca />}
      </div>
    </div>
  )
}

function useEditorNumeros() {
  const [ed, setEd] = useState(null)
  const [vals, setVals] = useState({})
  const abrir = (titulo, campos, onSave) => { setEd({ titulo, campos, onSave }); setVals(Object.fromEntries(campos.map((c) => [c.k, c.v == null || c.v === '' ? '' : String(c.v).replace('.', ',')]))) }
  const hoja = (
    <Hoja abierta={!!ed} onClose={() => setEd(null)} titulo={ed?.titulo}>
      {ed?.campos.map((c, i) => (
        <label key={c.k} className="campo"><span>{c.l}</span><input className="inp" inputMode="decimal" data-autofocus={i === 0 ? '' : undefined} placeholder={c.ph || '—'} value={vals[c.k] ?? ''} onChange={(e) => setVals({ ...vals, [c.k]: e.target.value.replace(/[^\d,.\-]/g, '') })} /></label>
      ))}
      <button className="btn pri" onClick={() => { const out = Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, v === '' ? null : parseNum(v)])); ed.onSave(out); setEd(null) }}>Guardar</button>
    </Hoja>
  )
  return { abrir, hoja }
}

function Botes() {
  const { movs, cfg, mes, vista, store, accion, abrirMov } = useApp()
  const botes = useMemo(() => botesEstado(movs, cfg, mes, 'conj'), [movs, cfg, mes])
  const { abrir, hoja } = useEditorNumeros()
  const tot = botes.reduce((a, b) => ({ saldo: a.saldo + b.saldo, obj: a.obj + b.objetivo, prev: a.prev + (Number(b.bote.aportacionPrevista) || 0) }), { saldo: 0, obj: 0, prev: 0 })
  const editar = (b) => abrir(`${b.bote.emoji} ${b.bote.nombre}`, [
    { k: 'objetivo', l: 'Objetivo', v: b.bote.objetivo },
    { k: 'aportacionPrevista', l: 'Aportación mensual prevista', v: b.bote.aportacionPrevista },
    { k: 'saldoInicial', l: 'Saldo inicial', v: b.bote.saldoInicial },
  ], (o) => accion(() => store.saveConfig({ ...cfg, botes: cfg.botes.map((x) => (x.id === b.bote.id ? { ...x, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v])) } : x)) }), 'Bote actualizado'))

  return (
    <>
      <Glass className="heroe" fuerte>
        <div className="entre">
          <div><div className="etq">Total en botes · fin de {mesNombre(mes)}</div><div className="cifra num">{euro(tot.saldo)}</div><div className="peq muted">de {euro(tot.obj)} · aportas {euro(tot.prev)}/mes</div></div>
          <Anillo valor={tot.obj ? tot.saldo / tot.obj : 0} tam={96} grosor={10}><span className="b num">{porc(tot.obj ? tot.saldo / tot.obj : 0)}</span></Anillo>
        </div>
      </Glass>
      {botes.map((b) => (
        <Glass key={b.bote.id} pad press onClick={() => editar(b)}>
          <div className="fila">
            <Anillo valor={b.pct ?? 0} tam={74} grosor={8} colores={['#a98bff', '#4cc9ff']}><span style={{ fontSize: 24 }}>{b.bote.emoji}</span></Anillo>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="entre"><span className="b" style={{ fontSize: 16 }}>{b.bote.nombre}</span><span className="chip mini" style={{ padding: '3px 9px' }}>{b.bote.titular === 'c' || !b.bote.titular ? 'Común' : nombre(cfg, b.bote.titular)}</span></div>
              <div className="num b" style={{ fontSize: 22, marginTop: 4 }}>{euro(b.saldo)} <span className="tenue peq" style={{ fontWeight: 600 }}>/ {b.objetivo ? euro(b.objetivo) : '—'}</span></div>
              <div className="mini tenue" style={{ marginTop: 2 }}>{b.falta != null ? (b.falta > 0 ? `Faltan ${euro(b.falta)}` : '¡Objetivo conseguido! 🎉') : 'Sin objetivo'}{b.bote.aportacionPrevista ? ` · ${euro(b.bote.aportacionPrevista)}/mes` : ''}{b.falta > 0 && b.bote.aportacionPrevista > 0 ? ` · ~${Math.ceil(b.falta / b.bote.aportacionPrevista)} meses` : ''}</div>
              {(b.aportadoMes > 0 || b.gastadoMes > 0) && <div className="mini" style={{ marginTop: 4 }}><span className="c-meta">+{euro(b.aportadoMes)}</span> <span className="tenue">este mes</span>{b.gastadoMes > 0 && <> · <span className="c-gasto">−{euro(b.gastadoMes)}</span> <span className="tenue">gastado</span></>}</div>}
            </div>
          </div>
        </Glass>
      ))}
      <button className="btn sec2" onClick={() => abrirMov({})}>✨ Apartar dinero en un bote</button>
      <div className="mini tenue" style={{ padding: '0 6px' }}>Los botes son reservas virtuales: el dinero no se mueve de su cuenta. Para crear uno nuevo, ve a Ajustes → Botes y carteras.{vista !== 'conj' ? '' : ''}</div>
      {hoja}
    </>
  )
}

function Inversion() {
  const { movs, saldos, cfg, store, accion } = useApp()
  const cs = useMemo(() => carterasEstado(movs, saldos, cfg), [movs, saldos, cfg])
  const { abrir, hoja } = useEditorNumeros()
  const tot = cs.reduce((a, c) => ({ apor: a.apor + c.aportado, val: a.val + (c.valorActual ?? 0), ini: a.ini + c.valorInicial }), { apor: 0, val: 0, ini: 0 })
  const res = tot.val - tot.ini - tot.apor
  return (
    <>
      <Glass className="heroe" fuerte>
        <div className="etq">Valor de las carteras</div>
        <div className="cifra num">{cs.some((c) => c.valorActual != null) ? euro(tot.val) : '—'}</div>
        <div className="fila" style={{ gap: 6, flexWrap: 'wrap' }}><span className="chip">Aportado {euro(tot.apor)}</span>{cs.some((c) => c.valorActual != null) && <span className={`chip ${res >= 0 ? 'c-ingreso' : 'c-gasto'}`}>{res >= 0 ? '▲' : '▼'} {euro(res)}</span>}</div>
      </Glass>
      {cs.map((c) => (
        <Glass key={c.cartera.id} pad press onClick={() => abrir(`${c.cartera.emoji} ${c.cartera.nombre}`, [{ k: 'aportacionPrevista', l: 'Aportación mensual prevista', v: c.cartera.aportacionPrevista }], (o) => accion(() => store.saveConfig({ ...cfg, botes: cfg.botes.map((x) => (x.id === c.cartera.id ? { ...x, aportacionPrevista: o.aportacionPrevista } : x)) }), 'Guardado'))}>
          <div className="entre"><div className="fila"><div className="emo">{c.cartera.emoji}</div><div><div className="b">{c.cartera.nombre}</div><div className="mini tenue">{c.cartera.aportacionPrevista != null ? `Aporta ${euro(c.cartera.aportacionPrevista)}/mes` : 'Aportación prevista sin rellenar'}</div></div></div>
            <div style={{ textAlign: 'right' }}><div className="b num" style={{ fontSize: 20 }}>{c.valorActual != null ? euro(c.valorActual) : '—'}</div>{c.rentabilidad != null && <div className={`mini b ${c.resultado >= 0 ? 'c-ingreso' : 'c-gasto'}`}>{c.resultado >= 0 ? '+' : ''}{euro(c.resultado)} · {porc(c.rentabilidad, true)}</div>}</div></div>
          {c.serie.length > 1 && <div style={{ marginTop: 12 }}><Area puntos={c.serie.map((s) => Number(s.valor))} color={c.resultado >= 0 ? '#34e0a1' : '#ff6b8b'} alto={90} /></div>}
          <table className="tabla" style={{ marginTop: 8 }}><tbody>
            <tr><td className="muted">Valor inicial</td><td className="num">{c.tieneInicial ? euro(c.valorInicial) : '—'}</td></tr>
            <tr><td className="muted">Aportado desde el inicio</td><td className="num">{euro(c.aportado)}</td></tr>
          </tbody></table>
        </Glass>
      ))}
      <div className="mini tenue" style={{ padding: '0 6px' }}>Para aportar: Meta → la cartera. El valor actual sale de la foto mensual de saldos (pestaña Saldos).</div>
      {hoja}
    </>
  )
}

function Saldos() {
  const { saldos, cfg, store, accion } = useApp()
  const hasta = mesKey(new Date()) < cfg.inicio ? cfg.inicio : mesKey(new Date())
  const filas = useMemo(() => fotoSaldos(saldos, cfg, hasta), [saldos, cfg, hasta])
  const [ed, setEd] = useState(null)
  const [vals, setVals] = useState({})
  const abrir = (mes) => {
    const f = filaSaldos(saldos, cfg, mes)
    setVals(Object.fromEntries([...f.cuentas, ...f.carteras].map((x) => [x.c.id, x.valor == null ? '' : String(x.valor).replace('.', ',')])))
    setEd(mes)
  }
  const guardar = () => {
    const rows = Object.entries(vals).map(([clave, v]) => ({ mes: ed, clave, valor: v === '' ? null : parseNum(v) }))
    setEd(null)
    accion(() => store.saveSaldos(rows), 'Saldos guardados')
  }
  const conDatos = filas.filter((f) => f.patrimonio != null)
  return (
    <>
      <Glass className="heroe" fuerte>
        <div className="etq">Patrimonio financiero</div>
        <div className="cifra num">{conDatos.length ? euro(conDatos[conDatos.length - 1].patrimonio) : '—'}</div>
        {conDatos.length > 1 && <Area puntos={conDatos.map((f) => f.patrimonio)} color="#4cc9ff" alto={100} etiquetas={[mesNombre(conDatos[0].mes, true), mesNombre(conDatos[conDatos.length - 1].mes, true)]} />}
        <div className="peq muted">A fin de mes, apunta lo que ves en las apps del banco.</div>
      </Glass>
      <Glass className="lista">
        {[...filas].reverse().map((f) => (
          <button key={f.mes} className="mov" style={{ width: '100%', textAlign: 'left', gridTemplateColumns: '44px 1fr auto 18px' }} onClick={() => abrir(f.mes)}>
            <div className="emo">{f.mes === mesSaldosIniciales(cfg) ? '🏁' : '📸'}</div>
            <div><div className="t">{mesNombre(f.mes)}</div><div className="s">{f.mes === mesSaldosIniciales(cfg) ? 'Saldos iniciales' : f.patrimonio == null ? 'Sin apuntar · toca para rellenar' : `Cuentas ${euro(f.totalCuentas || 0)} · inversión ${euro(f.totalInv || 0)}`}</div></div>
            <div style={{ textAlign: 'right' }}><div className="imp num">{f.patrimonio != null ? euro(f.patrimonio) : '—'}</div>{f.variacion != null && <div className={`mini b ${f.variacion >= 0 ? 'c-ingreso' : 'c-gasto'}`}>{f.variacion >= 0 ? '+' : ''}{euro(f.variacion)}</div>}</div>
            <ChevronRight size={16} className="tenue" />
          </button>
        ))}
      </Glass>
      <div className="mini tenue" style={{ padding: '0 6px' }}>Comprobación: la variación del mes debería parecerse al ahorro total menos lo pagado con botes.</div>
      <Hoja abierta={!!ed} onClose={() => setEd(null)} titulo={ed ? `Saldos · ${mesNombre(ed)}` : ''}>
        <div className="sec" style={{ marginTop: 0 }}>Cuentas</div>
        <div className="campos2">
          {cfg.cuentas.map((c) => <label key={c.id} className="campo"><span>{c.nombre}</span><input className="inp" inputMode="decimal" enterKeyHint="next" placeholder="—" value={vals[c.id] ?? ''} onChange={(e) => setVals({ ...vals, [c.id]: e.target.value.replace(/[^\d,.\-]/g, '') })} /></label>)}
        </div>
        <div className="sec" style={{ marginTop: 6 }}>Carteras (valor)</div>
        <div className="campos2">
          {cfg.botes.filter((b) => b.tipo === 'cartera').map((c) => <label key={c.id} className="campo"><span>{c.nombre}</span><input className="inp" inputMode="decimal" enterKeyHint="next" placeholder="—" value={vals[c.id] ?? ''} onChange={(e) => setVals({ ...vals, [c.id]: e.target.value.replace(/[^\d,.\-]/g, '') })} /></label>)}
        </div>
        <div className="entre peq" style={{ margin: '4px 4px 12px' }}><span className="muted">Patrimonio de este mes</span><span className="b num">{Object.values(vals).some((x) => x !== '') ? euro(Object.values(vals).reduce((t, x) => t + (x === '' ? 0 : parseNum(x)), 0)) : '—'}</span></div>
        <button className="btn pri" onClick={guardar}>Guardar saldos</button>
      </Hoja>
    </>
  )
}

function Hipoteca() {
  const { cfg, mes, store, accion } = useApp()
  const tabla = useMemo(() => hipotecaTabla(cfg), [cfg])
  const { abrir, hoja } = useEditorNumeros()
  const h = cfg.hipoteca
  const idx = Math.max(0, tabla.findIndex((f) => f.mes === mes))
  const fila = tabla.find((f) => f.mes === mes) || (mes < cfg.inicio ? null : tabla[tabla.length - 1])
  const pendiente = fila ? fila.capital : Number(h.capital) || 0
  const pagado = (Number(h.capital) || 0) - pendiente
  const fin = tabla.length ? tabla[tabla.length - 1].mes : null
  const intAnio = tabla.filter((f) => f.mes.slice(0, 4) === mes.slice(0, 4)).reduce((s, f) => s + f.intereses, 0)
  const proximas = tabla.slice(idx, idx + 12)
  const editar = () => abrir('Datos de la hipoteca', [
    { k: 'capital', l: 'Capital pendiente al inicio', v: h.capital },
    { k: 'tipo', l: 'Tipo de interés anual (%)', v: h.tipo ? +(h.tipo * 100).toFixed(4) : '' },
    { k: 'cuota', l: 'Cuota mensual', v: h.cuota },
  ], (o) => accion(() => store.saveConfig({ ...cfg, hipoteca: { ...h, capital: o.capital, tipo: o.tipo == null ? null : o.tipo / 100, cuota: o.cuota } }), 'Hipoteca actualizada'))
  const cambiarTipo = () => abrir(`Nuevo tipo desde ${mesNombre(mes)}`, [{ k: 't', l: 'Tipo de interés anual (%)', v: h.cambios?.[mes] != null ? +(h.cambios[mes] * 100).toFixed(4) : '' }], (o) => {
    const cambios = { ...(h.cambios || {}) }
    if (o.t == null) delete cambios[mes]; else cambios[mes] = o.t / 100
    accion(() => store.saveConfig({ ...cfg, hipoteca: { ...h, cambios } }), 'Tipo actualizado')
  })
  if (!h.capital) return <Glass pad className="vacio"><div className="gran">🏠</div><div className="b">Sin datos de hipoteca</div><button className="btn pri" style={{ marginTop: 14 }} onClick={editar}>Rellenar datos</button>{hoja}</Glass>
  return (
    <>
      <Glass className="heroe" fuerte>
        <div className="entre">
          <div><div className="etq">Capital pendiente · fin de {mesNombre(mes)}</div><div className="cifra num" style={{ fontSize: 38 }}>{euro(pendiente)}</div><div className="peq muted">Amortizado {euro(pagado)} · fin {fin ? mesNombre(fin) : '—'}</div></div>
        </div>
        <div style={{ marginTop: 12 }}><Barra valor={pagado / h.capital} color="linear-gradient(90deg,#a98bff,#4cc9ff)" alto={12} /></div>
        <div style={{ marginTop: 12 }}><Area puntos={tabla.filter((_, i) => i % 6 === 0).map((f) => f.capital)} color="#a98bff" alto={100} etiquetas={[mesNombre(cfg.inicio, true), fin ? mesNombre(fin, true) : '']} /></div>
      </Glass>
      {fila && (
        <div className="grid2">
          <Glass className="kpi"><div className="l">Cuota de {mesNombre(mes).split(' ')[0].toLowerCase()}</div><div className="v num">{euro(fila.cuota, true)}</div><div className="s">Tipo {porc(fila.tipo, true)}</div></Glass>
          <Glass className="kpi"><div className="l">Intereses / amortización</div><div className="v num" style={{ fontSize: 18 }}><span className="c-gasto">{euro(fila.intereses, true)}</span></div><div className="s"><span className="c-ingreso b">{euro(fila.amortizacion, true)}</span> a capital</div></Glass>
        </div>
      )}
      <Glass pad>
        <div className="entre"><span className="muted peq">Intereses en {mes.slice(0, 4)}</span><span className="b num">{euro(intAnio, true)}</span></div>
      </Glass>
      <div className="sec">Próximos 12 meses</div>
      <Glass pad>
        <table className="tabla"><thead><tr><th>Mes</th><th>Intereses</th><th>Amortiz.</th><th>Pendiente</th></tr></thead>
          <tbody>{proximas.map((f) => <tr key={f.mes}><td>{mesNombre(f.mes, true)}{h.cambios?.[f.mes] != null ? ' •' : ''}</td><td className="num">{euro(f.intereses, true)}</td><td className="num">{euro(f.amortizacion, true)}</td><td className="num b">{euro(f.capital)}</td></tr>)}</tbody></table>
      </Glass>
      <div className="grid2"><button className="btn sec2" onClick={editar}>Editar datos</button><button className="btn sec2" onClick={cambiarTipo}>Cambio de tipo</button></div>
      <div className="mini tenue" style={{ padding: '0 6px' }}>Hipoteca variable: elige el mes arriba y pulsa «Cambio de tipo»; se aplica desde ese mes en adelante. La cuota alimenta el presupuesto de la categoría Hipoteca.</div>
      {hoja}
    </>
  )
}
