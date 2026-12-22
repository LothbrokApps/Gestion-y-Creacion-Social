# Entregables E–K — Arquitectura Definitiva 100% Gratuita, Datos, Seguridad, Plan y Costos
**Proyecto:** UNIFREIRE AI SOCIAL PUBLISHER (SaaS Multi-Tenant)  
**Repositorio GitHub objetivo:** `Gestion-y-Creacion-Social`  
**Proyecto Vercel objetivo:** `plataformapostal`  
**Principio financiero y legal aplicado:** **100% repositorios, motores y APIs gratuitas (`$0` en licencias de software, `$0` en agregadores sociales, `$0` en plugins comerciales).**

---

## ENTREGABLE E — Arquitectura Definitiva (100% Open-Source Permisiva y Gratuita)

Reconstruimos la arquitectura para garantizar que **cada repositorio y motor elegido sea 100% gratuito y legalmente apto para SaaS comercial**, sustituyendo todo componente con licencia restrictiva o paywall.

| Capa | Candidata original | Decisión definitiva (100% Gratuita) | Licencia | Justificación técnica |
|---|---|---|---|---|
| **Monorepo** | — | **Turborepo + pnpm** (`apps/web`, `apps/api`, `apps/workers`, `packages/*`) | MIT | Contratos Zod y tipos compartidos entre UI, API y workers. |
| **Frontend (`plataformapostal` en Vercel)** | Next.js, React, TS, Tailwind, shadcn/ui, TanStack Query, Zod | **Next.js App Router + React 19 + TS strict + Tailwind + shadcn/ui + TanStack Query + Zod + Schedule-X Core (o FullCalendar Core)** | MIT | Despliegue cloud inmediato en Vercel; calendario estrictamente en versión **Core MIT** (cero plugins Premium). |
| **Autenticación y Multi-Tenant** | Supabase Auth | **Better Auth** (+ plugin oficial `organization` + RBAC) sobre PostgreSQL | **MIT** | **Mejora crítica gratuita:** a diferencia de servicios gestionados que cobran por MAU o limitan organizaciones, Better Auth es **100% MIT, gratuito e ilimitado**, corre dentro de nuestro propio backend y soporta organizaciones, invitaciones y roles nativamente. |
| **Backend + Workers** | NestJS + Workers | **API Modular (Fastify/NestJS) + Workers independientes en Docker** | MIT | Separar el frontend web (Vercel) de workers persistentes (Docker) evita timeouts serverless en BullMQ, FFmpeg, Docling y polling de Meta/TikTok. |
| **Base de Datos y RAG** | PostgreSQL, RLS, `pgvector` | **PostgreSQL 16+ + `pgvector` + `tsvector` (búsqueda híbrida) + Drizzle ORM** | PostgreSQL / Apache-2.0 | RLS nativo aísla tanto filas relacionales como vectores de embeddings por `organization_id`. |
| **Colas, Programación y Caché** | Redis + BullMQ | **Valkey 9.x + BullMQ** | **BSD-3-Clause / MIT** | **Valkey** es el fork 100% open-source de Redis (sin licencia restrictiva RSALv2/SSPL), compatible al 100% con BullMQ. |
| **Motor de 12 Agentes IA** | LangGraph + Proveedores intercambiables | **`@langchain/langgraph` (TS) + Vercel AI SDK (`AIProvider`) + Ollama (modelos open-weights `$0/token`) + Free Tiers Cloud (Google Gemini Free / Groq Free / OpenRouter `:free`)** | MIT / Apache-2.0 | **Cero lock-in y `$0` en licencias.** Permite operar gratis con Gemini Free Tier / Groq Free en piloto o con modelos open-weights (`Qwen`, `Gemma`, `Llama`, `nomic-embed-text`) en Ollama sin pagar por token. |
| **Ingesta Documental (Knowledge Engine)** | PDF/Word/Excel/Img/Video | **Docling (PDF/DOCX/XLSX) + Tesseract OCR (imágenes) + Faster-Whisper (audio/video)** | MIT / Apache-2.0 | Extracción estructurada de tablas y transcripción 100% gratuita y local/self-hosted. |
| **Estudio Creativo 2D y Video** | Fabric.js, Uppy, TUS, FFmpeg, Remotion | **Fabric.js v7 (2D) + Sharp (conversión/optimización) + Uppy + TUS + FFmpeg (CLI aislado) + Motion Canvas (video programático)** | MIT / Apache-2.0 / LGPL-CLI | **Sustitución clave:** se elimina **Remotion** (licencia paga `$100+/mes`) y se adopta **Motion Canvas (MIT, `$0`) + FFmpeg (`$0`)** para animaciones, Reels y videos cortos. |
| **Almacenamiento Multimedia** | Cloudflare R2 | **Cloudflare R2 Free Tier (10 GB, `$0` egress)** y/o **SeaweedFS (S3 self-hosted, Apache-2.0)** | Apache-2.0 | Interfaz S3 estándar: arranca en R2 Free Tier (`$0`) y puede moverse a SeaweedFS self-hosted sin cambiar código. |
| **Publicación Social** | Meta / IG / TikTok / Proveedores externos | **Adaptadores propios 100% directos sobre APIs Oficiales (`$0`)** | Código propio | Eliminados todos los agregadores pagos (Ayrshare, Outstand, Upload-Post, Late). |
| **Observabilidad** | OpenTelemetry, Sentry, Logs | **Pino (logs JSON) + OpenTelemetry JS + Grafana / Loki / Prometheus (o GlitchTip MIT)** | MIT / Apache-2.0 | Reemplaza Sentry SaaS pago por stack de observabilidad 100% gratuito y abierto. |

