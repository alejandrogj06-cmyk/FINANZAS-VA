// Estructura base de la app (sin importes personales). Los importes reales se cargan
// desde la base de datos; en modo demo se usan los de src/seed.local.js si existe.
export const DEFAULT_CONFIG = {
  personas: { a: 'Alex', v: 'Vero', c: 'Común' },
  cuentaComun: 'Imagine',
  inicio: '2026-12',
  reparto: { a: 0.5 },
  aportacion: { a: 0, v: 0 },
  ingresosPrevistos: { a: 0, v: 0, c: 0 },
  usuarios: {}, // email -> 'a' | 'v'
  categorias: [
    { id: 'nomina', nombre: 'Nómina', tipo: 'ingreso', grupo: '', emoji: '💼', presupuesto: 0 },
    { id: 'otros-ingresos', nombre: 'Otros ingresos', tipo: 'ingreso', grupo: '', emoji: '💰', presupuesto: 0 },
    { id: 'hipoteca', nombre: 'Hipoteca', tipo: 'mensual', grupo: 'Vivienda', emoji: '🏠', presupuesto: 0, hipoteca: true },
    { id: 'comunidad', nombre: 'Comunidad', tipo: 'mensual', grupo: 'Vivienda', emoji: '🏢', presupuesto: 0 },
    { id: 'seguros', nombre: 'Seguros', tipo: 'mensual', grupo: 'Vivienda', emoji: '🛡️', presupuesto: 0 },
    { id: 'mantenimiento', nombre: 'Mantenimiento hogar', tipo: 'mensual', grupo: 'Vivienda', emoji: '🔧', presupuesto: 0 },
    { id: 'luz', nombre: 'Luz', tipo: 'mensual', grupo: 'Suministros', emoji: '💡', presupuesto: 0 },
    { id: 'agua', nombre: 'Agua', tipo: 'mensual', grupo: 'Suministros', emoji: '💧', presupuesto: 0 },
    { id: 'internet', nombre: 'Internet y móvil', tipo: 'mensual', grupo: 'Suministros', emoji: '📶', presupuesto: 0 },
    { id: 'super', nombre: 'Supermercado', tipo: 'mensual', grupo: 'Día a día', emoji: '🛒', presupuesto: 0 },
    { id: 'transporte', nombre: 'Transporte', tipo: 'mensual', grupo: 'Día a día', emoji: '🚗', presupuesto: 0 },
    { id: 'ocio', nombre: 'Ocio y restaurantes', tipo: 'mensual', grupo: 'Día a día', emoji: '🍽️', presupuesto: 0 },
    { id: 'suscripciones', nombre: 'Suscripciones', tipo: 'mensual', grupo: 'Día a día', emoji: '📺', presupuesto: 0 },
    { id: 'salud', nombre: 'Salud y deporte', tipo: 'mensual', grupo: 'Día a día', emoji: '💪', presupuesto: 0 },
    { id: 'compras', nombre: 'Compras y varios', tipo: 'mensual', grupo: 'Día a día', emoji: '🛍️', presupuesto: 0 },
    { id: 'ingles', nombre: 'Inglés', tipo: 'mensual', grupo: 'Día a día', emoji: '🇬🇧', presupuesto: 0 },
    { id: 'financiaciones', nombre: 'Financiaciones', tipo: 'mensual', grupo: '', emoji: '💳', presupuesto: 0 },
    { id: 'ibi', nombre: 'IBI y tasas', tipo: 'anual', grupo: '', emoji: '🏛️', presupuesto: 0 },
    { id: 'otro-anual', nombre: 'Otro gasto anual', tipo: 'anual', grupo: '', emoji: '📅', presupuesto: 0 },
  ],
  botes: [
    { id: 'viajes', nombre: 'Ocio y viajes', tipo: 'bote', titular: 'c', emoji: '✈️', saldoInicial: 0, objetivo: 0, aportacionPrevista: 0 },
    { id: 'imprevistos', nombre: 'Imprevistos', tipo: 'bote', titular: 'c', emoji: '☂️', saldoInicial: 0, objetivo: 0, aportacionPrevista: 0 },
    { id: 'pc', nombre: 'PC + monitor', tipo: 'bote', titular: 'c', emoji: '🖥️', saldoInicial: 0, objetivo: 0, aportacionPrevista: 0 },
    { id: 'cartera-a', nombre: 'Cartera Alex', tipo: 'cartera', titular: 'a', emoji: '📈', saldoInicial: 0, objetivo: 0, aportacionPrevista: 0 },
    { id: 'cartera-v', nombre: 'Cartera Vero', tipo: 'cartera', titular: 'v', emoji: '📊', saldoInicial: 0, objetivo: 0, aportacionPrevista: 0 },
  ],
  cuentas: [
    { id: 'imagine', nombre: 'Imagine (común)', titular: 'c' },
    { id: 'caixa-a', nombre: 'CaixaBank Alex', titular: 'a' },
    { id: 'caixa-v', nombre: 'CaixaBank Vero', titular: 'v' },
    { id: 'tr-a', nombre: 'Trade Republic Alex', titular: 'a' },
    { id: 'tr-v', nombre: 'Trade Republic Vero', titular: 'v' },
  ],
  hipoteca: { capital: 0, tipo: 0, cuota: 0, cambios: {} },
}

export const EMOJIS = ['🏠','🏢','🛡️','🔧','💡','💧','📶','🛒','🚗','⛽','🍽️','☕','📺','💪','🛍️','🇬🇧','💳','🏛️','📅','💼','💰','🎁','✈️','☂️','🖥️','🎮','📈','📊','🐶','👶','🎓','💊','🎉','🧾','🏖️','🚲','📱','👗','💇','🎬','🍕','🏋️','🧸','🔌','🌱','⭐']
