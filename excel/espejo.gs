/**
 * FINANZAS VA → Excel «Finanzas_Alex_Vero» (espejo de solo lectura)
 *
 * Copia en esta hoja todo lo que se apunta en la app: movimientos, saldos mensuales,
 * presupuestos, botes, cuentas, nombres e hipoteca. Las fórmulas del libro siguen igual.
 * La app es donde se apunta: lo que se escriba a mano en estas celdas se sobrescribe.
 *
 * Instalación (una vez): Extensiones → Apps Script → pega este código → Guardar →
 * elige la función «configurar» → Ejecutar → acepta los permisos.
 */

const SUPABASE_URL = 'https://cmxbabemjtmhfgmgvqta.supabase.co';
const SUPABASE_KEY = '__CLAVE_PUBLICA__';
const CODIGO_ALTA = '__CODIGO_DE_UN_SOLO_USO__';
const CADA_MINUTOS = 5;

// ---------- Instalación y menú ----------
function configurar() {
  const props = PropertiesService.getScriptProperties();
  let secreto = props.getProperty('SECRETO');
  if (!secreto) {
    const nuevo = (Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    const ok = rpc_('espejo_registrar', { codigo: CODIGO_ALTA, secreto: nuevo });
    if (ok !== true) throw new Error('No se pudo activar la conexión (el código ya se usó o no es válido). Avisa a Claude.');
    props.setProperty('SECRETO', nuevo);
    secreto = nuevo;
  }
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'sincronizar'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sincronizar').timeBased().everyMinutes(CADA_MINUTOS).create();
  props.deleteProperty('ULTIMO_HASH');
  sincronizar();
  SpreadsheetApp.getActive().toast('Conexión con FINANZAS VA activada. Se actualiza sola cada ' + CADA_MINUTOS + ' minutos.', 'FINANZAS VA', 10);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('FINANZAS VA').addItem('Actualizar ahora desde la app', 'actualizarAhora').addToUi();
}

function actualizarAhora() {
  PropertiesService.getScriptProperties().deleteProperty('ULTIMO_HASH');
  sincronizar();
  SpreadsheetApp.getActive().toast('Excel actualizado con los datos de la app', 'FINANZAS VA', 5);
}

// ---------- Sincronización ----------
function sincronizar() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const secreto = props.getProperty('SECRETO');
    if (!secreto) throw new Error('Falta la instalación: ejecuta la función «configurar».');
    const d = rpc_('espejo_datos', { secreto: secreto });
    const hash = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(d)));
    if (props.getProperty('ULTIMO_HASH') === hash) return; // nada nuevo
    const avisos = escribirTodo_(d);
    SpreadsheetApp.flush();
    props.setProperty('ULTIMO_HASH', hash);
    estado_('Correcto', d.movimientos.length, avisos);
  } catch (e) {
    estado_('Error', null, [String(e && e.message ? e.message : e)]);
    throw e;
  } finally {
    lock.releaseLock();
  }
}

function rpc_(fn, args) {
  const res = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/' + fn, {
    method: 'post',
    contentType: 'application/json',
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY },
    payload: JSON.stringify(args),
    muteHttpExceptions: true,
  });
  const code = res.getResponseCode();
  if (code >= 300) throw new Error('La app respondió ' + code + ': ' + res.getContentText().slice(0, 300));
  return JSON.parse(res.getContentText());
}