---

## ENTREGABLE F — Diagrama de Datos (ERD) y Estrategia Multi-Tenant

Todas las tablas de negocio incluyen **`organization_id UUID NOT NULL`**, claves foráneas estrictas, índices compuestos iniciando por `organization_id` y **Row Level Security (RLS)** obligatorio en PostgreSQL.

```mermaid
erDiagram
    organizations ||--o{ organization_members : has
    organizations ||--o{ brands : owns
    organizations ||--o{ subscriptions : has
    organizations ||--o{ usage_records : tracks
    organizations ||--o{ audit_logs : records
    roles ||--o{ organization_members : assigned_to
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : mapped_in

    brands ||--o{ social_accounts : manages
    brands ||--o{ knowledge_sources : owns
    brands ||--o{ campaigns : runs
    brands ||--o{ approval_policies : enforces
    brands ||--o{ automation_rules : configures
    brands ||--o{ media_assets : stores

    social_accounts ||--|| social_connections : links
    social_connections ||--|| oauth_credentials : encrypts

    knowledge_sources ||--o{ knowledge_documents : ingests
    knowledge_documents ||--o{ knowledge_facts : extracts_with_embeddings

    campaigns ||--o{ content_ideas : generates
    campaigns ||--o{ content_items : contains
    content_items ||--o{ content_versions : versions
    content_items ||--o{ approval_events : audited_by
    content_items ||--o{ publishing_jobs : schedules

    publishing_jobs ||--o{ publishing_attempts : retries
    publishing_jobs ||--o| external_publications : produces
    external_publications ||--o{ analytics_snapshots : measures
```

### Reglas No Negociables del Modelo de Datos
1. **RLS estricto por transacción:** Cada request ejecuta `SET LOCAL app.organization_id = '<uuid>';` usando un rol PostgreSQL sin `BYPASSRLS`.
2. **Invalidación automática de aprobaciones:** `approval_events` guarda `content_version_id` y `content_hash` (SHA-256 del copy + assets + red destino). Cualquier edición posterior invalida la aprobación previa y regresa `content_items.internal_status` a `pending_verification`.
3. **Trazabilidad factual (UNIFREIRE Brand Knowledge Engine):** `knowledge_facts` registra `fact_type` (`documented_fact`, `source_claim`, `inference`, `creative_proposal`, `unavailable`), `verification_status` (`pending`, `approved`, `deprecated`, `expired`), `valid_from`, `valid_until`, `owner_user_id`, `usage_permissions`, `restrictions`, `embedding vector(...)` y `tsv tsvector`.
4. **Idempotencia y doble estado:** `publishing_jobs` usa `idempotency_key UNIQUE` y separa `internal_status` (`draft`, `pending_verification`, `pending_approval`, `approved`, `scheduled`, `queued`, `publishing`, `submitted`, `published`, `failed`, `cancelled`, `expired`) del `external_status` real en `external_publications`.

