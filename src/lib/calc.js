// Toda la lógica de cálculo, equivalente a las fórmulas del Excel.
import { addMes, mesKey } from './format.js'

export const catById = (cfg, id) => cfg.categorias.find((c) => c.id === id)
export const boteById = (cfg, id) => cfg.botes.find((b) => b.id === id)
export const nombre = (cfg, k) => cfg.personas[k] || k
export const repA = (cfg) => Number(cfg.reparto?.a ?? 0.5)
export const rep = (cfg, k) => (k === 'a' ? repA(cfg) : k === 'v' ? 1 - repA(cfg) : 1)

export const presupuestoCat = (cfg, c) => (c.hipoteca ? Number(cfg.hipoteca?.cuota) || 0 : Number(c.presupuesto) || 0)

// Columnas auxiliares de Movimientos (GastoDir, GastoBote, Meta, Ingreso, MetaInv)
export function flags(m, cfg) {
  const imp = Number(m.importe) || 0
  const b = m.bote ? boteById(cfg, m.bote) : null
  return {
    gastoDir: m.tipo === 'gasto' && !m.bote ? imp : 0,
    gastoBote: m.tipo === 'gasto' && m.bote ? imp : 0,
    meta: m.tipo === 'meta' ? imp : 0,
    ingreso: m.tipo === 'ingreso' ? imp : 0,
    metaInv: m.tipo === 'meta' && b?.tipo === 'cartera' ? imp : 0,
  }
}

// Pesos de la vista: Conjunto suma todo; una persona = lo suyo + su parte de lo común
export function pesos(cfg, vista) {
  if (vista === 'a') return { a: 1, v: 0, c: repA(cfg) }
  if (vista === 'v') return { a: 0, v: 1, c: 1 - repA(cfg) }
  return { a: 1, v: 1, c: 1 }
}

export const delMes = (movs, mes) => movs.filter((m) => m.fecha && m.fecha.slice(0, 7) === mes)

export function resumenMes(movs, cfg, mes, vista) {
  const w = pesos(cfg, vista)
  const r = { ingresos: 0, gastos: 0, metas: 0, metasInv: 0, gastoBotes: 0 }
  for (const m of delMes(movs, mes)) {
    const f = flags(m, cfg)
    const k = w[m.quien] ?? 0
    r.ingresos += k * f.ingreso
    r.gastos += k * f.gastoDir
    r.metas += k * f.meta
    r.metasInv += k * f.metaInv
    r.gastoBotes += k * f.gastoBote
  }
  r.metasBotes = r.metas - r.metasInv
  r.ahorro = r.ingresos - r.gastos
  r.libre = r.ahorro - r.metas
  r.tasa = r.ingresos > 0 ? r.ahorro / r.ingresos : NaN
  const ip = cfg.ingresosPrevistos || {}
  r.previsto = w.a * (ip.a || 0) + w.v * (ip.v || 0) + w.c * (ip.c || 0)
  r.presupuesto = vista === 'conj' ? totalesPresupuesto(cfg).mensual + totalesPresupuesto(cfg).reservaMes : null
  return r
}

export function totalesPresupuesto(cfg) {
  let mensual = 0
  let anual = 0
  for (const c of cfg.categorias) {
    if (c.tipo === 'mensual') mensual += presupuestoCat(cfg, c)
    if (c.tipo === 'anual') anual += Number(c.presupuesto) || 0
  }
  return { mensual, anual, reservaMes: anual / 12 }
}

export function categoriasMes(movs, cfg, mes, vista) {
  const w = pesos(cfg, vista)
  const gastado = {}
  for (const m of delMes(movs, mes)) {
    const f = flags(m, cfg)
    if (!f.gastoDir) continue
    gastado[m.categoria] = (gastado[m.categoria] || 0) + (w[m.quien] ?? 0) * f.gastoDir
  }
  const total = Object.values(gastado).reduce((s, x) => s + x, 0)
  const lista = cfg.categorias
    .filter((c) => c.tipo !== 'ingreso')
    .map((c) => {
      const g = gastado[c.id] || 0
      const p = c.tipo === 'mensual' ? presupuestoCat(cfg, c) : null
      return { cat: c, gastado: g, pct: total > 0 ? g / total : 0, presupuesto: p, disponible: p != null ? p - g : null, uso: p ? g / p : null }
    })
  const sinCat = gastado[''] || gastado[undefined] || 0
  return { lista, total, sinCat }
}

export function cuentaComun(movs, cfg, mes) {
  const aport = (Number(cfg.aportacion?.a) || 0) + (Number(cfg.aportacion?.v) || 0)
  let gastos = 0
  let metas = 0
  for (const m of delMes(movs, mes)) {
    if (m.quien !== 'c') continue
    const f = flags(m, cfg)
    gastos += f.gastoDir
    metas += f.meta
  }
  return { aport, gastos, metas, margen: aport - gastos - metas, a: gastos * repA(cfg), v: gastos * (1 - repA(cfg)) }
}

