# Entregables A y B — Auditoría de Repositorios y Matriz de Licencias (Edición 100% Gratuita)
**Proyecto:** UNIFREIRE AI SOCIAL PUBLISHER (SaaS Multi-Tenant)  
**Regla de oro aplicada:** **100% repositorios y motores gratuitos (`$0` en licencias de software, `$0` en agregadores pagos, `$0` en plugins Premium)** con licencias permisivas compatibles con SaaS comercial cerrado (`MIT`, `Apache-2.0`, `BSD-3-Clause`, `PostgreSQL License`, o `LGPL` aislado por CLI).  
**Fecha de auditoría:** 22 de diciembre de 2026 (datos verificados en vivo vía GitHub API).

> [!IMPORTANT]
> **Por qué descartamos licencias engañosas aunque parezcan "gratis":**
> - **AGPL-3.0** (`trypost`, `brightbean-studio`, `mixpost`, `postiz-app`): gratis solo si abres todo el código fuente de tu SaaS a tus clientes (Sección 13). **Descartados como base.**
> - **n8n (SUL)** y **Remotion (Company License)**: exigen licencias pagas al operar como SaaS comercial. **Sustituidos al 100% por motores gratuitos permisivos** (`BullMQ + Valkey` y `FFmpeg + Motion Canvas MIT`).
> - **FullCalendar Premium / Schedule-X Premium / Sentry SaaS / Redis RSALv2**: reemplazados estrictamente por sus núcleos **MIT** y motores abiertos **Valkey (BSD-3)**, **OpenTelemetry (Apache-2.0)** y **Pino (MIT)**.

---

## Clasificación Ejecutiva (A–E) bajo Regla 100% Gratuita

| Categoría | Significado | Repositorios y motores clasificados |
|---|---|---|
| **A. Reutilizable directamente (`$0` + permisivo)** | Licencia permisiva (`MIT`, `Apache-2.0`, `BSD-3`, `PostgreSQL`), activo, `$0` en SaaS comercial. | `pgvector`, `transloadit/uppy`, `tus-js-client`, `fabric.js`, `fullcalendar` (solo Core MIT), `schedule-x` (solo Core MIT), `react-big-calendar` (MIT), `langgraph` (MIT), `vercel/ai` (Apache-2.0), `bullmq` (MIT), `valkey` (BSD-3), `better-auth` (MIT), `drizzle-orm` (Apache-2.0), `docling` (MIT), `faster-whisper` (MIT), `sharp` (Apache-2.0), `motion-canvas` (MIT), `ollama` (MIT), `seaweedfs` (Apache-2.0), `pino` (MIT), `opentelemetry-js` (Apache-2.0) |
| **B. Reutilizable aislado (`$0`)** | Gratuito pero requiere ejecutarse como binario/proceso aislado por licencia copyleft. | `FFmpeg` (CLI aislado en contenedor Docker) |
| **C. Referencia arquitectónica únicamente** | Estudiar patrones, **NO copiar código** por AGPL-3.0, stack distinto o diseño local-first. | `trypostit/trypost`, `brightbeanxyz/brightbean-studio`, `inovector/mixpost`, `gitroomhq/postiz-app`, `DeliciousHouse/aries-app`, `pendpost/pendpost` |
| **D. Solo uso interno ops (prohibido en producto)** | Licencia comercial/fair-code impide uso gratuito dentro del SaaS. | `n8n-io/n8n` (SUL), `remotion-dev/remotion` (Company License) |
| **E. No recomendable** | Inmaduro, sin releases o sin rigor SaaS. | `nexusrun/flixty` |

---

## ENTREGABLE A — Fichas Obligatorias de Auditoría

### Grupo 1: Plataformas de Publicación Social (Repositorios 1 al 6)

