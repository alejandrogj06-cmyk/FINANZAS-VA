// Capa de datos: Supabase (sincronizado entre los dos móviles) o modo demo local.
import { createClient } from '@supabase/supabase-js'
import { DEFAULT_CONFIG } from './defaults'
import { uid } from './format'

const URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
export const MODO_DEMO = !URL || !KEY
export const supabase = MODO_DEMO ? null : createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } })

const CACHE = 'fva-cache-v1'

export function mergeConfig(cfg) {
  const base = structuredClone(DEFAULT_CONFIG)
  if (!cfg) return base
  return { ...base, ...cfg, personas: { ...base.personas, ...(cfg.personas || {}) }, hipoteca: { ...base.hipoteca, ...(cfg.hipoteca || {}) } }
}

async function seedDemo() {
  const mods = import.meta.glob('../seed.local.js', { eager: true })
  const SEED = Object.values(mods)[0]?.SEED
  const cfg = structuredClone(DEFAULT_CONFIG)
  if (SEED) {
    cfg.reparto = SEED.reparto
    cfg.aportacion = SEED.aportacion
    cfg.ingresosPrevistos = SEED.ingresosPrevistos
    cfg.hipoteca = SEED.hipoteca
    cfg.categorias.forEach((c) => { if (SEED.presupuestos[c.id] != null) c.presupuesto = SEED.presupuestos[c.id] })
    cfg.botes.forEach((b) => Object.assign(b, SEED.botes[b.id] || {}))
  }
  return { config: cfg, movimientos: [], saldos: [] }
}

// ---------- Store local (demo) ----------
function localStore() {
  const KEYL = 'fva-demo-v1'
  let data = null
  const listeners = new Set()
  const save = () => { localStorage.setItem(KEYL, JSON.stringify(data)); listeners.forEach((f) => f(data)) }
  return {
    async load() {
      const raw = localStorage.getItem(KEYL)
      data = raw ? JSON.parse(raw) : await seedDemo()
      data.config = mergeConfig(data.config)
      save()
      return data
    },
    subscribe(f) { listeners.add(f); return () => listeners.delete(f) },
    async saveMovimiento(m) {
      const row = { ...m, id: m.id || uid(), created_at: m.created_at || new Date().toISOString() }
      const i = data.movimientos.findIndex((x) => x.id === row.id)
      data = { ...data, movimientos: i >= 0 ? data.movimientos.map((x) => (x.id === row.id ? row : x)) : [...data.movimientos, row] }
      save()
      return row
    },
    async deleteMovimiento(id) { data = { ...data, movimientos: data.movimientos.filter((x) => x.id !== id) }; save() },
    async saveConfig(cfg) { data = { ...data, config: cfg }; save() },
    async saveSaldos(rows) {
      let s = [...data.saldos]
      for (const r of rows) {
        s = s.filter((x) => !(x.mes === r.mes && x.clave === r.clave))
        if (r.valor !== null && r.valor !== '' && r.valor !== undefined) s.push({ mes: r.mes, clave: r.clave, valor: Number(r.valor) })
      }
      data = { ...data, saldos: s }
      save()
    },
  }
}

// ---------- Store Supabase ----------
function remoteStore() {
  let data = null
  const listeners = new Set()
  const emit = () => {
    try { localStorage.setItem(CACHE, JSON.stringify(data)) } catch {}
    listeners.forEach((f) => f(data))
  }
  const norm = (m) => ({ ...m, importe: Number(m.importe), categoria: m.categoria || '', bote: m.bote || '' })
  const toDb = (m) => ({ id: m.id, fecha: m.fecha, concepto: m.concepto || null, importe: Number(m.importe), tipo: m.tipo, quien: m.quien, categoria: m.categoria || null, bote: m.bote || null, nota: m.nota || null })

  async function fetchAll() {
    const [c, mv, s] = await Promise.all([
      supabase.from('config').select('data').eq('id', 1).maybeSingle(),
      supabase.from('movimientos').select('*').order('fecha', { ascending: false }).limit(20000),
      supabase.from('saldos').select('*'),
    ])
    for (const r of [c, mv, s]) if (r.error) throw r.error
    data = { config: mergeConfig(c.data?.data), movimientos: mv.data.map(norm), saldos: s.data.map((x) => ({ ...x, valor: Number(x.valor) })) }
    emit()
    return data
  }

  let channel = null
  function realtime() {
    if (channel) return
    channel = supabase
      .channel('fva')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'movimientos' }, (p) => {
        if (!data) return
        if (p.eventType === 'DELETE') data = { ...data, movimientos: data.movimientos.filter((x) => x.id !== p.old.id) }
        else {
          const row = norm(p.new)
          const exists = data.movimientos.some((x) => x.id === row.id)
          data = { ...data, movimientos: exists ? data.movimientos.map((x) => (x.id === row.id ? row : x)) : [row, ...data.movimientos] }
        }
        emit()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'saldos' }, (p) => {
        if (!data) return
        const o = p.eventType === 'DELETE' ? p.old : p.new
        let s = data.saldos.filter((x) => !(x.mes === o.mes && x.clave === o.clave))
        if (p.eventType !== 'DELETE') s.push({ ...p.new, valor: Number(p.new.valor) })
        data = { ...data, saldos: s }
        emit()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'config' }, (p) => {
        if (!data || !p.new?.data) return
        data = { ...data, config: mergeConfig(p.new.data) }
        emit()
      })
      .subscribe()
  }

  return {
    cached() {
      try { const raw = localStorage.getItem(CACHE); if (raw) { const d = JSON.parse(raw); d.config = mergeConfig(d.config); return d } } catch {}
      return null
    },
    async load() { const d = await fetchAll(); realtime(); return d },
    refresh: fetchAll,
    subscribe(f) { listeners.add(f); return () => listeners.delete(f) },
    async saveMovimiento(m) {
      const row = { ...m, id: m.id || uid() }
      // optimista
      const exists = data.movimientos.some((x) => x.id === row.id)
      data = { ...data, movimientos: exists ? data.movimientos.map((x) => (x.id === row.id ? norm(row) : x)) : [norm(row), ...data.movimientos] }
      emit()
      const { error } = await supabase.from('movimientos').upsert(toDb(row))
      if (error) { await fetchAll(); throw error }
      return row
    },
    async deleteMovimiento(id) {
      data = { ...data, movimientos: data.movimientos.filter((x) => x.id !== id) }
      emit()
      const { error } = await supabase.from('movimientos').delete().eq('id', id)
      if (error) { await fetchAll(); throw error }
    },
    async saveConfig(cfg) {
      data = { ...data, config: cfg }
      emit()
      const { error } = await supabase.from('config').upsert({ id: 1, data: cfg, updated_at: new Date().toISOString() })
      if (error) { await fetchAll(); throw error }
    },
    async saveSaldos(rows) {
      const up = rows.filter((r) => r.valor !== null && r.valor !== '' && r.valor !== undefined).map((r) => ({ mes: r.mes, clave: r.clave, valor: Number(r.valor) }))
      const del = rows.filter((r) => r.valor === null || r.valor === '' || r.valor === undefined)
      let s = [...data.saldos]
      for (const r of rows) s = s.filter((x) => !(x.mes === r.mes && x.clave === r.clave))
      data = { ...data, saldos: [...s, ...up] }
      emit()
      if (up.length) { const { error } = await supabase.from('saldos').upsert(up); if (error) { await fetchAll(); throw error } }
      for (const r of del) await supabase.from('saldos').delete().eq('mes', r.mes).eq('clave', r.clave)
    },
  }
}

export const store = MODO_DEMO ? localStore() : remoteStore()
