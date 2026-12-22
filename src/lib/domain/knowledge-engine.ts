import type { KnowledgeFact } from "./types";
import { assertTenantScope } from "./policy-engine";

export function isFactCurrentlyValid(fact: KnowledgeFact, now = new Date()): boolean {
  if (fact.verificationStatus !== "approved") return false;
  if (fact.factType !== "documented_fact" && fact.factType !== "source_claim") return false;
  const from = new Date(fact.validFrom);
  if (Number.isNaN(from.getTime()) || now < from) return false;
  if (fact.validUntil) {
    const until = new Date(fact.validUntil);
    if (!Number.isNaN(until.getTime()) && now > until) return false;
  }
  return true;
}

export interface FactVerificationReport {
  verifiedFactsUsed: KnowledgeFact[];
  unverifiedClaims: string[];
  status: "verified" | "pending_validation";
}

/**
 * UNIFREIRE Brand Knowledge Engine — Verificador determinista de afirmaciones sensibles.
 * Detecta precios ($ / MXN / USD), porcentajes de beca/descuento, fechas específicas o certificaciones
 * y exige que existan en hechos aprobados y vigentes del mismo tenant.
 */
export function verifyDraftAgainstKnowledge(
  actorOrganizationId: string,
  brandId: string,
  draftText: string,
  allFacts: KnowledgeFact[],
  now = new Date()
): FactVerificationReport {
  const tenantFacts = allFacts.filter((f) => {
    if (f.organizationId !== actorOrganizationId) return false;
    return f.brandId === brandId;
  });

  // Ensure no cross-tenant leak if someone calls with explicit fact check
  for (const f of tenantFacts) {
    assertTenantScope(actorOrganizationId, f.organizationId, "knowledge_fact");
  }

  const activeFacts = tenantFacts.filter((f) => isFactCurrentlyValid(f, now));
  const activeCorpus = activeFacts.map((f) => f.claim.toLowerCase()).join(" \n ");

  const sensitivePatterns: { label: string; regex: RegExp }[] = [
    { label: "Precio o monto monetario", regex: /(\$\s?\d[\d,.]*|\d[\d,.]*\s?(mxn|usd|pesos|dólares))/gi },
    { label: "Porcentaje o descuento", regex: /\b\d{1,3}\s?%/g },
    { label: "Fecha específica", regex: /\b(\d{1,2}\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)|\d{4}-\d{2}-\d{2})\b/gi },
    { label: "Certificación o RVOE", regex: /\b(rvoe|sep|acreditaci[oó]n|certificaci[oó]n\s+oficial)\b/gi },
  ];

  const unverifiedClaims: string[] = [];

  for (const { label, regex } of sensitivePatterns) {
    const matches = draftText.match(regex) ?? [];
    for (const rawMatch of matches) {
      const normalized = rawMatch.trim().toLowerCase();
      if (!activeCorpus.includes(normalized)) {
        unverifiedClaims.push(`${label} sin respaldo vigente en Centro de Conocimiento: "${rawMatch.trim()}"`);
      }
    }
  }

  const verifiedFactsUsed = activeFacts.filter((fact) => {
    const tokens = fact.claim
      .toLowerCase()
      .split(/\W+/)
      .filter((t) => t.length >= 4);
    const draftLower = draftText.toLowerCase();
    const hits = tokens.filter((t) => draftLower.includes(t));
    return hits.length >= Math.min(2, tokens.length);
  });

  return {
    verifiedFactsUsed,
    unverifiedClaims,
    status: unverifiedClaims.length === 0 ? "verified" : "pending_validation",
  };
}