#### 1. TryPost (`trypostit/trypost`) — Clasificación: **C (Referencia arquitectónica)**
- **URL:** https://github.com/trypostit/trypost | **Propietario:** `trypostit`
- **Lenguaje / Framework:** PHP / Laravel + Vue.js | **Licencia exacta:** `AGPL-3.0`
- **Última actualización:** `2026-12-22` | **Último release:** `v2.1.1` (2026-12-21) | **Actividad:** Muy alta | **Issues:** 85 (1,728★ / 375 forks)
- **Dependencias / Arquitectura:** Monolito Laravel + colas + REST API + servidor MCP para agentes IA.
- **Funcionalidades reales:** Compositor, calendario multi-red, programación vía API/MCP (FB, IG, TikTok, LinkedIn, X, YouTube, Threads, Bluesky, Mastodon).
- **No verificadas / Limitaciones:** Sin RAG institucional, sin verificador factual, sin estudio creativo 2D/video, sin RLS PostgreSQL SaaS.
- **Riesgos / Licencias:** AGPL-3.0 obliga a abrir código del SaaS si se modifica. Stack PHP ajeno a TypeScript/Next.js.
- **Costo / Complejidad:** `$0` licencia si abres código; prohibido para SaaS propietario. Adaptación: Alta.
- **Reutilizable / Reescribir:** Solo referencia de contratos MCP y UX de calendario; reescribir adaptadores en TypeScript.
- **Recomendación final:** **No adoptar como código base.**

#### 2. Aries AI (`DeliciousHouse/aries-app`) — Clasificación: **C (Referencia arquitectónica)**
- **URL:** https://github.com/DeliciousHouse/aries-app | **Propietario:** `DeliciousHouse`
- **Lenguaje / Framework:** TypeScript / Next.js 16 + React 19 | **Licencia exacta:** `Apache-2.0` (`$0`)
- **Última actualización:** `2026-12-19` | **Último release:** Ninguno | **Actividad:** Temprana | **Issues:** 43 (6★ / 2 forks)
- **Arquitectura / Funcionalidades reales:** Flujo semanal de generación, revisión/aprobación y publicación delegando tareas largas a motor externo ("Hermes").
- **Limitaciones / Riesgos:** Sin releases estables, 6 estrellas, 43 issues abiertos, sin multi-tenancy RLS ni RAG.
- **Recomendación final:** **Referencia útil** por licencia Apache-2.0 y stack Next.js, pero demasiado verde para ser base de producción.

#### 3. BrightBean Studio (`brightbeanxyz/brightbean-studio`) — Clasificación: **C (Referencia arquitectónica)**
- **URL:** https://github.com/brightbeanxyz/brightbean-studio | **Propietario:** `brightbeanxyz`
- **Lenguaje / Framework:** Python / Django 5.x + HTMX + Tailwind | **Licencia exacta:** `AGPL-3.0`
- **Última actualización:** `2026-12-17` | **Último release:** Ninguno | **Actividad:** Alta | **Issues:** 67 (2,750★ / 625 forks)
- **Funcionalidades reales:** Multi-workspace para agencias, compositor, aprobaciones y calendario para 10+ plataformas (incluye FB, IG, TikTok).
- **Limitaciones / Riesgos:** Bloqueo legal AGPL-3.0; HTMX no soporta editor canvas interactivo avanzado; sin motor multi-agente IA.
- **Recomendación final:** **Solo referencia funcional de aprobaciones y validadores por red.**

#### 4. Flixty (`nexusrun/flixty`) — Clasificación: **E (No recomendable)**
- **URL:** https://github.com/nexusrun/flixty | **Propietario:** `nexusrun`
- **Lenguaje / Framework:** HTML / Node.js (Express) | **Licencia exacta:** `MIT` (`$0`)
- **Última actualización:** `2026-09-24` | **Último release:** Ninguno | **Actividad:** Baja/estancada | **Issues:** 0 (23★ / 3 forks)
- **Limitaciones / Riesgos:** Cron en memoria no tolerante a fallos, acoplado a Anthropic Claude, sin RLS, sin colas distribuidas ni tests.
- **Recomendación final:** **Descartar (E).**

