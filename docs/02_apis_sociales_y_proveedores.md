# Entregables C y D — Matriz de APIs Oficiales y Estrategia de Publicación 100% Gratuita
**Proyecto:** UNIFREIRE AI SOCIAL PUBLISHER (SaaS Multi-Tenant)  
**Restricción obligatoria:** **$0 en licencias y $0 en agregadores pagos de publicación.** Toda la integración social se construye directamente sobre las **APIs Oficiales Gratuitas** de Meta y TikTok detrás de nuestra arquitectura modular de adaptadores (`SocialProvider`).

> [!IMPORTANT]
> **Costo de las APIs Oficiales:** Tanto **Meta Graph API (Facebook Pages)**, **Instagram Platform API** como **TikTok Content Posting API / Display API** son **100% gratuitas (`$0` por llamada y `$0` por publicación)**. Además, los procesos de **Meta Business Verification**, **Meta App Review** y **TikTok Direct Post Audit** también tienen costo **`$0`** (requieren documentación legal, screencasts de flujo OAuth/publicación y cumplimiento UX, no pago).

---

## ENTREGABLE C — Matriz Técnica de APIs Oficiales Gratuitas (2026)

| Dimensión | Facebook (Meta Graph API v25+) | Instagram (Instagram Platform API) | TikTok (Content Posting + Display API) |
|---|---|---|---|
| **Costo de API / Auditoría** | **`$0`** | **`$0`** | **`$0`** |
| **OAuth y Cuenta requerida** | Facebook Login for Business. Requiere **Facebook Page** (no perfiles personales). | **Instagram Login** (sin requerir FB Page) o **Facebook Login** (IG vinculado a FB Page). Requiere cuenta **Business o Creator**. | TikTok Login Kit v2 (OAuth 2.0 + PKCE). Cuentas personales o Business. |
| **Scopes mínimos** | `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `read_insights` | `instagram_business_basic`, `instagram_business_content_publish`, `instagram_business_manage_insights` (o equivalentes vía FB Login). | `user.info.basic`, `video.publish` (Direct Post), `video.upload` (Draft/Inbox), `video.list` (Display API). |
| **Tokens y Renovación** | User Token 60 días; Page Token de larga duración. Renovación automática en worker. | Long-lived Token **60 días**. Worker renueva proactivamente antes de expirar. | Access Token **24 horas**; Refresh Token **hasta 365 días**. Worker renueva antes de cada job. |
| **Revocación** | `DELETE /{user-id}/permissions` + webhook de desautorización. | Revocación Graph API + borrado inmediato en DB cifrada. | `POST /v2/oauth/revoke/` + borrado inmediato en DB cifrada. |
| **Flujo real de Publicación** | Directo para texto/enlace/foto; sesión resumible (`rupload.facebook.com`) para video/Reels. | **Asíncrono en 2 pasos (Contenedores):** 1) `POST /{ig-id}/media` (URL HTTPS pública) → 2) Polling estado (`IN_PROGRESS` / `FINISHED` / `ERROR`) → 3) `POST /{ig-id}/media_publish`. | **Modo 1 — Direct Post (`video.publish`):** Consulta obligatoria `/v2/post/publish/creator_info/query/` → `/video/init/` o `/content/init/` (fotos) → polling `/status/fetch/`. **Modo 2 — Draft Inbox (`video.upload`):** Envía borrador a la app móvil TikTok del creador (funciona incluso antes de terminar el Direct Post Audit). |
| **Formatos y Specs técnicas** | Texto, enlace, imagen, álbum, video, Reels, Stories. | Feed Imagen (JPEG), Reels (MP4/MOV hasta 15 min), Carruseles (hasta **20 ítems** mixtos: contenedores hijos + padre), Stories. | **Video:** MP4/WebM/MOV (H.264/H.265, 360–4096px, 23–60fps, hasta 4 GB / 10 min según creador). **Fotos:** WebP o JPEG (**PNG rechazado** — convertir con `Sharp`), hasta 35 fotos, máx 20 MB/foto, `PULL_FROM_URL` desde **dominio verificado**. |
| **Límites y Quotas** | Business Use Case (BUC) dinámico por cuenta/impresiones. | **100 posts API / 24h** por cuenta (carrusel = 1 post). **200 llamadas/hora** por cuenta. | **~15 Direct Posts / 24h por creador** (**compartido entre todas las apps** del creador). Init: **6 req/min**; Creator info: **20 req/min**; Status: **30 req/min**. |
| **Programación nativa** | Opcional en Pages; se centraliza en nuestro motor BullMQ para uniformidad e idempotencia. | **No soportada** vía API → gestionada por nuestro motor BullMQ. | **No soportada** vía API → gestionada por nuestro motor BullMQ. |
| **Webhooks** | `feed`, `page`, desautorización (firma `X-Hub-Signature-256`). | `comments`, `mentions`, **`story_insights`** (vital antes de que Stories expire a las 24h). Firma `X-Hub-Signature-256`. | Eventos `post.publish.complete` / `failed` con verificación HMAC. |
| **Analítica REAL disponible (2026)** | **Media Views** (`page_total_media_view_unique`, `post_total_media_view_unique`), reacciones, comentarios, compartidos. Retención 2 años. Legacy `impressions` deprecados en v25+. | `views`, `viewers`, `total_interactions`, `reposts`, `reels_skip_rate`. Lag hasta 48h; **Stories expira a 24h**; demografía requiere **≥100 seguidores**; retención 90d cuenta / 2 años media. | Display API entrega **solo contadores básicos acumulados** del usuario conectado: `view_count`, `like_count`, `comment_count`, `share_count`. **NO entrega** retención, demografía ni tráfico FYP. Lag: 48h–10 días. |
| **Restricciones SaaS Multi-Tenant** | Requiere **Meta Business Verification** + **App Review (Advanced Access)** para clientes externos. En Development Mode solo publican roles de prueba (Admin/Tester). | Igual que Facebook. | Sin **Direct Post Audit**, Direct Post fuerza `SELF_ONLY` (privado) y tope de 5 usuarios/24h. La auditoría exige que tu UI muestre username/avatar del creador, selector de privacidad dinámico (sin default), toggles de comentarios/duet/stitch y divulgación comercial/música. |

---

## ENTREGABLE D — Comparación de Proveedores Sociales (Decisión: 100% APIs Oficiales Directas)

Evaluamos los proveedores externos solicitados frente a las **APIs Oficiales Directas** bajo el mandato estricto de **motores 100% gratuitos**:

| Proveedor | Modelo de Precio | Plan Gratuito Real para SaaS | Decisión bajo Regla 100% Gratuita | Razón técnica y comercial |
|---|---|---|---|---|
| **APIs Oficiales Directas (Meta Graph + IG Platform + TikTok API)** | **`$0` permanente** (sin límite de organizaciones ni posts más allá de los límites nativos por cuenta) | **Sí — 100% gratuito en producción y escala** | **SELECCIONADO (Único motor de producción)** | Cero costos recurrentes, 100% white-label OAuth, acceso completo a `story_insights`, `reels_skip_rate`, webhooks nativos y cero dependencia de terceros. |
| **Ayrshare** (`ayrshare.com`) | Pago: `$149–$599+/mes` | **No** (no apto para SaaS multi-tenant gratis) | **Descartado** | Viola regla 100% gratuita; costo prohibitivo en escala multi-tenant. |
| **Upload-Post** (`upload-post.com`) | Pago: `$24–$438/mes` | Plan Free limitado a 10 uploads/mes, 2 perfiles y **sin TikTok** | **Descartado** | Viola regla 100% gratuita y excluye TikTok en su capa gratuita. |
| **Outstand** (`outstand.so`) | Pago: desde `$19/mes` | **No** (solo planes pagos) | **Descartado** | Viola regla 100% gratuita. |
| **Late / Zernio** (`zernio.com`) | Pago: `~$13/mes` o `$1–$6/cuenta` | Solo 1–2 cuentas de prueba | **Descartado** | Viola regla 100% gratuita al escalar a múltiples marcas/organizaciones. |

### Cómo manejamos el periodo de auditoría de Meta y TikTok con `$0` de gasto

Para evitar bloqueos durante el desarrollo y piloto inicial de UNIFREIRE sin pagar agregadores:
1. **Semana 1 (En paralelo a Fase 1):** Registrar la App de Meta (con verificación legal de UNIFREIRE / empresa SaaS) y la App en TikTok for Developers.
2. **Entorno de pruebas reales inmediato (`$0`):**
   - **Facebook / Instagram:** Agregar las cuentas de prueba y equipo de UNIFREIRE como *Testers* en Meta Developer Portal para probar OAuth, subida de contenedores, publicación real, webhooks e insights desde el día 1.
   - **TikTok:** Usar el flujo **Inbox Draft (`video.upload`)** + **Direct Post en `SELF_ONLY`** en cuentas de prueba para grabar el screencast real exigido por el **TikTok Direct Post Audit** y desbloquear publicación pública (`PUBLIC_TO_EVERYONE`).
3. **Arquitectura desacoplada intacta:** Mantenemos las interfaces internas (`SocialProvider`, `OAuthManager`, `MediaUploader`, `ContentPublisher`, `PublicationStatusReader`, `InsightsProvider`, `WebhookHandler`) para que en el futuro pueda agregarse cualquier otra red oficial gratuita (YouTube Data API, LinkedIn API, Bluesky ATProto, Mastodon) sin reescribir el núcleo.