---

## ENTREGABLE G — Diagrama de Servicios y Flujo de los 12 Agentes IA

```mermaid
flowchart LR
    subgraph Client["Navegador Web (Responsive)"]
        UI["Next.js + Fabric.js Studio + Uppy/TUS"]
    end

    subgraph Vercel["Vercel (plataformapostal)"]
        WEB["Next.js App Router + Better Auth"]
    end

    subgraph Workers["Backend y Workers 100% Open-Source (Docker)"]
        API["API REST + RBAC + Webhooks Firmados"]
        AI["Motor 12 Agentes (LangGraph + AI SDK)"]
        INGEST["Worker Ingesta (Docling + Whisper + Tesseract)"]
        PUB["Worker Publicación (BullMQ + Adaptadores Oficiales)"]
        MEDIA["Worker Multimedia (FFmpeg + Sharp + Motion Canvas)"]
        SYNC["Worker Insights & Token Refresh"]
    end

    subgraph Data["Datos, Storage y Observabilidad ($0 Licencia)"]
        PG[("PostgreSQL + pgvector + RLS")]
        VK[("Valkey (BSD-3)")]
        S3[("Cloudflare R2 Free / SeaweedFS")]
        OBS["Pino + OpenTelemetry + Grafana/Loki"]
    end

    subgraph External["APIs Oficiales Gratuitas ($0) y LLMs"]
        META["Meta Graph & IG Platform API ($0)"]
        TT["TikTok Content Posting & Display API ($0)"]
        LLM["Ollama (Open-Weights $0) / Gemini & Groq Free Tiers"]
    end

    UI --> WEB
    UI -- "Upload directo TUS / Presigned" --> S3
    WEB --> API
    API --> PG
    API --> VK
    API --> OBS
    VK --> AI
    VK --> INGEST
    VK --> PUB
    VK --> MEDIA
    VK --> SYNC
    AI --> PG
    AI --> LLM
    INGEST --> S3
    INGEST --> PG
    MEDIA --> S3
    PUB --> META
    PUB --> TT
    META -- "Webhooks HMAC" --> API
    TT -- "Webhooks HMAC" --> API
```

### Flujo Controlado de los 12 Agentes

```mermaid
flowchart TD
    A["1. Investigador"] --> B["2. Marca (RAG + Lineamientos)"]
    B --> C["3. Estratega (Campaña + Calendario)"]
    C --> D["4. Copywriter"]
    C --> E["5. Creativo (Carrusel / Guion)"]
    E --> F["6. Productor (Fabric.js / Motion Canvas / FFmpeg)"]
    D --> G["7. Verificador (Cruza afirmaciones vs knowledge_facts)"]
    F --> G
    G -- "Sin evidencia o dato vencido" --> H["Bloqueo: Pendiente de validación"]
    G -- "Verificado" --> I["8. Editor (Ortografía y tono)"]
    I --> J["9. Plataforma (Specs FB / IG / TikTok)"]
    J --> K["12. Supervisor (PolicyEngine determinista en código)"]
    K -- "Aprobación obligatoria" --> L["Centro de Aprobación (HITL)"]
    K -- "Regla de autonomía 9/9 cumplida" --> M["10. Programador (BullMQ)"]
    L -- "Aprobado por humano" --> M
    M --> N["Publicación Real vía API Oficial"]
    N --> O["11. Analista (Métricas oficiales -> Estratega)"]
```

---

## ENTREGABLE H — Diseño de Seguridad (100% Herramientas Gratuitas)