export const boteVisible = (b, vista) => vista === 'conj' || b.titular === 'c' || !b.titular || b.titular === vista

export function botesEstado(movs, cfg, mes, vista = 'conj') {
  const sig = addMes(mes, 1)
  return cfg.botes
    .filter((b) => b.tipo === 'bote' && boteVisible(b, vista))
    .map((b) => {
      let aportadoTot = 0, gastadoTot = 0, aportadoMes = 0, gastadoMes = 0
      for (const m of movs) {
        if (m.bote !== b.id) continue
        const f = flags(m, cfg)
        const k = m.fecha.slice(0, 7)
        if (k < sig) { aportadoTot += f.meta; gastadoTot += f.gastoBote }
        if (k === mes) { aportadoMes += f.meta; gastadoMes += f.gastoBote }
      }
      const saldo = (Number(b.saldoInicial) || 0) + aportadoTot - gastadoTot
      const obj = Number(b.objetivo) || 0
      return { bote: b, saldo, objetivo: obj, pct: obj > 0 ? saldo / obj : null, falta: obj > 0 ? Math.max(0, obj - saldo) : null, aportadoMes, gastadoMes, aportadoTot, gastadoTot }
    })
}

// Foto mensual de saldos
export const mesSaldosIniciales = (cfg) => addMes(cfg.inicio, -1)
export function filaSaldos(saldos, cfg, mes) {
  const v = (clave) => saldos.find((s) => s.mes === mes && s.clave === clave)?.valor
  const cuentas = cfg.cuentas.map((c) => ({ c, valor: v(c.id) }))
  const carteras = cfg.botes.filter((b) => b.tipo === 'cartera').map((b) => ({ c: b, valor: v(b.id) }))
  const sum = (xs) => (xs.some((x) => x.valor != null) ? xs.reduce((s, x) => s + (Number(x.valor) || 0), 0) : null)
  const totalCuentas = sum(cuentas)
  const totalInv = sum(carteras)
  const patrimonio = totalCuentas == null && totalInv == null ? null : (totalCuentas || 0) + (totalInv || 0)
  return { mes, cuentas, carteras, totalCuentas, totalInv, patrimonio }
}
export function fotoSaldos(saldos, cfg, hasta) {
  const filas = []
  let k = mesSaldosIniciales(cfg)
  let prev = null
  let guard = 0
  while (k <= hasta && guard++ < 400) {
    const f = filaSaldos(saldos, cfg, k)
    f.variacion = f.patrimonio != null && prev?.patrimonio != null ? f.patrimonio - prev.patrimonio : null
    filas.push(f)
    prev = f
    k = addMes(k, 1)
  }
  return filas
}
export function patrimonioActual(saldos, cfg, hasta) {
  const filas = fotoSaldos(saldos, cfg, hasta).filter((f) => f.patrimonio != null)
  return filas.length ? filas[filas.length - 1] : null
}

export function carterasEstado(movs, saldos, cfg) {
  const ini = mesSaldosIniciales(cfg)
  return cfg.botes
    .filter((b) => b.tipo === 'cartera')
    .map((b) => {
      const aportado = movs.filter((m) => m.bote === b.id && m.tipo === 'meta').reduce((s, m) => s + Number(m.importe), 0)
      const vi = saldos.find((s) => s.mes === ini && s.clave === b.id)?.valor
      const valorInicial = vi != null ? Number(vi) : 0
      const registros = saldos.filter((s) => s.clave === b.id && s.valor != null && s.mes >= ini).sort((x, y) => (x.mes < y.mes ? -1 : 1))
      const valorActual = registros.length ? Number(registros[registros.length - 1].valor) : null
      const resultado = valorActual != null ? valorActual - valorInicial - aportado : null
      const base = valorInicial + aportado
      return { cartera: b, aportado, valorInicial, tieneInicial: vi != null, valorActual, resultado, rentabilidad: resultado != null && base > 0 ? resultado / base : null, serie: registros }
    })
}

export function serie12(movs, cfg, vista, desde) {
  const out = []
  for (let i = 0; i < 12; i++) {
    const k = addMes(desde || cfg.inicio, i)
    out.push({ mes: k, ...resumenMes(movs, cfg, k, vista) })
  }
  return out
}

