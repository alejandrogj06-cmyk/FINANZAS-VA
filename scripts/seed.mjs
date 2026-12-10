// Genera supabase/seed.local.sql con la configuración inicial importada del Excel.
// Uso: node scripts/seed.mjs email_persona1 email_persona2
import { writeFileSync } from 'node:fs'
import { DEFAULT_CONFIG } from '../src/lib/defaults.js'
import { SEED } from '../src/seed.local.js'

const [ea, ev] = process.argv.slice(2).map((e) => e?.toLowerCase())
if (!ea || !ev) { console.error('Uso: node scripts/seed.mjs email_persona1 email_persona2'); process.exit(1) }
const cfg = structuredClone(DEFAULT_CONFIG)
Object.assign(cfg, { reparto: SEED.reparto, aportacion: SEED.aportacion, ingresosPrevistos: SEED.ingresosPrevistos, hipoteca: SEED.hipoteca, usuarios: { [ea]: 'a', [ev]: 'v' } })
cfg.categorias.forEach((c) => { if (SEED.presupuestos[c.id] != null) c.presupuesto = SEED.presupuestos[c.id] })
cfg.botes.forEach((b) => Object.assign(b, SEED.botes[b.id] || {}))
const q = (s) => `'${String(s).replace(/'/g, "''")}'`
const sql = `insert into public.miembros (email) values (${q(ea)}), (${q(ev)}) on conflict do nothing;
insert into public.config (id, data) values (1, ${q(JSON.stringify(cfg))}::jsonb)
  on conflict (id) do update set data = excluded.data, updated_at = now();
`
writeFileSync(new URL('../supabase/seed.local.sql', import.meta.url), sql)
console.log('supabase/seed.local.sql generado')