- **Aislamiento Multi-Tenant:** RLS obligatorio en PostgreSQL + validación de `organization_id` en backend + prefijos aislados en storage (`orgs/{org_id}/brands/{brand_id}/...`) + URLs prefirmadas temporales (≤15 min).
- **Cifrado de Tokens OAuth:** AES-256-GCM con llave maestra en variables de entorno seguras / gestor de secretos y IV único por registro. Cero tokens en frontend o logs.
- **OAuth y Webhooks:** `state` firmado (anti-CSRF), PKCE `S256`, verificación de firma HMAC (`X-Hub-Signature-256` en Meta y firma TikTok), protección anti-replay y revocación remota al desconectar.
- **Defensa OWASP:** CSP estricto, sanitización HTML/Markdown (anti-XSS), consultas parametrizadas Drizzle (anti-SQLi), bloqueo de IPs privadas RFC1918 en ingesta de URLs (anti-SSRF), validación de *magic bytes* en archivos subidos y rate limiting por IP y por `organization_id` en Valkey.
- **Auditoría inmutable:** `audit_logs` *append-only* para toda acción humana y automatizada + backups automáticos diarios (`pg_dump` / PITR) con plan de restauración verificable.

---

## ENTREGABLE I — Modelo Multi-Tenant y Autonomía Mixta

- **Jerarquía:** `Organization` → `Brand` → `SocialAccount` + `KnowledgeBase`, `MediaLibrary`, `Campaigns` y `Calendars` totalmente independientes.
- **Modos configurables** por Organización, Marca, Red, Cuenta, Categoría, Campaña y Tipo de contenido: `manual_always`, `auto_allowed_categories`, `mixed`.
- **Bloqueo seguro por defecto:** Comunicados oficiales, precios, promociones, admisiones, fechas críticas, certificaciones y testimonios exigen **aprobación humana obligatoria** por defecto (editable solo por admin con registro en `audit_logs`).
- **9/9 validaciones deterministas para publicación automática:** fuente válida, vigencia activa, formato multimedia validado, cero datos sin verificar, horario permitido, frecuencia permitida, cuenta autorizada, cero duplicados y política editorial satisfecha.

---

## ENTREGABLE J — Plan de Construcción por Fases

| Fase | Nombre | Alcance principal | Criterio de aceptación (DoD) |
|---|---|---|---|
| **Fase 0** | **Arquitectura y Trámites** (Actual) | Entregables A–K (100% gratuitos) + aprobación + creación de repo GitHub (`Gestion-y-Creacion-Social`) y proyecto Vercel (`plataformapostal`) + solicitud gratuita de Meta App Review y TikTok Audit. | Aprobación explícita de arquitectura. |
| **Fase 1** | **Fundación SaaS Multi-Tenant** | Monorepo, Drizzle + PostgreSQL + RLS + `pgvector`, **Better Auth** (organizaciones + RBAC), `audit_logs`, Dashboard de 13 módulos, CI con pruebas de aislamiento cross-tenant y despliegue inicial en Vercel (`plataformapostal`). | 0 fugas cross-tenant en tests automatizados; build y deploy verificados. |
| **Fase 2** | **UNIFREIRE Brand Knowledge Engine** | Uppy/TUS → R2/SeaweedFS, workers **Docling + Faster-Whisper + Tesseract**, vigencias, estados de verificación, búsqueda híbrida (`pgvector` + `tsvector`), trazabilidad por hecho. | RAG aislado por organización/marca; bloqueo de hechos vencidos/no aprobados probado. |
| **Fase 3** | **Centro de Aprobación, Calendario y Autonomía** | Bandeja editorial (filtros, previews por red, diff de versiones, comentarios, aprobar/rechazar/cambios/reprogramar), invalidación automática al editar, **Schedule-X Core (MIT)** y `PolicyEngine`. | Imposible eludir aprobación obligatoria; invalidación automática verificada. |
| **Fase 4** | **Motor de 12 Agentes IA** | `AIProvider` sobre Vercel AI SDK (**Ollama + Gemini/Groq Free Tiers**), grafo `@langchain/langgraph` con checkpointer PostgreSQL, Verificador factual contra `knowledge_facts`. | 0 afirmaciones inventadas aprobadas; fuentes trazables en pruebas. |
| **Fase 5** | **Motor de Publicación Social y Colas** | Adaptadores directos gratuitos (Facebook, Instagram, TikTok), cifrado AES-256-GCM, **Valkey + BullMQ** (idempotencia, backoff, DLQ, reconciliación, webhooks firmados). | OAuth, revocación, publicación real en cuentas de prueba e idempotencia probadas. |
| **Fase 6** | **Estudio Creativo (2D + Video)** | Editor 2D **Fabric.js v7** (plantillas JSON, textos, logos, colores, carruseles, versiones, exportación PNG/JPG vía **Sharp**) + **FFmpeg** + **Motion Canvas (MIT)** para Reels/TikTok. | Piezas exportadas cumplen specs reales de Meta y TikTok; permisos aislados. |
| **Fase 7** | **Analítica Real, Hardening y Go-Live UNIFREIRE** | Sync de métricas oficiales (Meta Media Views, IG Insights + Webhook Stories 24h, TikTok Display API), etiquetado Oficial/Calculado/No disponible, seguridad, docs R–X y piloto UNIFREIRE. | Matriz de aceptación 10/10 aprobada. |

