import { describe, expect, it } from "vitest";
import {
  applyContentEdit,
  assertTenantScope,
  computeContentHash,
  evaluateAutonomyPolicy,
  hasPermission,
  hasValidApprovalForCurrentVersion,
} from "@/lib/domain/policy-engine";
import { isFactCurrentlyValid, verifyDraftAgainstKnowledge } from "@/lib/domain/knowledge-engine";
import { validatePlatformSpecs } from "@/lib/domain/platform-validator";
import { createManualExportProvider } from "@/lib/social/types";
import {
  INITIAL_CONTENT_ITEMS,
  INITIAL_FACTS,
  INITIAL_POLICIES,
} from "@/lib/domain/seed-data";
import type { ContentItem, KnowledgeFact } from "@/lib/domain/types";

describe("1. Aislamiento Multi-Tenant y Seguridad RBAC", () => {
  it("bloquea el acceso cruzado entre organizaciones distintas", () => {
    expect(() =>
      assertTenantScope("org_unifreire_01", "org_demo_externa_02", "content_item")
    ).toThrow(/TENANT_ISOLATION_VIOLATION/);
  });

  it("permite acceso únicamente dentro de la misma organización", () => {
    expect(() =>
      assertTenantScope("org_unifreire_01", "org_unifreire_01", "content_item")
    ).not.toThrow();
  });

  it("impide que un editor apruebe contenido o cambie políticas", () => {
    expect(hasPermission("editor", "content:approve")).toBe(false);
    expect(hasPermission("editor", "policy:write")).toBe(false);
    expect(hasPermission("approver", "content:approve")).toBe(true);
    expect(hasPermission("owner", "policy:write")).toBe(true);
  });
});

describe("2. Centro de Aprobación y Autonomía Mixta (PolicyEngine)", () => {
  it("bloquea publicación automática en categorías sensibles obligatorias por defecto", () => {
    const policy = {
      ...INITIAL_POLICIES.org_unifreire_01,
      autonomyMode: "mixed" as const,
      allowedAutoCategories: ["educativo", "precios"],
    };
    const item: ContentItem = {
      ...INITIAL_CONTENT_ITEMS[0],
      category: "precios",
    };

    const res = evaluateAutonomyPolicy({
      policy,
      item,
      version: item.versions[0],
      hasValidSource: true,
      isInformationCurrent: true,
      isFormatCompatible: true,
      isAccountAuthorized: true,
      isDuplicate: false,
      currentHourLocal: 12,
      postsScheduledToday: 0,
    });

    expect(res.canAutoPublish).toBe(false);
    expect(res.requiresHumanApproval).toBe(true);
    expect(res.ruleApplied).toBe("policy.mandatory_human_category:precios");
  });

  it("invalida automáticamente una aprobación previa si el contenido es editado", () => {
    const baseItem = INITIAL_CONTENT_ITEMS[0];
    const v1 = baseItem.versions[0];
    const approvedItem: ContentItem = {
      ...baseItem,
      internalStatus: "approved",
      approvalEvents: [
        {
          id: "apv_test_1",
          organizationId: baseItem.organizationId,
          contentItemId: baseItem.id,
          contentVersionId: v1.id,
          contentHash: v1.contentHash,
          decision: "approved",
          actorUserId: "user_owner",
          actorName: "Owner",
          targetPlatform: baseItem.targetPlatform,
          ruleApplied: "policy.manual_always",
          createdAt: new Date().toISOString(),
        },
      ],
    };

    expect(hasValidApprovalForCurrentVersion(approvedItem)).toBe(true);

    const editedItem = applyContentEdit(
      baseItem.organizationId,
      approvedItem,
      "Editor",
      {
        caption: "Texto modificado después de haber sido aprobado",
        hashtags: ["#UNIFREIRE"],
      }
    );

    expect(editedItem.internalStatus).toBe("pending_approval");
    expect(hasValidApprovalForCurrentVersion(editedItem)).toBe(false);
    expect(editedItem.approvalEvents.some((e) => e.decision === "invalidated")).toBe(true);
  });

  it("genera hashes deterministas distintos cuando cambia el contenido", () => {
    const h1 = computeContentHash({ caption: "Hola", hashtags: ["#a"], targetPlatform: "instagram" });
    const h2 = computeContentHash({ caption: "Hola!", hashtags: ["#a"], targetPlatform: "instagram" });
    expect(h1).not.toBe(h2);
  });
});

describe("3. UNIFREIRE Brand Knowledge Engine (Cero Datos Inventados)", () => {
  it("bloquea precios, porcentajes o fechas sin respaldo en hechos aprobados vigentes", () => {
    const report = verifyDraftAgainstKnowledge(
      "org_unifreire_01",
      "brand_unifreire_main",
      "Inscríbete hoy con 50% de beca pagando solo $1,200 MXN antes del 15 de marzo.",
      INITIAL_FACTS
    );
    expect(report.status).toBe("pending_validation");
    expect(report.unverifiedClaims.length).toBeGreaterThanOrEqual(3);
  });

  it("rechaza hechos vencidos o pertenecientes a otra organización", () => {
    const expiredFact: KnowledgeFact = {
      ...INITIAL_FACTS[0],
      id: "fact_expired",
      claim: "Beca especial de 30% vigente únicamente en 2024",
      validUntil: "2024-12-31T23:59:59Z",
    };
    const otherOrgFact: KnowledgeFact = {
      ...INITIAL_FACTS[0],
      id: "fact_other_org",
      organizationId: "org_demo_externa_02",
      claim: "Inscripción confirmada de $999 MXN",
    };

    expect(isFactCurrentlyValid(expiredFact, new Date("2026-12-22T00:00:00Z"))).toBe(false);

    const report = verifyDraftAgainstKnowledge(
      "org_unifreire_01",
      "brand_unifreire_main",
      "Aprovecha 30% y $999 MXN",
      [expiredFact, otherOrgFact],
      new Date("2026-12-22T00:00:00Z")
    );
    expect(report.status).toBe("pending_validation");
    expect(report.unverifiedClaims.length).toBe(2);
  });
});

describe("4. Agente de Plataforma y Modo Exportación Manual ($0)", () => {
  it("bloquea PNG en TikTok Photo Post y títulos mayores a 90 caracteres", () => {
    const res = validatePlatformSpecs({
      platform: "tiktok",
      format: "carousel",
      title: "A".repeat(95),
      caption: "Carrusel de prueba",
      hashtags: ["#unifreire"],
      mediaMimeType: "image/png",
      mediaCount: 5,
    });
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes("PNG"))).toBe(true);
    expect(res.errors.some((e) => e.includes("90"))).toBe(true);
  });

  it("el adaptador manual ($0) no inventa métricas oficiales", async () => {
    const provider = createManualExportProvider("instagram");
    const insights = await provider.insights.fetchOfficialInsights(
      {
        id: "acc_1",
        organizationId: "org_unifreire_01",
        brandId: "brand_unifreire_main",
        platform: "instagram",
        accountName: "@unifreire",
        publishingMode: "manual_export",
      },
      "manual-1"
    );
    expect(insights.dataOrigin).toBe("unavailable");
    expect(insights.metrics.views).toBeNull();
  });
});
