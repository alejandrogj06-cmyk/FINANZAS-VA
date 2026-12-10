// Estructura base de la app (sin importes personales). Los importes reales se cargan
// desde la base de datos; en modo demo se usan los de src/seed.local.js si existe.
export const DEFAULT_CONFIG = {
  personas: { a: 'Alex', v: 'Vero', c: 'Común' },
  cuentaComun: 'Imagine',
  inicio: '2026-12',
  reparto: { a: 0.5 },
  aportacion: { a: null, v: null },
  ingresosPrevistos: { a: null, v: null, c: null },
  usuarios: {}, // email -> 'a' | 'v'
  categorias: [
    { id: 'nomina', nombre: 'Nómina', tipo: 'ingreso', grupo: '', emoji: '💼', presupuesto: null },
    { id: 'otros-ingresos', nombre: 'Otros ingresos', tipo: 'ingreso', grupo: '', emoji: '💰', presupuesto: null },
    { id: 'hipoteca', nombre: 'Hipoteca', tipo: 'mensual', grupo: 'Vivienda', emoji: '🏠', presupuesto: null, hipoteca: true },
    { id: 'comunidad', nombre: 'Comunidad', tipo: 'mensual', grupo: 'Vivienda', emoji: '🏢', presupuesto: null },
    { id: 'seguros', nombre: 'Seguros', tipo: 'mensual', grupo: 'Vivienda', emoji: '🛡️', presupuesto: null },
    { id: 'mantenimiento', nombre: 'Mantenimiento hogar', tipo: 'mensual', grupo: 'Vivienda', emoji: '🔧', presupuesto: null },
    { id: 'luz', nombre: 'Luz', tipo: 'mensual', grupo: 'Suministros', emoji: '💡', presupuesto: null },
    { id: 'agua', nombre: 'Agua', tipo: 'mensual', grupo: 'Suministros', emoji: '💧', presupuesto: null },
    { id: 'internet', nombre: 'Internet y móvil', tipo: 'mensual', grupo: 'Suministros', emoji: '📶', presupuesto: null },
    { id: 'super', nombre: 'Supermercado', tipo: 'mensual', grupo: 'Día a día', emoji: '🛒', presupuesto: null },
    { id: 'transporte', nombre: 'Transporte', tipo: 'mensual', grupo: 'Día a día', emoji: '🚗', presupuesto: null },
    { id: 'ocio', nombre: 'Ocio y restaurantes', tipo: 'mensual', grupo: 'Día a día', emoji: '🍽️', presupuesto: null },
    { id: 'suscripciones', nombre: 'Suscripciones', tipo: 'mensual', grupo: 'Día a día', emoji: '📺', presupuesto: null },
    { id: 'salud', nombre: 'Salud y deporte', tipo: 'mensual', grupo: 'Día a día', emoji: '💪', presupuesto: null },
    { id: 'compras', nombre: 'Compras y varios', tipo: 'mensual', grupo: 'Día a día', emoji: '🛍️', presupuesto: null },
    { id: 'ingles', nombre: 'Inglés', tipo: 'mensual', grupo: 'Día a día', emoji: '🇬🇧', presupuesto: null },
    { id: 'financiaciones', nombre: 'Financiaciones', tipo: 'mensual', grupo: '', emoji: '💳', presupuesto: null },
    { id: 'ibi', nombre: 'IBI y tasas', tipo: 'anual', grupo: '', emoji: '🏛️', presupuesto: null },
    { id: 'otro-anual', nombre: 'Otro gasto anual', tipo: 'anual', grupo: '', emoji: '📅', presupuesto: null },
  ],
  botes: [
    { id: 'viajes', nombre: 'Ocio y viajes', tipo: 'bote', titular: 'c', emoji: '✈️', saldoInicial: null, objetivo: null, aportacionPrevista: null },
    { id: 'imprevistos', nombre: 'Imprevistos', tipo: 'bote', titular: 'c', emoji: '☂️', saldoInicial: null, objetivo: null, aportacionPrevista: null },
    { id: 'pc', nombre: 'PC + monitor', tipo: 'bote', titular: 'c', emoji: '🖥️', saldoInicial: null, objetivo: null, aportacionPrevista: null },
    { id: 'cartera-a', nombre: 'Cartera Alex', tipo: 'cartera', titular: 'a', emoji: '📈', saldoInicial: null, objetivo: null, aportacionPrevista: null },
    { id: 'cartera-v', nombre: 'Cartera Vero', tipo: 'cartera', titular: 'v', emoji: '📊', saldoInicial: null, objetivo: null, aportacionPrevista: null },
  ],
  cuentas: [
    { id: 'imagine', nombre: 'Imagine (común)', titular: 'c' },
    { id: 'caixa-a', nombre: 'CaixaBank Alex', titular: 'a' },
    { id: 'caixa-v', nombre: 'CaixaBank Vero', titular: 'v' },
    { id: 'tr-a', nombre: 'Trade Republic Alex', titular: 'a' },
    { id: 'tr-v', nombre: 'Trade Republic Vero', titular: 'v' },
  ],
  hipoteca: { capital: null, tipo: null, cuota: null, cambios: {} },
}

export const EMOJIS = ['🏠','🏢','🛡️','🔧','💡','💧','📶','🛒','🚗','⛽','🍽️','☕','📺','💪','🛍️','🇬🇧','💳','🏛️','📅','💼','💰','🎁','✈️','☂️','🖥️','🎮','📈','📊','🐶','👶','🎓','💊','🎉','🧾','🏖️','🚲','📱','👗','💇','🎬','🍕','🏋️','🧸','🔌','🌱','⭐']