---

## ENTREGABLE K — Estimación de Costos (Transparencia Total: `$0` en Software vs. Infraestructura Cloud)

En cumplimiento de la Sección 18 (no ocultar limitaciones ni costos reales), separamos claramente el **costo de software/motores (`$0` siempre)** del **costo de infraestructura de servidores (hosting)** cuando el SaaS crece:

| Rubro | Piloto UNIFREIRE (Modo `$0` — Free Tiers / Self-Hosted) | Crecimiento Comercial (25 orgs / ~75 marcas) | Escala Comercial (100 orgs / ~300 marcas) |
|---|---|---|---|
| **Licencias de Repositorios y Motores (Todo el stack)** | **`$0`** | **`$0`** | **`$0`** |
| **APIs de Publicación Social (Meta + IG + TikTok)** | **`$0`** | **`$0`** | **`$0`** |
| **Auth Multi-Tenant (Better Auth MIT)** | **`$0`** | **`$0`** | **`$0`** |
| **IA / LLMs y Embeddings** | **`$0`** (Gemini Free Tier / Groq Free / Ollama local) | **`$0 – $60`** (Ollama en VPS GPU/CPU o cuotas API) | **`$100 – $300`** (GPU dedicada para Ollama/vLLM o APIs) |
| **Frontend Web (`plataformapostal`)** | **`$0`** (Vercel Hobby para dev/piloto no comercial*) | `$20` (Vercel Pro) o **`$0` extra** (self-hosted en el mismo VPS Docker) | `$20 – $60` (Vercel Pro) o incluido en clúster Docker |
| **PostgreSQL + pgvector + Valkey + Workers + SeaweedFS** | **`$0`** (Supabase/Neon Free + R2 Free 10 GB + servidor local/Oracle Free Tier) | `$25 – $60` (1–2 VPS Linux dedicados con Docker: Postgres + Valkey + Workers + SeaweedFS + Grafana) | `$120 – $280` (Clúster VPS / Cloud dedicado con réplica + PITR + Workers escalados) |
| **TOTAL SOFTWARE Y LICENCIAS** | **`$0 / mes`** | **`$0 / mes`** | **`$0 / mes`** |
| **TOTAL INFRAESTRUCTURA (HOSTING)** | **`$0 / mes`** (piloto / dev) | **`$45 – $140 / mes`** (`~$2–$5 / org`) | **`$240 – $640 / mes`** (`~$2.40–$6.40 / org`) |

> [!NOTE]
> **Nota honesta sobre Vercel Hobby (`plataformapostal`):** El plan gratuito **Vercel Hobby (`$0`)** es ideal para desarrollo, staging y validación técnica, pero los términos de Vercel restringen el plan Hobby a uso no comercial. En el momento en que UNIFREIRE AI Social Publisher se comercialice cobrando suscripciones SaaS, se debe activar **Vercel Pro (`$20/mes`)** o desplegar el mismo contenedor Next.js en Docker propio (`$0` de licencia).

---

## Confirmación para Iniciar Fase 1

Todos los entregables **A–K** han sido recreados bajo el estándar **100% gratuito en repositorios, motores y APIs (`$0` en licencias)**. Confírmame por favor:

1. **¿Apruebas esta arquitectura definitiva 100% gratuita?**
2. **¿Procedemos ahora con la Fase 1:** crear el repositorio en GitHub **`Gestion-y-Creacion-Social`**, inicializar el monorepo + fundación multi-tenant (Next.js + Better Auth + Drizzle/PostgreSQL RLS + Dashboard de 13 módulos + pruebas de aislamiento) y desplegar el proyecto en Vercel **`plataformapostal`**?
