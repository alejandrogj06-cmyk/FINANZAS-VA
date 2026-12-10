import { useEffect, useState } from 'react'
import { Plus, Trash2, LogOut, Download, ChevronRight } from 'lucide-react'
import { useApp } from '../App'
import { Glass, Hoja, Seg, vibrar } from '../components/ui'
import { getTema, setTema } from '../lib/tema'
import { EMOJIS } from '../lib/defaults'
import { parseNum, porc, uid } from '../lib/format'
import { supabase, MODO_DEMO } from '../lib/store'
import { catById, boteById, nombre } from '../lib/calc'

export default function Ajustes() {
  const { cfg, movs, store, accion, sesion, yo } = useApp()
  const [c, setC] = useState(cfg)
  const [edit, setEdit] = useState(null) // {lista, item}
  const [tema, setTemaSt] = useState(getTema)
  useEffect(() => setC(cfg), [cfg])
  const guardar = (nuevo, msg = 'Ajustes guardados') => { setC(nuevo); accion(() => store.saveConfig(nuevo), msg) }
  const P = c.personas

  const campoTexto = (label, valor, onSave) => (
    <label className="campo"><span>{label}</span><input className="inp" defaultValue={valor} key={valor} onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== valor && onSave(e.target.value.trim())} /></label>
  )
  const campoNum = (label, valor, onSave, suf = '€') => (
    <label className="campo"><span>{label} ({suf})</span><input className="inp" inputMode="decimal" defaultValue={valor != null ? String(valor).replace('.', ',') : ''} key={String(valor)} onBlur={(e) => { const n = e.target.value.trim() === '' ? null : parseNum(e.target.value); if (n !== (valor ?? null)) onSave(n) }} /></label>
  )

  const exportar = () => {
    const filas = [['Fecha', 'Concepto', 'Importe', 'Tipo', 'Quién', 'Categoría', 'Bote / cartera', 'Nota']]
    for (const m of [...movs].sort((a, b) => (a.fecha < b.fecha ? -1 : 1))) filas.push([m.fecha, m.concepto || '', String(m.importe).replace('.', ','), m.tipo[0].toUpperCase() + m.tipo.slice(1), nombre(cfg, m.quien), catById(cfg, m.categoria)?.nombre || '', boteById(cfg, m.bote)?.nombre || '', m.nota || ''])
    const csv = '﻿' + filas.map((f) => f.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `finanzas-va-movimientos-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  const usado = (lista, id) => movs.some((m) => (lista === 'categorias' ? m.categoria === id : m.bote === id))

  return (
    <div>
      <div className="titulo">Ajustes</div>

      <div className="sec">Apariencia</div>
      <Glass pad>
        <Seg opciones={[{ v: 'auto', l: 'Automático' }, { v: 'claro', l: 'Claro' }, { v: 'oscuro', l: 'Oscuro' }]} valor={tema} onChange={(t) => { setTema(t); setTemaSt(t) }} />
        <div className="mini tenue" style={{ marginTop: 8 }}>Automático sigue el modo del móvil. Se guarda en cada teléfono.</div>
      </Glass>

      <div className="sec">Personas</div>
      <Glass pad>
        <div className="grid2">
          {campoTexto('Persona 1', P.a, (v) => guardar({ ...c, personas: { ...P, a: v } }))}
          {campoTexto('Persona 2', P.v, (v) => guardar({ ...c, personas: { ...P, v: v } }))}
        </div>
        <div className="grid2">
          {campoTexto('Gastos compartidos', P.c, (v) => guardar({ ...c, personas: { ...P, c: v } }))}
          {campoTexto('Cuenta común', c.cuentaComun || 'Imagine', (v) => guardar({ ...c, cuentaComun: v }))}
        </div>
        <div className="mini tenue">Cambiar un nombre se aplica a todos los movimientos automáticamente.</div>
      </Glass>

      <div className="sec">Reparto de lo común</div>
      <Glass pad>
        <div className="entre b" style={{ marginBottom: 10 }}><span>{P.a} {porc(c.reparto.a)}</span><span>{P.v} {porc(1 - c.reparto.a)}</span></div>
        <input type="range" min="0" max="100" step="5" defaultValue={Math.round(c.reparto.a * 100)} key={c.reparto.a} onChange={() => vibrar(4)} onPointerUp={(e) => guardar({ ...c, reparto: { a: Number(e.target.value) / 100 } })} onKeyUp={(e) => guardar({ ...c, reparto: { a: Number(e.target.value) / 100 } })} style={{ width: '100%', accentColor: '#a98bff' }} />
        <div className="grid2" style={{ marginTop: 12 }}>
          {campoNum(`Aportación mensual · ${P.a}`, c.aportacion.a, (n) => guardar({ ...c, aportacion: { ...c.aportacion, a: n } }))}
          {campoNum(`Aportación mensual · ${P.v}`, c.aportacion.v, (n) => guardar({ ...c, aportacion: { ...c.aportacion, v: n } }))}
        </div>
      </Glass>

      <div className="sec">General</div>
      <Glass pad>
        <label className="campo"><span>Mes de inicio</span><input type="month" className="inp" defaultValue={c.inicio} onBlur={(e) => e.target.value && e.target.value !== c.inicio && guardar({ ...c, inicio: e.target.value })} /></label>
        <div className="grid2">
          {campoNum(`Nómina prevista · ${P.a}`, c.ingresosPrevistos.a, (n) => guardar({ ...c, ingresosPrevistos: { ...c.ingresosPrevistos, a: n } }))}
          {campoNum(`Nómina prevista · ${P.v}`, c.ingresosPrevistos.v, (n) => guardar({ ...c, ingresosPrevistos: { ...c.ingresosPrevistos, v: n } }))}
        </div>
      </Glass>

      <Lista titulo="Categorías" items={c.categorias} render={(x) => <><span className="emo" style={{ width: 36, height: 36, fontSize: 18 }}>{x.emoji}</span><div style={{ flex: 1 }}><div className="b">{x.nombre}</div><div className="mini tenue">{x.tipo === 'ingreso' ? 'Ingreso' : x.tipo === 'anual' ? 'Gasto anual' : `Mensual${x.grupo ? ' · ' + x.grupo : ''}`}</div></div></>}
        onAdd={() => setEdit({ lista: 'categorias', item: { id: uid(), nombre: '', tipo: 'mensual', grupo: '', emoji: '⭐', presupuesto: null }, nuevo: true })}
        onEdit={(x) => setEdit({ lista: 'categorias', item: { ...x } })} />

      <Lista titulo="Botes y carteras" items={c.botes} render={(x) => <><span className="emo" style={{ width: 36, height: 36, fontSize: 18 }}>{x.emoji}</span><div style={{ flex: 1 }}><div className="b">{x.nombre}</div><div className="mini tenue">{x.tipo === 'cartera' ? 'Cartera de inversión' : 'Bote'} · {nombre(c, x.titular || 'c')}</div></div></>}
        onAdd={() => setEdit({ lista: 'botes', item: { id: uid(), nombre: '', tipo: 'bote', titular: 'c', emoji: '🎁', saldoInicial: null, objetivo: null, aportacionPrevista: null }, nuevo: true })}
        onEdit={(x) => setEdit({ lista: 'botes', item: { ...x } })} />

      <Lista titulo="Cuentas (foto mensual de saldos)" items={c.cuentas} render={(x) => <><span className="emo" style={{ width: 36, height: 36, fontSize: 18 }}>🏦</span><div style={{ flex: 1 }}><div className="b">{x.nombre}</div><div className="mini tenue">{nombre(c, x.titular || 'c')}</div></div></>}
        onAdd={() => setEdit({ lista: 'cuentas', item: { id: uid(), nombre: '', titular: 'c' }, nuevo: true })}
        onEdit={(x) => setEdit({ lista: 'cuentas', item: { ...x } })} />

      <div className="sec">Datos</div>
      <Glass className="lista">
        <button className="mov" style={{ width: '100%', textAlign: 'left', gridTemplateColumns: '44px 1fr 18px' }} onClick={exportar}><div className="emo"><Download size={18} /></div><div><div className="t">Exportar movimientos (CSV)</div><div className="s">Se abre en Excel o Google Sheets</div></div><ChevronRight size={16} className="tenue" /></button>
        {!MODO_DEMO && <button className="mov" style={{ width: '100%', textAlign: 'left', gridTemplateColumns: '44px 1fr 18px' }} onClick={() => supabase.auth.signOut()}><div className="emo"><LogOut size={18} /></div><div><div className="t">Cerrar sesión</div><div className="s">{sesion.user?.email} · {nombre(cfg, yo)}</div></div><ChevronRight size={16} className="tenue" /></button>}
      </Glass>
      <div className="mini tenue" style={{ textAlign: 'center', margin: '22px 0 0' }}>FINANZAS VA · hecho para {P.a} y {P.v} 💜<br />Versión {__VERSION__}</div>

      <EditorItem edit={edit} cfg={c} usado={edit && usado(edit.lista, edit.item.id)} onClose={() => setEdit(null)}
        onSave={(item) => { const l = c[edit.lista]; guardar({ ...c, [edit.lista]: edit.nuevo ? [...l, item] : l.map((x) => (x.id === item.id ? item : x)) }); setEdit(null) }}
        onDelete={() => { guardar({ ...c, [edit.lista]: c[edit.lista].filter((x) => x.id !== edit.item.id) }, 'Eliminado'); setEdit(null) }} />
    </div>
  )
}

function Lista({ titulo, items, render, onAdd, onEdit }) {
  return (
    <>
      <div className="sec">{titulo}<button onClick={onAdd}><Plus size={14} style={{ verticalAlign: -2 }} /> Añadir</button></div>
      <Glass className="lista">
        {items.map((x) => <button key={x.id} className="fila" style={{ width: '100%', textAlign: 'left', padding: '10px 14px' }} onClick={() => onEdit(x)}>{render(x)}<ChevronRight size={16} className="tenue" /></button>)}
      </Glass>
    </>
  )
}

function EditorItem({ edit, cfg, usado, onClose, onSave, onDelete }) {
  const [it, setIt] = useState(null)
  const [conf, setConf] = useState(false)
  useEffect(() => { setIt(edit ? edit.item : null); setConf(false) }, [edit])
  if (!edit || !it) return null
  const set = (k, v) => setIt({ ...it, [k]: v })
  const l = edit.lista
  const titulares = [['c', cfg.personas.c], ['a', cfg.personas.a], ['v', cfg.personas.v]]
  return (
    <Hoja abierta onClose={onClose} titulo={edit.nuevo ? 'Añadir' : 'Editar'}>
      <label className="campo"><span>Nombre</span><input className="inp" value={it.nombre} data-autofocus={edit.nuevo ? '' : undefined} onChange={(e) => set('nombre', e.target.value)} /></label>
      {l !== 'cuentas' && (
        <div className="campo"><span>Icono</span>
          <div className="chips" style={{ flexWrap: 'wrap' }}>{EMOJIS.map((e) => <button key={e} className={`chipsel ${it.emoji === e ? 'on' : ''}`} style={{ fontSize: 20, padding: '6px 9px' }} onClick={() => set('emoji', e)}>{e}</button>)}</div>
        </div>
      )}
      {l === 'categorias' && <>
        <div className="campo"><span>Tipo</span><div className="chips">{[['mensual', 'Gasto mensual'], ['anual', 'Gasto anual'], ['ingreso', 'Ingreso']].map(([v, t]) => <button key={v} className={`chipsel ${it.tipo === v ? 'on' : ''}`} onClick={() => set('tipo', v)}>{t}</button>)}</div></div>
        {it.tipo === 'mensual' && <label className="campo"><span>Grupo (solo visual)</span><input className="inp" value={it.grupo || ''} onChange={(e) => set('grupo', e.target.value)} placeholder="Vivienda, Suministros, Día a día…" /></label>}
        {it.tipo !== 'ingreso' && !it.hipoteca && <label className="campo"><span>{it.tipo === 'anual' ? 'Importe anual (€)' : 'Presupuesto mensual (€)'}</span><input className="inp" inputMode="decimal" defaultValue={it.presupuesto == null ? '' : String(it.presupuesto).replace('.', ',')} onChange={(e) => set('presupuesto', (e.target.value.trim() === '' ? null : parseNum(e.target.value)))} /></label>}
      </>}
      {l === 'botes' && <>
        <div className="campo"><span>Tipo</span><div className="chips">{[['bote', 'Bote'], ['cartera', 'Cartera de inversión']].map(([v, t]) => <button key={v} className={`chipsel ${it.tipo === v ? 'on' : ''}`} onClick={() => set('tipo', v)}>{t}</button>)}</div></div>
      </>}
      {(l === 'botes' || l === 'cuentas') && <div className="campo"><span>Titular</span><div className="chips">{titulares.map(([v, t]) => <button key={v} className={`chipsel ${(it.titular || 'c') === v ? 'on' : ''}`} onClick={() => set('titular', v)}>{t}</button>)}</div>
        {l === 'botes' && <div className="mini tenue" style={{ margin: '8px 4px 0' }}>Común = el dinero está en la cuenta común. Una persona = bote personal, el dinero sigue en su cuenta.</div>}</div>}
      <button className="btn pri" disabled={!it.nombre.trim()} onClick={() => onSave({ ...it, nombre: it.nombre.trim() })}>Guardar</button>
      {!edit.nuevo && (usado
        ? <div className="mini tenue" style={{ textAlign: 'center', marginTop: 12 }}>No se puede eliminar: hay movimientos que lo usan.</div>
        : conf ? <div className="grid2" style={{ marginTop: 10 }}><button className="btn sec2" onClick={() => setConf(false)}>Cancelar</button><button className="btn peligro" onClick={onDelete}>Sí, eliminar</button></div>
          : <button className="btn peligro" style={{ marginTop: 10 }} onClick={() => setConf(true)}><Trash2 size={18} /> Eliminar</button>)}
    </Hoja>
  )
}
