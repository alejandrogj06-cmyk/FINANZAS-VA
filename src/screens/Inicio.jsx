import { useMemo, useState } from 'react'
import { TrendingUp, TrendingDown, Sparkles, Wallet, Landmark } from 'lucide-react'
import { useApp } from '../App'
import { Glass, Anillo, Donut, Barra, Grafico12, colorDe, colorUso, Euro } from '../components/ui'
import { euro, porc, mesNombre } from '../lib/format'
import { resumenMes, categoriasMes, cuentaComun, botesEstado, serie12, patrimonioActual, nombre, mesActual } from '../lib/calc'

export default function Inicio() {
  const { movs, cfg, saldos, mes, setMes, vista, setTab, abrirMov } = useApp()
  const r = useMemo(() => resumenMes(movs, cfg, mes, vista), [movs, cfg, mes, vista])
  const cats = useMemo(() => categoriasMes(movs, cfg, mes, vista), [movs, cfg, mes, vista])
  const cc = useMemo(() => cuentaComun(movs, cfg, mes), [movs, cfg, mes])
  const botes = useMemo(() => botesEstado(movs, cfg, mes, vista), [movs, cfg, mes, vista])
  const serie = useMemo(() => serie12(movs, cfg, vista), [movs, cfg, vista])
  const pat = useMemo(() => patrimonioActual(saldos, cfg, mes), [saldos, cfg, mes])
  const [todas, setTodas] = useState(false)

  const conGasto = cats.lista.filter((c) => c.gastado > 0).sort((a, b) => b.gastado - a.gastado)
  const donut = conGasto.map((c) => ({ valor: c.gastado, color: colorDe(cfg, c.cat.id) }))
  const listaCats = (todas ? cats.lista.filter((c) => c.gastado > 0 || (c.presupuesto || 0) > 0) : conGasto.slice(0, 6))
  const vacio = r.ingresos === 0 && r.gastos === 0 && r.metas === 0
  const tasa = Number.isFinite(r.tasa) ? r.tasa : 0
  const quien = vista === 'conj' ? 'Conjunto' : nombre(cfg, vista)

  return (
    <div className="stack">
      {/* Héroe */}
      <Glass className="heroe" fuerte>
        <div className="entre" style={{ alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <div className="etq">Ahorro total · {quien}</div>
            <div className={`cifra num ${r.ahorro < 0 ? 'c-gasto' : ''}`}>{euro(r.ahorro)}</div>
            <div className="fila" style={{ gap: 6, flexWrap: 'wrap' }}>
              <span className="chip"><Sparkles size={13} color="#a98bff" /> Metas {euro(r.metas)}</span>
              <span className="chip"><Wallet size={13} color="#4cc9ff" /> Libre {euro(r.libre)}</span>
            </div>
          </div>
          <Anillo valor={tasa} tam={108} grosor={11} colores={tasa < 0 ? ['#ff6b8b', '#ff9a4d'] : ['#a98bff', '#3df5c2']}>
            <div><div className="b num" style={{ fontSize: 22 }}>{Number.isFinite(r.tasa) ? porc(r.tasa) : '–'}</div><div className="mini tenue">de ahorro</div></div>
          </Anillo>
        </div>
      </Glass>

      <div className="grid2">
        <Kpi icon={TrendingUp} color="var(--ingreso)" bg="rgba(52,224,161,.18)" l="Ingresos" v={r.ingresos} s={`Previsto ${euro(r.previsto)}`} prog={r.previsto ? r.ingresos / r.previsto : 0} progColor="linear-gradient(90deg,#3df5c2,#34e0a1)" />
        <Kpi icon={TrendingDown} color="var(--gasto)" bg="rgba(255,107,139,.18)" l="Gastos" v={r.gastos} s={r.presupuesto != null ? `Presupuesto ${euro(r.presupuesto)}` : 'Lo suyo + su parte de lo común'} prog={r.presupuesto ? r.gastos / r.presupuesto : null} progColor={colorUso(r.presupuesto ? r.gastos / r.presupuesto : null)} />
        <Kpi icon={Sparkles} color="var(--meta)" bg="rgba(169,139,255,.2)" l="En metas" v={r.metas} s={`Inversión ${euro(r.metasInv)} · botes ${euro(r.metasBotes)}`} />
        <Kpi icon={Wallet} color="var(--libre)" bg="rgba(76,201,255,.18)" l="Ahorro libre" v={r.libre} s="Lo que sobra tras gastos y metas" />
      </div>

      {vacio && (
        <Glass pad className="vacio">
          <div className="gran">✨</div>
          <div className="b">Aún no hay movimientos en {mesNombre(mes)}</div>
          <div className="peq tenue" style={{ margin: '6px 0 14px' }}>Apunta un gasto, un ingreso o una meta con el botón +</div>
          <button className="btn pri" onClick={() => abrirMov({})}>Apuntar el primero</button>
        </Glass>
      )}

      {/* Dónde se va el dinero */}
      <div className="sec">Dónde se va el dinero <button onClick={() => setTodas(!todas)}>{todas ? 'Ver menos' : 'Ver todas'}</button></div>
      <Glass pad>
        {conGasto.length > 0 && (
          <Donut datos={donut} tam={196} grosor={24} centro={<div><div className="mini tenue">Total gastos</div><div className="b num" style={{ fontSize: 26 }}>{euro(cats.total)}</div>{r.gastoBotes > 0 && <div className="mini tenue">+{euro(r.gastoBotes)} con botes</div>}</div>} />
        )}
        <div className="lista" style={{ marginTop: conGasto.length ? 14 : 0 }}>
          {listaCats.length === 0 && <div className="tenue peq" style={{ textAlign: 'center', padding: 10 }}>Sin gastos este mes</div>}
          {listaCats.map((c) => (
            <div key={c.cat.id} className="catrow">
              <div className="emo">{c.cat.emoji}</div>
              <div style={{ minWidth: 0 }}>
                <div className="entre"><span className="b" style={{ fontSize: 14.5 }}>{c.cat.nombre}</span><span className="mini tenue">{porc(c.pct)}</span></div>
                <div style={{ marginTop: 7 }}>
                  {vista === 'conj' && c.presupuesto
                    ? <Barra valor={c.uso} color={colorUso(c.uso)} />
                    : <Barra valor={cats.total ? c.gastado / Math.max(...conGasto.map((x) => x.gastado)) : 0} color={colorDe(cfg, c.cat.id)} />}
                </div>
                {vista === 'conj' && c.presupuesto ? <div className="mini tenue" style={{ marginTop: 4 }}>{c.disponible >= 0 ? `Quedan ${euro(c.disponible)} de ${euro(c.presupuesto)}` : <span className="c-gasto">Pasado {euro(-c.disponible)} de {euro(c.presupuesto)}</span>}</div> : null}
              </div>
              <div className="b num" style={{ fontSize: 15 }}>{euro(c.gastado)}</div>
            </div>
          ))}
        </div>
      </Glass>

      {/* 12 meses */}
      <div className="sec">Ingresos y gastos · 12 meses</div>
      <Glass pad>
        <Grafico12 serie={serie} mesSel={mes} onMes={setMes} hasta={mes > mesActual() ? mes : mesActual()} />
        <div className="leyenda" style={{ marginTop: 10 }}><span><i style={{ background: '#34e0a1' }} />Ingresos</span><span><i style={{ background: '#ff6b8b' }} />Gastos</span><span><i style={{ background: '#4cc9ff' }} />Ahorro total</span></div>
      </Glass>

      {/* Cuenta común */}
      <div className="sec">Cuenta común · {cfg.cuentaComun || 'Imagine'}</div>
      <Glass pad>
        <div className="entre">
          <div><div className="peq muted">Margen del mes</div><div className={`b num ${cc.margen < 0 ? 'c-gasto' : 'c-ingreso'}`} style={{ fontSize: 30, letterSpacing: '-.03em' }}>{euro(cc.margen)}</div></div>
          <div className="emo" style={{ width: 52, height: 52, fontSize: 24 }}><Landmark size={24} /></div>
        </div>
        <div style={{ margin: '14px 0 6px' }}><Barra valor={cc.aport ? (cc.gastos + cc.metas) / cc.aport : 0} color={colorUso(cc.aport ? (cc.gastos + cc.metas) / cc.aport : 0)} alto={12} /></div>
        <table className="tabla" style={{ marginTop: 8 }}>
          <tbody>
            <tr><td className="muted">Aportaciones acordadas</td><td className="b num c-ingreso">{euro(cc.aport)}</td></tr>
            <tr><td className="muted">Gastos comunes</td><td className="b num">−{euro(cc.gastos)}</td></tr>
            <tr><td className="muted">Apartado en botes comunes</td><td className="b num">−{euro(cc.metas)}</td></tr>
            <tr><td className="muted">Parte de {cfg.personas.a} ({porc(cfg.reparto.a)})</td><td className="num">{euro(cc.a)}</td></tr>
            <tr><td className="muted">Parte de {cfg.personas.v} ({porc(1 - cfg.reparto.a)})</td><td className="num">{euro(cc.v)}</td></tr>
          </tbody>
        </table>
      </Glass>

      {/* Botes */}
      <div className="sec">Botes y metas <button onClick={() => setTab('ahorro')}>Ver todo</button></div>
      <div className="grid2">
        {botes.map((b) => (
          <Glass key={b.bote.id} pad press onClick={() => setTab('ahorro')} style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <Anillo valor={b.pct ?? 0} tam={84} grosor={9} colores={['#a98bff', '#4cc9ff']}><span style={{ fontSize: 26 }}>{b.bote.emoji}</span></Anillo>
            </div>
            <div className="b" style={{ marginTop: 8, fontSize: 14 }}>{b.bote.nombre}</div>
            <div className="num b" style={{ fontSize: 17, marginTop: 2 }}>{euro(b.saldo)}</div>
            <div className="mini tenue">{b.objetivo ? `de ${euro(b.objetivo)} · ${porc(b.pct)}` : 'Sin objetivo'}</div>
          </Glass>
        ))}
      </div>

      {pat && (
        <Glass pad press onClick={() => setTab('ahorro')}>
          <div className="entre"><div><div className="peq muted">Patrimonio financiero</div><div className="mini tenue">Último saldo apuntado · {mesNombre(pat.mes)}</div></div><Euro v={pat.patrimonio} className="b" /></div>
        </Glass>
      )}
    </div>
  )
}

function Kpi({ icon: I, color, bg, l, v, s, prog, progColor }) {
  return (
    <Glass className="kpi">
      <div className="entre"><div className="ic" style={{ background: bg, color }}><I size={18} /></div>{prog != null && prog > 0 && <span className="mini tenue b">{porc(prog)}</span>}</div>
      <div>
        <div className="v num" style={{ color: v < 0 ? 'var(--gasto)' : undefined }}>{euro(v)}</div>
        <div className="l">{l}</div>
        {prog != null && <div style={{ margin: '6px 0 2px' }}><Barra valor={prog} color={progColor} alto={5} /></div>}
        <div className="s">{s}</div>
      </div>
    </Glass>
  )
}