#### 5. Mixpost (`inovector/mixpost`) — Clasificación: **C (Referencia arquitectónica)**
- **URL:** https://github.com/inovector/mixpost | **Propietario:** `inovector`
- **Lenguaje / Framework:** PHP + Vue / Laravel | **Licencia exacta:** `AGPL-3.0` (Lite); **Pro/Enterprise son pagos**.
- **Última actualización:** `2026-12-18` | **Último release:** `3.0.1` (2026-12-18) | **Actividad:** Muy alta | **Issues:** 32 (4,064★ / 626 forks)
- **Limitaciones críticas:** La versión gratuita (Lite) **NO incluye Instagram, ni TikTok, ni aprobaciones, ni IA, ni workspaces de equipo** (todos son pagos en Pro).
- **Recomendación final:** **Descartar como código base** (viola la regla 100% gratuita y usa AGPL-3.0).

#### 6. PendPost (`pendpost/pendpost`) — Clasificación: **C (Referencia arquitectónica)**
- **URL:** https://github.com/pendpost/pendpost | **Propietario:** `pendpost`
- **Lenguaje / Framework:** JavaScript / Node 22+ local-first + MCP | **Licencia exacta:** `MIT` (`$0`)
- **Última actualización:** `2026-12-20` | **Último release:** `v2.16.1` (2026-12-13) | **Actividad:** Alta | **Issues:** 0 (40★ / 17 forks)
- **Funcionalidades reales:** Flujo estricto *Human-in-the-Loop* (el agente redacta, el humano aprueba, luego se publica) + servidor MCP.
- **Limitaciones:** Diseñado como herramienta local individual (`127.0.0.1:8090`), no SaaS multi-tenant en la nube.
- **Recomendación final:** **Referencia clave para la UX del Centro de Aprobación.**

---

### Grupo 2: Motores Base Solicitados (Repositorios 7 al 14)

#### 7. LangGraph (`langchain-ai/langgraph`) — Clasificación: **A (`$0` / MIT)**
- **URL:** https://github.com/langchain-ai/langgraph | **Último release:** `1.3.6` (2026-12-22) | **46,661★** | **Issues:** 562
- **Uso en el proyecto:** Orquestación determinista y con estado persistente (PostgreSQL Checkpointer) de los 12 agentes IA con pausas nativas `human-in-the-loop`. **100% gratuito (MIT).**

#### 8. pgvector (`pgvector/pgvector`) — Clasificación: **A (`$0` / PostgreSQL License)**
- **URL:** https://github.com/pgvector/pgvector | **Último push:** `2026-12-22` | **24,090★** | **Issues:** 14
- **Uso en el proyecto:** Búsqueda semántica HNSW dentro de PostgreSQL heredando RLS multi-tenant. **100% gratuito.**

#### 9. n8n (`n8n-io/n8n`) — Clasificación: **D (Prohibido en SaaS gratuito)**
- **URL:** https://github.com/n8n-io/n8n | **Licencia:** `Sustainable Use License (SUL)` | **Último release:** `n8n@3.7.4` | **214,991★**
- **Decisión:** **Rechazado** porque SUL prohíbe usarlo gratis embebido en un SaaS comercial. **Reemplazado por BullMQ (MIT) + Valkey (BSD-3).**

#### 10. Fabric.js (`fabricjs/fabric.js`) — Clasificación: **A (`$0` / MIT)**
- **URL:** https://github.com/fabricjs/fabric.js | **Último release:** `v740` (v7.4.0) | **31,600★** | **Issues:** 275
- **Uso en el proyecto:** Motor 2D del Estudio Creativo (capas, plantillas JSON, texto, logos, colores, exportación PNG/JPEG/SVG). **100% gratuito (MIT).**

#### 11. Uppy (`transloadit/uppy` — nota: `uppy/uppy` es 404) — Clasificación: **A (`$0` / MIT)**
- **URL real:** https://github.com/transloadit/uppy | **Último release:** `uppy@6.0.9` (2026-12-22) | **31,122★** | **Issues:** 143
- **Uso en el proyecto:** Carga directa y resumible (TUS) de imágenes y videos pesados hacia storage S3-compatible. **100% gratuito (MIT).**

