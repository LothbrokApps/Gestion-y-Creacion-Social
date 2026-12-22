import type {
  ApprovalEvent,
  ApprovalPolicy,
  ContentItem,
  ContentVersion,
  UserRole,
} from "./types";

export const DEFAULT_MANDATORY_HUMAN_CATEGORIES = [
  "comunicado_oficial",
  "precios",
  "promociones",
  "admisiones",
  "certificaciones",
  "testimonios",
  "datos_sensibles",
] as const;

export const ROLE_PERMISSIONS: Record<UserRole, Set<string>> = {
  owner: new Set([
    "org:manage",
    "policy:write",
    "content:approve",
    "content:write",
    "content:export",
    "knowledge:approve",
    "knowledge:write",
    "audit:read",
  ]),
  admin: new Set([
    "policy:write",
    "content:approve",
    "content:write",
    "content:export",
    "knowledge:approve",
    "knowledge:write",
    "audit:read",
  ]),
  approver: new Set(["content:approve", "content:export", "knowledge:approve", "audit:read"]),
  editor: new Set(["content:write", "content:export", "knowledge:write"]),
  analyst: new Set(["audit:read"]),
  viewer: new Set([]),
};

export function hasPermission(role: UserRole, permission: string): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

/**
 * Guardia estricto de aislamiento multi-tenant.
 * Impide acceso cruzado entre organizaciones incluso si falla un filtro de UI.
 */
export function assertTenantScope(
  actorOrganizationId: string,
  resourceOrganizationId: string,
  resourceLabel = "recurso"
): void {
  if (!actorOrganizationId || actorOrganizationId !== resourceOrganizationId) {
    throw new Error(
      `TENANT_ISOLATION_VIOLATION: acceso denegado a ${resourceLabel} de otra organización.`
    );
  }
}

/**
 * Hash determinista para detectar cambios post-aprobación (funciona en Node y Browser sin dependencias externas).
 */
