# FINANZAS VA

App de finanzas de Alex y Vero, basada en el libro «Finanzas_Alex_Vero». Se instala en el móvil (Android) como una app y se sincroniza en tiempo real entre los dos.

- **Frontend:** React + Vite, PWA instalable, diseño liquid glass.
- **Datos y cuentas:** Supabase (Postgres + Auth + Realtime). Solo los emails de la tabla `miembros` pueden ver o cambiar datos.
- **Publicación:** GitHub Pages, con el workflow `.github/workflows/deploy.yml`.

## Funciones (las mismas que el Excel)
- **Inicio:** ingresos, gastos, ahorro total, metas y ahorro libre del mes, con vista Conjunto / Alex / Vero; categorías frente al presupuesto; cuenta común y reparto; gráfico de 12 meses; botes.
- **Movimientos:** gasto, ingreso o meta, con quién, categoría y bote; búsqueda y filtros.
- **Presupuesto:** ingresos previstos frente a reales, límites mensuales, gastos anuales y plan mensual.
- **Ahorro:** botes, carteras de inversión, foto mensual de saldos e hipoteca (tabla de amortización con cambios de tipo).
- **Ajustes:** nombres, reparto, aportaciones, categorías, botes, cuentas; exportar a CSV.

## Desarrollo
```bash
npm install
npm run dev        # sin variables de Supabase arranca en modo demo (datos en el navegador)
```

## Base de datos
1. Ejecuta `supabase/schema.sql` en el SQL Editor de Supabase.
2. `node scripts/seed.mjs email1 email2` genera `supabase/seed.local.sql` (no se sube a GitHub) con la configuración del Excel; ejecútalo también.
3. La URL del proyecto y la clave pública (anon) están en `.env.production`. Esa clave es pública por diseño: lo que protege los datos son las reglas de seguridad (RLS) de `supabase/schema.sql`.