// ---------- Escritura en el libro ----------
function escribirTodo_(d) {
  const ss = SpreadsheetApp.getActive();
  const hoja = function (n) { const s = ss.getSheetByName(n); if (!s) throw new Error('No encuentro la pestaña «' + n + '»'); return s; };
  const aj = hoja('Ajustes'), mv = hoja('Movimientos'), pr = hoja('Presupuesto'), ah = hoja('Ahorro y cuentas');
  const cfg = d.config || {};
  const P = cfg.personas || {};
  const avisos = [];
  const v = function (x) { return x === null || x === undefined ? '' : x; };
  const nombre = function (k) { return P[k || 'c'] || ''; };
  // Fecha como número de serie de Sheets (sin hora ni zona horaria); las celdas ya tienen formato de fecha
  const fecha = function (iso) { const p = String(iso).split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2] || 1) / 86400000 + 25569; };
  const sumaMes = function (k, n) { const p = k.split('-').map(Number); const t = new Date(Date.UTC(p[0], p[1] - 1 + n, 1)); return t.getUTCFullYear() + '-' + ('0' + (t.getUTCMonth() + 1)).slice(-2); };
  const huecos = function (lista, n, que) {
    if (lista.length > n) avisos.push('Hay ' + lista.length + ' ' + que + ' en la app y el Excel solo tiene ' + n + ' huecos: las últimas no se copian.');
    const out = lista.slice(0, n);
    while (out.length < n) out.push(null);
    return out;
  };
  // Conserva las fórmulas que haya en un rango y escribe valores en el resto
  const escribir = function (rango, valores) {
    const f = rango.getFormulas();
    rango.setValues(valores.map(function (fila, i) { return fila.map(function (x, j) { return f[i][j] ? f[i][j] : x; }); }));
  };

  // Ajustes: personas, mes de inicio, reparto y aportaciones
  aj.getRange('C6:C8').setValues([[v(P.a)], [v(P.v)], [v(P.c)]]);
  if (cfg.inicio) aj.getRange('C11').setValue(fecha(cfg.inicio + '-01'));
  aj.getRange('C14').setValue(v(cfg.reparto && cfg.reparto.a));
  aj.getRange('C16:C17').setValues([[v(cfg.aportacion && cfg.aportacion.a)], [v(cfg.aportacion && cfg.aportacion.v)]]);

  // Categorías
  const cats = cfg.categorias || [];
  const porTipo = function (t) { return cats.filter(function (c) { return c.tipo === t; }); };
  const ing = huecos(porTipo('ingreso'), 3, 'categorías de ingreso');
  const men = huecos(porTipo('mensual'), 16, 'categorías de gasto mensual');
  const anu = huecos(porTipo('anual'), 4, 'gastos anuales');
  aj.getRange('F7:F9').setValues(ing.map(function (c) { return [c ? c.nombre : '']; }));
  aj.getRange('F10:F25').setValues(men.map(function (c) { return [c ? c.nombre : '']; }));
  aj.getRange('H10:H25').setValues(men.map(function (c) { return [c ? v(c.grupo) : '']; }));
  aj.getRange('F26:F29').setValues(anu.map(function (c) { return [c ? c.nombre : '']; }));

  // Presupuesto: ingresos previstos, límites mensuales e importes anuales
  const ip = cfg.ingresosPrevistos || {};
  pr.getRange('D10:D12').setValues([[v(ip.a)], [v(ip.v)], [v(ip.c)]]);
  escribir(pr.getRange('D17:D32'), men.map(function (c) { return [c ? v(c.presupuesto) : '']; }));
  escribir(pr.getRange('D37:D40'), anu.map(function (c) { return [c ? v(c.presupuesto) : '']; }));

  // Botes y carteras
  const todos = cfg.botes || [];
  const botes = huecos(todos.filter(function (b) { return b.tipo === 'bote'; }), 8, 'botes');
  const carteras = huecos(todos.filter(function (b) { return b.tipo === 'cartera'; }), 2, 'carteras');
  aj.getRange('F34:F41').setValues(botes.map(function (b) { return [b ? b.nombre : '']; }));
  aj.getRange('H34:H41').setValues(botes.map(function (b) { return [b ? nombre(b.titular) : '']; }));
  aj.getRange('F42:F43').setValues(carteras.map(function (b) { return [b ? b.nombre : '']; }));
  aj.getRange('H42:H43').setValues(carteras.map(function (b) { return [b ? nombre(b.titular) : '']; }));
  ah.getRange('D8:F15').setValues(botes.map(function (b) { return b ? [v(b.saldoInicial), v(b.objetivo), v(b.aportacionPrevista)] : ['', '', '']; }));
  ah.getRange('C20:C21').setValues(carteras.map(function (b) { return [b ? v(b.aportacionPrevista) : '']; }));

  // Cuentas
  const cuentas = huecos(cfg.cuentas || [], 6, 'cuentas');
  aj.getRange('F48:F53').setValues(cuentas.map(function (c) { return [c ? c.nombre : '']; }));
  aj.getRange('G48:G53').setValues(cuentas.map(function (c) { return [c ? nombre(c.titular) : '']; }));

  // Foto mensual de saldos: fila 27 = saldos iniciales (mes anterior al inicio), 36 filas
  const saldos = {};
  (d.saldos || []).forEach(function (s) { saldos[s.mes + '|' + s.clave] = Number(s.valor); });
  const val = function (mes, clave) { const x = saldos[mes + '|' + clave]; return x === undefined || isNaN(x) ? '' : x; };
  const primero = sumaMes(cfg.inicio, -1);
  const ultimo = sumaMes(primero, 35);
  const filasC = [], filasJ = [];
  for (let i = 0; i < 36; i++) {
    const mes = sumaMes(primero, i);
    filasC.push(cuentas.map(function (c) { return c ? val(mes, c.id) : ''; }));
    filasJ.push(carteras.map(function (c) { return c ? val(mes, c.id) : ''; }));
  }
  ah.getRange('C27:H62').setValues(filasC);
  ah.getRange('J27:K62').setValues(filasJ);
  if ((d.saldos || []).some(function (s) { return s.mes > ultimo; })) avisos.push('Hay saldos posteriores a ' + ultimo + ': la foto mensual del Excel no tiene más filas.');

  // Hipoteca: datos y cambios de tipo (columna G de la tabla)
  const h = cfg.hipoteca || {};
  ah.getRange('C66:C68').setValues([[v(h.capital)], [v(h.tipo)], [v(h.cuota)]]);
  const ultimaFila = ah.getLastRow();
  if (ultimaFila >= 71) {
    const meses = ah.getRange(71, 2, ultimaFila - 70, 1).getValues();
    let n = 0;
    while (n < meses.length && meses[n][0] !== '') n++;
    const cambios = h.cambios || {};
    const g = [];
    for (let i = 0; i < n; i++) {
      const c = cambios[sumaMes(cfg.inicio, i)];
      g.push([c !== undefined && c !== null && c !== '' ? Number(c) : (i === 0 ? '=$C$67' : '=G' + (70 + i))]);
    }
    if (n) ah.getRange(71, 7, n, 1).setValues(g);
  }

  // Movimientos (filas 4 en adelante, columnas A:H)
  const capacidad = mv.getMaxRows() - 3;
  const movs = d.movimientos || [];
  if (movs.length > capacidad) avisos.push('Hay ' + movs.length + ' movimientos y la pestaña solo tiene sitio para ' + capacidad + '.');
  const cat = function (id) { const c = cats.filter(function (x) { return x.id === id; })[0]; return c ? c.nombre : ''; };
  const bote = function (id) { const b = todos.filter(function (x) { return x.id === id; })[0]; return b ? b.nombre : ''; };
  const TIPO = { gasto: 'Gasto', ingreso: 'Ingreso', meta: 'Meta' };
  const filas = movs.slice(0, capacidad).map(function (m) {
    return [fecha(m.fecha), v(m.concepto), Number(m.importe), TIPO[m.tipo] || '', nombre(m.quien), cat(m.categoria), bote(m.bote), v(m.nota)];
  });
  while (filas.length < capacidad) filas.push(['', '', '', '', '', '', '', '']);
  mv.getRange(4, 1, capacidad, 8).setValues(filas);

  return avisos;
}

function estado_(estado, nMovs, avisos) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName('Sincronización');
  if (!s) {
    s = ss.insertSheet('Sincronización', ss.getSheets().length);
    s.getRange('A1').setValue('Conexión con la app FINANZAS VA').setFontWeight('bold').setFontSize(14);
    s.getRange('A2').setValue('Este libro es un espejo de la app: se apunta en la app y aquí se actualiza solo cada ' + CADA_MINUTOS + ' minutos. Menú FINANZAS VA → Actualizar ahora.');
    s.getRange('A4:A7').setValues([['Última actualización'], ['Estado'], ['Movimientos copiados'], ['Avisos']]).setFontWeight('bold');
    s.setColumnWidth(1, 190); s.setColumnWidth(2, 520);
  }
  s.getRange('B4:B7').setValues([[new Date()], [estado], [nMovs === null ? '' : nMovs], [avisos && avisos.length ? avisos.join('\n') : '—']]);
}