export function presupuestoMes(movs, cfg, mes) {
  const real = { a: 0, v: 0, c: 0 }
  const gastado = {}
  for (const m of delMes(movs, mes)) {
    const f = flags(m, cfg)
    if (f.ingreso) real[m.quien] = (real[m.quien] || 0) + f.ingreso
    if (f.gastoDir) gastado[m.categoria] = (gastado[m.categoria] || 0) + f.gastoDir
  }
  const ip = cfg.ingresosPrevistos || {}
  const ingresos = ['a', 'v', 'c'].map((k) => ({ k, previsto: Number(ip[k]) || 0, real: real[k] || 0 }))
  const mensuales = cfg.categorias.filter((c) => c.tipo === 'mensual').map((c) => {
    const p = presupuestoCat(cfg, c)
    const g = gastado[c.id] || 0
    return { cat: c, presupuesto: p, gastado: g, disponible: p - g, uso: p > 0 ? g / p : g > 0 ? Infinity : 0 }
  })
  const year = mes.slice(0, 4)
  const nMes = Number(mes.slice(5, 7))
  const anuales = cfg.categorias.filter((c) => c.tipo === 'anual').map((c) => {
    const imp = Number(c.presupuesto) || 0
    const pagado = movs.filter((m) => m.tipo === 'gasto' && m.categoria === c.id && m.fecha.slice(0, 4) === year && m.fecha.slice(0, 7) <= mes).reduce((s, m) => s + Number(m.importe), 0)
    return { cat: c, importe: imp, alMes: imp / 12, apartado: (imp / 12) * nMes, pagado, pendiente: Math.max(0, imp - pagado), estado: imp > 0 ? (pagado >= imp ? 'Pagado' : 'Pendiente') : '' }
  })
  const t = totalesPresupuesto(cfg)
  const ingPrev = ingresos.reduce((s, x) => s + x.previsto, 0)
  const botesPrev = cfg.botes.filter((b) => b.tipo === 'bote').reduce((s, b) => s + (Number(b.aportacionPrevista) || 0), 0)
  const invPrev = cfg.botes.filter((b) => b.tipo === 'cartera').reduce((s, b) => s + (Number(b.aportacionPrevista) || 0), 0)
  const ahorroPrev = ingPrev - t.mensual - t.reservaMes
  const plan = { ingresos: ingPrev, gastos: t.mensual, reserva: t.reservaMes, ahorro: ahorroPrev, botes: botesPrev, inversion: invPrev, libre: ahorroPrev - botesPrev - invPrev }
  return { ingresos, mensuales, anuales, plan, totalMensual: t.mensual, totalGastado: mensuales.reduce((s, x) => s + x.gastado, 0) }
}

// Hipoteca: tabla de amortización desde el mes de inicio
export function hipotecaTabla(cfg, meses = 480) {
  // Igual que el Excel: intereses = capital × tipo / 12 (sin redondear), cuota = MIN(cuota; capital + intereses)
  const h = cfg.hipoteca || {}
  let capital = Number(h.capital) || 0
  const cuotaBase = Number(h.cuota) || 0
  let tipo = Number(h.tipo) || 0
  const filas = []
  let k = cfg.inicio
  for (let i = 0; i < meses && capital > 0.000001 && cuotaBase > 0; i++) {
    if (h.cambios && h.cambios[k] != null && h.cambios[k] !== '') tipo = Number(h.cambios[k])
    const intereses = capital * tipo / 12
    const cuota = Math.min(cuotaBase, capital + intereses)
    const amortizacion = cuota - intereses
    if (amortizacion <= 0) break
    capital = Math.max(0, capital - amortizacion)
    filas.push({ mes: k, cuota, intereses, amortizacion, capital, tipo })
    k = addMes(k, 1)
  }
  return filas
}

export function validar(m, cfg) {
  const err = {}
  if (!m.fecha) err.fecha = 'Falta la fecha'
  if (!(Number(m.importe) > 0)) err.importe = 'Pon un importe mayor que 0'
  if (!m.tipo) err.tipo = 'Elige el tipo'
  if (!m.quien) err.quien = 'Elige quién'
  if (m.tipo === 'gasto' && !m.categoria) err.categoria = 'Elige una categoría'
  if (m.tipo === 'ingreso' && !m.categoria) err.categoria = 'Elige Nómina u Otros ingresos'
  if (m.tipo === 'meta' && !m.bote) err.bote = 'Elige el bote o la cartera'
  return err
}
export function avisoTitular(m, cfg) {
  if (!m.bote || !m.quien || (m.tipo !== 'meta' && m.tipo !== 'gasto')) return null
  const b = boteById(cfg, m.bote)
  if (!b) return null
  const tit = b.titular || 'c'
  return tit !== m.quien ? `«${b.nombre}» es de ${nombre(cfg, tit)}, no de ${nombre(cfg, m.quien)}` : null
}

export const mesActual = () => mesKey(new Date())
