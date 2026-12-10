// Tema claro / oscuro / automático (según el móvil). Se guarda en cada dispositivo.
const KEY = 'fva-tema'
const media = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-color-scheme: dark)') : null
export const getTema = () => localStorage.getItem(KEY) || 'auto'
export function aplicarTema(t = getTema()) {
  const oscuro = t === 'oscuro' || (t === 'auto' && (media ? media.matches : true))
  document.documentElement.dataset.tema = oscuro ? 'oscuro' : 'claro'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#0a0e24' : '#eef0fb')
}
export function setTema(t) { localStorage.setItem(KEY, t); aplicarTema(t) }
media?.addEventListener?.('change', () => getTema() === 'auto' && aplicarTema())