export function computeContentHash(input: {
  caption: string;
  title?: string;
  hashtags: string[];
  targetPlatform: string;
  mediaSignature?: string;
}): string {
  const canonical = JSON.stringify({
    caption: input.caption.trim(),
    title: (input.title ?? "").trim(),
    hashtags: [...input.hashtags].map((h) => h.trim().toLowerCase()).sort(),
    targetPlatform: input.targetPlatform,
    mediaSignature: input.mediaSignature ?? "",
  });

  // FNV-1a 64-bit deterministic digest (safe sync hash for browser & Node)
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < canonical.length; i++) {
    const c = canonical.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `h_${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

export interface AutonomyEvaluationContext {
  policy: ApprovalPolicy;
  item: ContentItem;
  version: ContentVersion;
  hasValidSource: boolean;
  isInformationCurrent: boolean;
  isFormatCompatible: boolean;
  isAccountAuthorized: boolean;
  isDuplicate: boolean;
  currentHourLocal: number;
  postsScheduledToday: number;
}

export interface AutonomyEvaluationResult {
  canAutoPublish: boolean;
  requiresHumanApproval: boolean;
  ruleApplied: string;
  failedChecks: string[];
}

/**
 * Evaluador determinista del Agente Supervisor (NO basado en LLM).
 * Ningún agente puede eludir las 9 comprobaciones ni las categorías obligatorias.
 */
export function evaluateAutonomyPolicy(
  ctx: AutonomyEvaluationContext
): AutonomyEvaluationResult {
  assertTenantScope(ctx.policy.organizationId, ctx.item.organizationId, "content_item");

  const failedChecks: string[] = [];

  if (ctx.policy.autonomyMode === "manual_always") {
    return {
      canAutoPublish: false,
      requiresHumanApproval: true,
      ruleApplied: "policy.manual_always",
      failedChecks: ["La política de la organización exige aprobación humana para todo contenido."],
    };
  }

  if (ctx.policy.mandatoryHumanCategories.includes(ctx.item.category)) {
    return {
      canAutoPublish: false,
      requiresHumanApproval: true,
      ruleApplied: `policy.mandatory_human_category:${ctx.item.category}`,
      failedChecks: [
        `La categoría "${ctx.item.category}" requiere aprobación humana obligatoria por política.`,
      ],
    };
  }

  if (!ctx.policy.allowedAutoCategories.includes(ctx.item.category)) {
    failedChecks.push(`Categoría "${ctx.item.category}" no está en la lista autorizada para publicación automática.`);
  }
  if (!ctx.hasValidSource) failedChecks.push("Falta fuente válida en Brand Knowledge Engine.");
  if (!ctx.isInformationCurrent) failedChecks.push("Existen datos vencidos o no vigentes.");
  if (!ctx.isFormatCompatible) failedChecks.push("El formato no cumple las especificaciones técnicas de la red.");
  if (ctx.version.unverifiedClaims.length > 0) {
    failedChecks.push(`Hay ${ctx.version.unverifiedClaims.length} afirmaciones sin evidencia verificada.`);
  }
  if (
    ctx.currentHourLocal < ctx.policy.allowedHoursStart ||
    ctx.currentHourLocal > ctx.policy.allowedHoursEnd
  ) {
    failedChecks.push("Fuera de la ventana horaria permitida.");
  }
  if (ctx.postsScheduledToday >= ctx.policy.maxPostsPerDay) {
    failedChecks.push("Frecuencia diaria máxima alcanzada.");
  }
  if (!ctx.isAccountAuthorized) failedChecks.push("La cuenta social no está autorizada.");
  if (ctx.isDuplicate) failedChecks.push("Contenido duplicado detectado.");

  const canAuto = failedChecks.length === 0;
  return {
    canAutoPublish: canAuto,
    requiresHumanApproval: !canAuto,
    ruleApplied: canAuto ? "policy.auto_9_of_9_passed" : "policy.fallback_human_required",
    failedChecks,
  };
}

/**
 * Regla de oro (Sección 9): Si el contenido cambia después de ser aprobado,
 * la aprobación previa queda automáticamente invalidada.
 */
export function hasValidApprovalForCurrentVersion(item: ContentItem): boolean {
  const latestVersion = item.versions[item.versions.length - 1];
  if (!latestVersion) return false;
  if (item.internalStatus !== "approved" && item.internalStatus !== "scheduled") return false;

  const latestApproval = [...item.approvalEvents]
    .reverse()
    .find((ev) => ev.decision === "approved" || ev.decision === "invalidated" || ev.decision === "rejected");

  if (!latestApproval || latestApproval.decision !== "approved") return false;
  return (
    latestApproval.contentVersionId === latestVersion.id &&
    latestApproval.contentHash === latestVersion.contentHash
  );
}

/**
 * Crea una nueva versión de un ContentItem e invalida cualquier aprobación previa automáticamente.
 */
export function applyContentEdit(
  actorOrganizationId: string,
  item: ContentItem,
  actorName: string,
  patch: { caption: string; title?: string; hashtags: string[]; mediaDataUrl?: string }
): ContentItem {
  assertTenantScope(actorOrganizationId, item.organizationId, "content_item");

  const nextVersionNumber = (item.versions[item.versions.length - 1]?.versionNumber ?? 0) + 1;
  const newHash = computeContentHash({
    caption: patch.caption,
    title: patch.title,
    hashtags: patch.hashtags,
    targetPlatform: item.targetPlatform,
    mediaSignature: patch.mediaDataUrl ? `${patch.mediaDataUrl.length}` : "",
  });

  const newVersion: ContentVersion = {
    id: `ver_${Date.now()}_${nextVersionNumber}`,
    versionNumber: nextVersionNumber,
    caption: patch.caption,
    title: patch.title,
    hashtags: patch.hashtags,
    mediaDataUrl: patch.mediaDataUrl,
    evidenceFactIds: item.versions[item.versions.length - 1]?.evidenceFactIds ?? [],
    unverifiedClaims: [],
    contentHash: newHash,
    createdByActor: actorName,
    createdAt: new Date().toISOString(),
  };

  const events: ApprovalEvent[] = [...item.approvalEvents];
  if (item.internalStatus === "approved" || item.internalStatus === "scheduled") {
    events.push({
      id: `apv_inv_${Date.now()}`,
      organizationId: item.organizationId,
      contentItemId: item.id,
      contentVersionId: newVersion.id,
      contentHash: newHash,
      decision: "invalidated",
      actorUserId: "system",
      actorName: "Sistema de Integridad Editorial",
      targetPlatform: item.targetPlatform,
      ruleApplied: "rule.invalidate_approval_on_edit",
      comment: "Contenido modificado después de aprobación; se requiere nueva revisión.",
      createdAt: new Date().toISOString(),
    });
  }

  return {
    ...item,
    internalStatus: "pending_approval",
    versions: [...item.versions, newVersion],
    approvalEvents: events,
  };
}
