const eur0 = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const eur2 = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const pct = new Intl.NumberFormat('es-ES', { style: 'percent', maximumFractionDigits: 0 })
const pct2 = new Intl.NumberFormat('es-ES', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const euro = (n, dec = false) => (dec ? eur2 : eur0).format(Number(n) || 0)
export const euroAuto = (n) => (Math.abs(n) >= 1000 || Number.isInteger(Math.round(n * 100) / 100) ? eur0 : eur2).format(Number(n) || 0)
export const porc = (n, dec = false) => (Number.isFinite(n) ? (dec ? pct2 : pct).format(n) : '–')

export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
export const MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

// month keys are 'YYYY-MM'
export const mesKey = (d) => (typeof d === 'string' ? d.slice(0, 7) : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
export const addMes = (k, n) => {
  const [y, m] = k.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return mesKey(d)
}
export const mesNombre = (k, corto = false) => {
  const [y, m] = k.split('-').map(Number)
  return corto ? `${MESES_C[m - 1]} ${String(y).slice(2)}` : `${MESES[m - 1]} ${y}`
}
export const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const fechaLarga = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  const hoy = hoyISO()
  const ayer = new Date(); ayer.setDate(ayer.getDate() - 1)
  if (iso === hoy) return 'Hoy'
  if (iso === `${ayer.getFullYear()}-${String(ayer.getMonth() + 1).padStart(2, '0')}-${String(ayer.getDate()).padStart(2, '0')}`) return 'Ayer'
  return `${DIAS[dt.getDay()]} ${d} de ${MESES[m - 1].toLowerCase()}`
}
export const parseNum = (s) => {
  if (typeof s === 'number') return s
  if (!s) return 0
  const t = String(s).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
  const n = parseFloat(t)
  return Number.isFinite(n) ? n : 0
}
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))
