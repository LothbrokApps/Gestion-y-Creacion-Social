import type {
  ApprovalPolicy,
  AuditLogEntry,
  Brand,
  Campaign,
  ContentItem,
  KnowledgeFact,
  Organization,
} from "./types";
import { computeContentHash, DEFAULT_MANDATORY_HUMAN_CATEGORIES } from "./policy-engine";

export const INITIAL_ORGANIZATIONS: Organization[] = [
  {
    id: "org_unifreire_01",
    name: "UNIFREIRE (Piloto Personal)",
    slug: "unifreire",
    timezone: "America/Mexico_City",
    mode: "personal_manual_free",
  },
  {
    id: "org_demo_externa_02",
    name: "Organización Aislada #2 (Prueba Multi-Tenant)",
    slug: "org-aislada-2",
    timezone: "America/Mexico_City",
    mode: "personal_manual_free",
  },
];

export const INITIAL_BRANDS: Brand[] = [
  {
    id: "brand_unifreire_main",
    organizationId: "org_unifreire_01",
    name: "UNIFREIRE Institucional",
    slug: "unifreire-institucional",
    toneOfVoice: "Académico, humano, cercano, claro y 100% basado en hechos verificados",
    primaryColor: "#1E3A8A",
    secondaryColor: "#0F766E",
  },
  {
    id: "brand_unifreire_posgrados",
    organizationId: "org_unifreire_01",
    name: "UNIFREIRE Posgrados y Educación Continua",
    slug: "unifreire-posgrados",
    toneOfVoice: "Profesional, ejecutivo, orientado a crecimiento laboral",
    primaryColor: "#0F172A",
    secondaryColor: "#2563EB",
  },
  {
    id: "brand_org2_main",
    organizationId: "org_demo_externa_02",
    name: "Marca Independiente Tenant #2",
    slug: "marca-tenant-2",
    toneOfVoice: "Dinámico y comercial",
    primaryColor: "#7C3AED",
    secondaryColor: "#EC4899",
  },
];

export const INITIAL_FACTS: KnowledgeFact[] = [
  {
    id: "fact_01",
    organizationId: "org_unifreire_01",
    brandId: "brand_unifreire_main",
    category: "institucional",
    claim: "UNIFREIRE impulsa formación académica con enfoque humanista, crítico y práctico orientado a la comunidad.",
    factType: "documented_fact",
    verificationStatus: "approved",
    sourceLabel: "Manual de Identidad Institucional UNIFREIRE (Registro Manual)",
    ownerName: "Dirección de Comunicación",
    validFrom: "2026-01-01T00:00:00Z",
    validUntil: "2027-12-31T23:59:59Z",
    usagePermission: "public_marketing",
    updatedAt: "2026-12-22T12:00:00Z",
  },
  {
    id: "fact_02",
    organizationId: "org_unifreire_01",
    brandId: "brand_unifreire_main",
    category: "admisiones",
    claim: "Información de inscripciones, fechas oficiales y colegiaturas debe confirmarse siempre en el documento vigente cargado por Control Escolar antes de publicar.",
    factType: "documented_fact",
    verificationStatus: "approved",
    sourceLabel: "Política Editorial UNIFREIRE — Cero Datos Inventados",
    ownerName: "Control Escolar",
    validFrom: "2026-01-01T00:00:00Z",
    validUntil: null,
    usagePermission: "public_marketing",
    restrictions: "Requiere aprobación humana obligatoria en categoría admisiones/precios.",
    updatedAt: "2026-12-22T12:00:00Z",
  },
];

export const INITIAL_CAMPAIGNS: Campaign[] = [
  {
    id: "camp_01",
    organizationId: "org_unifreire_01",
    brandId: "brand_unifreire_main",
    name: "Identidad y Comunidad UNIFREIRE 2027",
    objective: "Posicionamiento orgánico con contenido educativo verificable",
    category: "institucional",
    status: "active",
    startsAt: "2026-12-22",
    endsAt: "2027-03-31",
  },
];

export const INITIAL_POLICIES: Record<string, ApprovalPolicy> = {
  org_unifreire_01: {
    organizationId: "org_unifreire_01",
    autonomyMode: "manual_always",
    mandatoryHumanCategories: [...DEFAULT_MANDATORY_HUMAN_CATEGORIES],
    allowedAutoCategories: [],
    allowedHoursStart: 8,
    allowedHoursEnd: 20,
    maxPostsPerDay: 5,
    authorizedByUserId: "user_owner_unifreire",
    updatedAt: "2026-12-22T12:00:00Z",
  },
  org_demo_externa_02: {
    organizationId: "org_demo_externa_02",
    autonomyMode: "manual_always",
    mandatoryHumanCategories: [...DEFAULT_MANDATORY_HUMAN_CATEGORIES],
    allowedAutoCategories: [],
    allowedHoursStart: 9,
    allowedHoursEnd: 19,
    maxPostsPerDay: 3,
    authorizedByUserId: "user_owner_org2",
    updatedAt: "2026-12-22T12:00:00Z",
  },
};

const initialCaptionIg =
  "En UNIFREIRE impulsamos una formación académica con enfoque humanista, crítico y práctico orientado a transformar nuestra comunidad. ¿Qué tema educativo te gustaría que abordemos esta semana?";

export const INITIAL_CONTENT_ITEMS: ContentItem[] = [
  {
    id: "cnt_01",
    organizationId: "org_unifreire_01",
    brandId: "brand_unifreire_main",
    campaignId: "camp_01",
    campaignName: "Identidad y Comunidad UNIFREIRE 2027",
    targetPlatform: "instagram",
    format: "vertical_post",
    category: "institucional",
    internalStatus: "pending_approval",
    scheduledFor: "2026-12-24T16:00:00Z",
    versions: [
      {
        id: "ver_01",
        versionNumber: 1,
        caption: initialCaptionIg,
        hashtags: ["#UNIFREIRE", "#EducaciónConSentido", "#ComunidadAcadémica"],
        evidenceFactIds: ["fact_01"],
        unverifiedClaims: [],
        contentHash: computeContentHash({
          caption: initialCaptionIg,
          hashtags: ["#UNIFREIRE", "#EducaciónConSentido", "#ComunidadAcadémica"],
          targetPlatform: "instagram",
        }),
        createdByActor: "Agente Copywriter + Verificador",
        createdAt: "2026-12-22T15:00:00Z",
      },
    ],
    approvalEvents: [],
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "aud_01",
    organizationId: "org_unifreire_01",
    actorType: "system",
    actorId: "bootstrap",
    action: "workspace.initialized",
    entityType: "organization",
    entityId: "org_unifreire_01",
    summary: "Workspace UNIFREIRE inicializado en Modo Personal / Exportación Manual ($0).",
    createdAt: "2026-12-22T12:00:00Z",
  },
];
