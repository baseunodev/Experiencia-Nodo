# Experiencia NODO — Web + Ticketera propia (MVP v1.0)

Next.js 16 (App Router) · TypeScript estricto · Tailwind 4 · Supabase (PostgreSQL + RPC PL/pgSQL) · Vercel.

## Estado por fases
- **Fase 1 (lista, v4 "tiquetera"):** esquema + RPCs atómicas, seed de prueba, Home con fotos + menús desplegables + Ecosistema, `/eventos`, `/eventos/[slug]`, `/eventos/[slug]/entradas` (lotes en página aparte), `/galeria`, `/ayuda`, `/mis-accesos` (vista previa).
- **Fase 2 (lista):** reserva de stock 10 min, checkout `/checkout/[token]` (datos por acceso + pago simulado), Pase Digital `/acceso/[token]` (QR por persona, código ND-XXXX, descarga PNG) y `/mis-accesos` (email + nombre, provisorio hasta tener mails). **Sin DNI:** cada acceso lleva nombre obligatorio (migración 0005). Sin base (modo demo) el flujo funciona con tokens firmados y Mis accesos busca en el dispositivo.
- **Fase 3:** sesiones por rol, `/admin`, `/checkin`.

## Correr local
```bash
cp .env.example .env.local   # completar DATABASE_URL
npm install
npm run db:setup             # migraciones + seed de prueba
npm run dev                  # http://localhost:3000
```

## Supabase
1. Crear proyecto (región São Paulo).
2. Project Settings → Database → Connection string → **Transaction pooler** (puerto 6543) → pegar en `DATABASE_URL`.
3. `npm run db:setup` (o pegar `supabase/migrations/*.sql` y `supabase/seed.sql` en el SQL Editor, en orden).

**Decisión técnica:** el servidor habla directo con Postgres (driver `postgres`) en vez de `supabase-js` + service role. Es igual de seguro (sólo servidor, RLS activo en todas las tablas, ninguna RPC expuesta a `anon`), permite transacciones reales y se puede probar con un Postgres local.

## Vercel
**Preview sin base (modo demo):** importar el repo y desplegar sin variables. Si falta `DATABASE_URL`, la web usa los datos de prueba de `src/lib/demo.ts` (mismo contenido que el seed) y el formulario "Avisame" no guarda nada.

**Con base:** cargar las variables de `.env.example` y desplegar. Build: `npm run build`.

## Fotos
`public/fotos/` son fotos libres de Unsplash tratadas en negro/dorado, **de referencia**. Se reemplazan por material propio. `hero-piramide*.jpg` es un render conceptual de escenografía, no una decisión de producción.

## Datos de prueba
Todo lo del seed es **referencial**: fecha (+45 días), venue “Circuito Mola (Ref.)” oculto, aforo 500, precios $12.000 / $16.000 / $28.000, costos. Se edita desde `/admin` (Fase 3).

## Marca
Los isotipos viven sólo en `src/components/brand/BrandMarks.tsx`. Al aprobarse los vectoriales definitivos se reemplaza ese archivo y nada más.
