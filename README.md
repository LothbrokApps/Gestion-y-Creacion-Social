# UNIFREIRE AI SOCIAL PUBLISHER

Plataforma SaaS multi-tenant (100% open-source, `$0` en licencias de software y motores) para marketing digital, conocimiento institucional verificable, estudio creativo 2D y exportación/publicación en redes sociales (**Facebook, Instagram y TikTok**).

## Principios y Modo Actual (`$0` Personal / Exportación Manual)

- **100% Open-Source Permisivo:** Next.js, React, TypeScript, Tailwind CSS, Drizzle ORM, PostgreSQL + `pgvector` + RLS, Fabric.js, JSZip, Vitest (cero dependencias AGPL-3.0, n8n SUL, Remotion pago o agregadores pagos).
- **Modo Personal sin gastos (`$0`):** Genera, verifica contra el Centro de Conocimiento, diseña en el Estudio Creativo 2D (Fabric.js) y descarga un **paquete `.zip` listo para publicar independientemente** en Facebook, Instagram o TikTok.
- **Puente Legal de Navegador para Envato / Magnific:** Abre Envato Elements o Magnific AI en tu propia sesión de navegador sin guardar contraseñas ni hacer scraping, con importación directa al Estudio Creativo y etiquetado de origen.
- **Arquitectura Multi-Tenant y Adaptadores Listos:** Incluye esquema Drizzle de 26 entidades (`src/db/schema.ts`), migración SQL con políticas RLS (`src/db/migrations/0001_initial_multi_tenant_rls.sql`) e interfaz `SocialProvider` (`src/lib/social/types.ts`) lista para conectar APIs oficiales gratuitas de Meta y TikTok cuando se decida escalar.

## Documentación de Ingeniería (Fase 0)

- `docs/01_auditoria_repositorios_y_licencias.md`
- `docs/02_apis_sociales_y_proveedores.md`
- `docs/03_arquitectura_seguridad_y_plan.md`

## Comandos

```bash
npm install
npm test        # Pruebas automatizadas de aislamiento multi-tenant, PolicyEngine, RAG y specs
npm run build   # Compilación de producción Next.js
npm run dev     # Servidor local de desarrollo
```