#### 12. Remotion (`remotion-dev/remotion`) — Clasificación: **D (Descartado por licencia paga)**
- **URL:** https://github.com/remotion-dev/remotion | **Licencia:** `Remotion Company License` (**paga desde 4 personas o SaaS automatizado: `$100+/mes`**) | **80,974★**
- **Decisión:** **Rechazado** bajo la regla 100% gratuita. **Reemplazado por `FFmpeg` (CLI aislado) + `Motion Canvas` (`motion-canvas/motion-canvas`, MIT, `$0`).**

#### 13. FFmpeg (`FFmpeg/FFmpeg`) — Clasificación: **B (`$0` / CLI aislado)**
- **URL:** https://github.com/FFmpeg/FFmpeg | **Licencia:** `LGPL-2.1+` / `GPL` (según codecs) | **70,181★**
- **Uso en el proyecto:** Worker aislado para validación pre-flight, transcodificación 9:16/1:1/4:5, subtítulos quemados, marcas de agua, miniaturas y composición de video. **100% gratuito.**

#### 14. FullCalendar (`fullcalendar/fullcalendar`) — Clasificación: **A (Solo Core MIT — `$0`)**
- **URL:** https://github.com/fullcalendar/fullcalendar | **Último release:** `v7.2.0` (2026-12-17) | **20,854★**
- **Decisión:** Usar **estrictamente los paquetes Core MIT** (Mes, Semana, Día, Lista, Drag & Drop) — o **Schedule-X Core (MIT)** — prohibiendo cualquier plugin Premium pago.

---

### Grupo 3: Motores 100% Gratuitos Adicionales Seleccionados (Verificados Dic 2026)

| Repositorio | Lenguaje | Licencia Exacta | Stars / Release / Push | Clasif. | Rol en UNIFREIRE AI Social Publisher |
|---|---|---|---|---|---|
| `better-auth/better-auth` | TypeScript | **MIT** | Activo 2026 | **A** | Autenticación, sesiones, invitaciones, organizaciones y RBAC multi-tenant (`$0`, usuarios ilimitados, sin límites MAU). |
| `drizzle-team/drizzle-orm` | TypeScript | **Apache-2.0** | 36,676★ / `0.45.4` / 2026-12-22 | **A** | ORM SQL-first con migraciones explícitas, RLS y `pgvector`. |
| `valkey-io/valkey` | C | **BSD-3-Clause** | 28,141★ / `9.2.2` / 2026-12-22 | **A** | Reemplazo 100% open-source de Redis (sin restricciones RSALv2/SSPL) para BullMQ, caché y rate limiting. |
| `taskforcesh/bullmq` | TypeScript | **MIT** | 9,693★ / `vpy3.8.0` / 2026-12-22 | **A** | Motor de colas, programación por zona horaria, backoff, idempotencia y DLQ. |
| `vercel/ai` | TypeScript | **Apache-2.0** | 28,694★ / `1.0.224` / 2026-12-22 | **A** | Capa `AIProvider` intercambiable (Ollama local + Gemini Free Tier + Groq Free + OpenRouter Free). |
| `ollama/ollama` | Go | **MIT** | 191,085★ / `v0.40.25` / 2026-12-22 | **A** | Motor local/self-hosted de LLMs y embeddings open-weights (`Qwen`, `Gemma`, `Llama`, `nomic-embed-text`) a `$0/token`. |
| `docling-project/docling` | Python | **MIT** | 72,306★ / `v2.159.1` / 2026-12-22 | **A** | Ingesta fiel de PDF, Word (`.docx`) y Excel (`.xlsx`) hacia texto/tablas estructuradas para RAG. |
| `SYSTRAN/faster-whisper` | Python | **MIT** | 27,716★ / `v1.2.1` / 2026-12-21 | **A** | Transcripción gratuita de videos y audios institucionales para el Centro de Conocimiento y subtítulos de Reels/TikTok. |
| `motion-canvas/motion-canvas` | TypeScript | **MIT** | 21,527★ / `v3.17.2` / 2026-07-02 | **A** | Reemplazo **100% gratuito (MIT)** de Remotion para animaciones programáticas y videos cortos en TypeScript. |
| `lovell/sharp` | JS/C++ | **Apache-2.0** | 32,949★ / `v0.35.6` / 2026-12-22 | **A** | Procesamiento ultrarrápido de imágenes (conversión JPEG/WebP obligatoria para IG/TikTok, redimensionamiento). |
| `seaweedfs/seaweedfs` | Go | **Apache-2.0** | 36,723★ / `4.59` / 2026-12-22 | **A** | Storage S3-compatible 100% gratuito self-hosted (alternativa sin límites a Cloudflare R2 Free Tier 10 GB). |
| `schedule-x/schedule-x` | TypeScript | **MIT** (Core) | 2,625★ / 2026-12-21 | **A** | Calendario editorial ligero y moderno (Core MIT únicamente). |
| `tus/tus-js-client` | JS | **MIT** | 2,644★ / `v4.3.1` / 2026-12-18 | **A** | Protocolo resumible para carga de videos pesados. |
| `pinojs/pino` | JS | **MIT** | 18,346★ / `v10.4.0` / 2026-12-21 | **A** | Logs JSON estructurados de alto rendimiento con trazabilidad por tenant. |
| `open-telemetry/opentelemetry-js` | TypeScript | **Apache-2.0** | 3,564★ / `v3.2.0` / 2026-12-22 | **A** | Trazas y métricas abiertas (enviables a Grafana/Loki/Prometheus o SigNoz self-hosted). |

---

## ENTREGABLE B — Matriz de Licencias (100% Gratuito para SaaS Comercial)

| Capa | Motor / Repositorio Seleccionado | Licencia Exacta | Costo de Licencia | ¿Apto para SaaS Comercial Cerrado? |
|---|---|---|---|---|
| Frontend | Next.js, React, Tailwind, shadcn/ui, TanStack Query, Zod | MIT | **`$0`** | **Sí** |
| Calendario | Schedule-X Core (o FullCalendar Core) | MIT | **`$0`** | **Sí** (prohibido usar plugins Premium) |
| Autenticación y Multi-Tenant | **Better Auth** (+ plugin `organization`) | MIT | **`$0`** | **Sí** (sin límites de MAU) |
| Base de Datos + RAG | PostgreSQL 16+ + `pgvector` + Drizzle ORM | PostgreSQL / Apache-2.0 | **`$0`** | **Sí** |
| Colas y Caché | **Valkey** + **BullMQ** | BSD-3-Clause / MIT | **`$0`** | **Sí** |
| Orquestación IA | `@langchain/langgraph` + Vercel AI SDK | MIT / Apache-2.0 | **`$0`** | **Sí** |
| Modelos IA y Embeddings | **Ollama** (open-weights) + Free Tiers (Gemini/Groq/OpenRouter) | MIT / Apache-2.0 | **`$0`** | **Sí** (según modelo open-weights Apache-2.0/MIT) |
| Ingesta Documental y Audio | **Docling** + **Faster-Whisper** + **Tesseract OCR** | MIT / Apache-2.0 | **`$0`** | **Sí** |
| Estudio Creativo 2D | **Fabric.js v7** + **Sharp** + **Uppy** + **TUS** | MIT / Apache-2.0 | **`$0`** | **Sí** |
| Video y Animación | **FFmpeg** (CLI aislado) + **Motion Canvas** | LGPL/CLI + MIT | **`$0`** | **Sí** (FFmpeg siempre como proceso CLI externo) |
| Publicación Social | **Adaptadores propios sobre APIs Oficiales (Meta + TikTok)** | Código propio + APIs oficiales `$0` | **`$0`** | **Sí** (sujeto a App Review / Audit gratuitos) |
| Storage Multimedia | **Cloudflare R2 Free Tier (10 GB)** y/o **SeaweedFS (S3)** | Apache-2.0 (SeaweedFS) | **`$0`** | **Sí** |
| Observabilidad | **Pino** + **OpenTelemetry** + Grafana/Loki/Prometheus | MIT / Apache-2.0 | **`$0`** | **Sí** |

**Resultado de auditoría legal:** **0 dependencias AGPL-3.0**, **0 licencias Fair-Code (SUL)**, **0 motores pagos (Remotion, Ayrshare, Outstand, Upload-Post, Sentry pago, FullCalendar Premium)**.
