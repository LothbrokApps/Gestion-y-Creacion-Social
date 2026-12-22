"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileWarning,
  FolderKanban,
  Home,
  Image as ImageIcon,
  Layers,
  Lock,
  Palette,
  Plus,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  XCircle,
} from "lucide-react";
import CreativeStudio from "./creative-studio";
import type {
  ApprovalPolicy,
  AuditLogEntry,
  Brand,
  Campaign,
  ContentFormat,
  ContentItem,
  KnowledgeFact,
  MediaAssetItem,
  Organization,
  UserRole,
} from "@/lib/domain/types";
import type { SocialPlatform } from "@/lib/social/types";
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BRANDS,
  INITIAL_CAMPAIGNS,
  INITIAL_CONTENT_ITEMS,
  INITIAL_FACTS,
  INITIAL_ORGANIZATIONS,
  INITIAL_POLICIES,
} from "@/lib/domain/seed-data";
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
import { buildManualPublishZip } from "@/lib/domain/export-pack";

type NavSection =
  | "hoy"
  | "calendario"
  | "aprobacion"
  | "crear_ia"
  | "conocimiento"
  | "estudio"
  | "campanas"
  | "multimedia"
  | "redes"
  | "automatizaciones"
  | "analitica"
  | "usuarios"
  | "configuracion";

const MENU_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "hoy", label: "1. Hoy", icon: Home },
  { id: "calendario", label: "2. Calendario", icon: CalendarDays },
  { id: "aprobacion", label: "3. Bandeja de aprobación", icon: ClipboardCheck },
  { id: "crear_ia", label: "4. Crear con IA", icon: Sparkles },
  { id: "conocimiento", label: "5. Centro de conocimiento", icon: BookOpen },
  { id: "estudio", label: "6. Estudio creativo", icon: Palette },
  { id: "campanas", label: "7. Campañas", icon: FolderKanban },
  { id: "multimedia", label: "8. Biblioteca multimedia", icon: ImageIcon },
  { id: "redes", label: "9. Redes conectadas", icon: Share2 },
  { id: "automatizaciones", label: "10. Automatizaciones", icon: Workflow },
  { id: "analitica", label: "11. Analítica", icon: BarChart3 },
  { id: "usuarios", label: "12. Usuarios", icon: Users },
  { id: "configuracion", label: "13. Configuración Master", icon: Settings },
];

const AGENT_PIPELINE = [
  "1. Investigador",
  "2. Marca (RAG)",
  "3. Estratega",
  "4. Copywriter",
  "5. Creativo",
  "6. Productor",
  "7. Verificador Factual",
  "8. Editor",
  "9. Plataforma",
  "10. Programador",
  "11. Analista",
  "12. Supervisor (Determinista)",
];

export default function DashboardShell() {
  const [activeNav, setActiveNav] = useState<NavSection>("hoy");
  const [organizations] = useState<Organization[]>(INITIAL_ORGANIZATIONS);
  const [activeOrgId, setActiveOrgId] = useState<string>(INITIAL_ORGANIZATIONS[0].id);
  const [brands] = useState<Brand[]>(INITIAL_BRANDS);
  const [activeBrandId, setActiveBrandId] = useState<string>(INITIAL_BRANDS[0].id);
  const [activeRole, setActiveRole] = useState<UserRole>("owner");

  const [facts, setFacts] = useState<KnowledgeFact[]>(INITIAL_FACTS);
  const [campaigns, setCampaigns] = useState<Campaign[]>(INITIAL_CAMPAIGNS);
  const [items, setItems] = useState<ContentItem[]>(INITIAL_CONTENT_ITEMS);
  const [policies, setPolicies] = useState<Record<string, ApprovalPolicy>>(INITIAL_POLICIES);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [bannerMsg, setBannerMsg] = useState<string>("");

  // Approval filters & editing
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState<string>("");

  // Knowledge form
  const [newFactClaim, setNewFactClaim] = useState<string>("");
  const [newFactSource, setNewFactSource] = useState<string>("");
  const [newFactCategory, setNewFactCategory] = useState<string>("institucional");
  const [newFactOwner, setNewFactOwner] = useState<string>("Dirección de Comunicación");

  // AI Creator form
  const [aiPlatform, setAiPlatform] = useState<SocialPlatform>("instagram");
  const [aiFormat, setAiFormat] = useState<ContentFormat>("vertical_post");
  const [aiCategory, setAiCategory] = useState<string>("institucional");
  const [aiTopic, setAiTopic] = useState<string>("");
  const [aiDraftText, setAiDraftText] = useState<string>("");
  const [aiHashtags, setAiHashtags] = useState<string>("#UNIFREIRE #Educación");

  // Campaign form
  const [newCampName, setNewCampName] = useState<string>("");
  const [newCampObj, setNewCampObj] = useState<string>("");

  const activeOrg = useMemo(
    () => organizations.find((o) => o.id === activeOrgId) ?? organizations[0],
    [organizations, activeOrgId]
  );

  const orgBrands = useMemo(
    () => brands.filter((b) => b.organizationId === activeOrg.id),
    [brands, activeOrg.id]
  );

  const activeBrand = useMemo(
    () => orgBrands.find((b) => b.id === activeBrandId) ?? orgBrands[0],
    [orgBrands, activeBrandId]
  );

  // Strict multi-tenant filtered projections
  const orgFacts = useMemo(
    () => facts.filter((f) => f.organizationId === activeOrg.id && f.brandId === activeBrand?.id),
    [facts, activeOrg.id, activeBrand?.id]
  );

  const orgItems = useMemo(
    () => items.filter((i) => i.organizationId === activeOrg.id && i.brandId === activeBrand?.id),
    [items, activeOrg.id, activeBrand?.id]
  );

  const orgCampaigns = useMemo(
    () => campaigns.filter((c) => c.organizationId === activeOrg.id && c.brandId === activeBrand?.id),
    [campaigns, activeOrg.id, activeBrand?.id]
  );

  const orgAssets = useMemo(
    () => mediaAssets.filter((m) => m.organizationId === activeOrg.id && m.brandId === activeBrand?.id),
    [mediaAssets, activeOrg.id, activeBrand?.id]
  );

  const orgLogs = useMemo(
    () => auditLogs.filter((l) => l.organizationId === activeOrg.id),
    [auditLogs, activeOrg.id]
  );

  const activePolicy = policies[activeOrg.id] ?? INITIAL_POLICIES.org_unifreire_01;

  const logAudit = (
    actorType: AuditLogEntry["actorType"],
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
    summary: string
  ) => {
    setAuditLogs((prev) => [
      {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        organizationId: activeOrg.id,
        actorType,
        actorId,
        action,
        entityType,
        entityId,
        summary,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleSwitchOrg = (orgId: string) => {
    setActiveOrgId(orgId);
    const firstBrand = brands.find((b) => b.organizationId === orgId);
    if (firstBrand) setActiveBrandId(firstBrand.id);
    setBannerMsg(`Tenant activo cambiado. Todos los datos visibles están aislados para la organización seleccionada.`);
  };

  const handleAddFact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFactClaim.trim() || !newFactSource.trim() || !activeBrand) return;
    if (!hasPermission(activeRole, "knowledge:write")) {
      setBannerMsg("Tu rol actual no tiene permiso para registrar hechos en el Centro de Conocimiento.");
      return;
    }

    const created: KnowledgeFact = {
      id: `fact_${Date.now()}`,
      organizationId: activeOrg.id,
      brandId: activeBrand.id,
      category: newFactCategory,
      claim: newFactClaim.trim(),
      factType: "documented_fact",
      verificationStatus: hasPermission(activeRole, "knowledge:approve") ? "approved" : "pending",
      sourceLabel: newFactSource.trim(),
      ownerName: newFactOwner.trim() || "Responsable Institucional",
      validFrom: new Date().toISOString(),
      validUntil: null,
      usagePermission: "public_marketing",
      updatedAt: new Date().toISOString(),
    };

    setFacts((prev) => [created, ...prev]);
    logAudit("human", activeRole, "knowledge.fact_created", "knowledge_fact", created.id, `Hecho registrado (${created.verificationStatus}): ${created.claim.slice(0, 60)}`);
    setNewFactClaim("");
    setNewFactSource("");
    setBannerMsg("Hecho registrado en UNIFREIRE Brand Knowledge Engine con trazabilidad.");
  };

  const handleGenerateVerifiedDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBrand) return;

    const approvedFacts = orgFacts.filter((f) => isFactCurrentlyValid(f));
    const baseText =
      aiDraftText.trim() ||
      (approvedFacts.length > 0
        ? `[Borrador basado en fuente verificada] ${aiTopic ? `${aiTopic}: ` : ""}${approvedFacts[0].claim}`
        : `Dato no disponible en Centro de Conocimiento para "${aiTopic || "este tema"}". Carga una fuente aprobada antes de publicar.`);

    const report = verifyDraftAgainstKnowledge(activeOrg.id, activeBrand.id, baseText, facts);
    const hashtags = aiHashtags
      .split(/\s+/)
      .map((h) => h.trim())
      .filter(Boolean);

    const specCheck = validatePlatformSpecs({
      platform: aiPlatform,
      format: aiFormat,
      caption: baseText,
      hashtags,
    });

    const hash = computeContentHash({
      caption: baseText,
      hashtags,
      targetPlatform: aiPlatform,
    });

    const newItem: ContentItem = {
      id: `cnt_${Date.now()}`,
      organizationId: activeOrg.id,
      brandId: activeBrand.id,
      campaignId: orgCampaigns[0]?.id,
      campaignName: orgCampaigns[0]?.name ?? "Sin campaña",
      targetPlatform: aiPlatform,
      format: aiFormat,
      category: aiCategory,
      internalStatus:
        report.unverifiedClaims.length > 0 || !specCheck.valid
          ? "pending_verification"
          : "pending_approval",
      scheduledFor: new Date(Date.now() + 86400 * 1000).toISOString(),
      versions: [
        {
          id: `ver_${Date.now()}_1`,
          versionNumber: 1,
          caption: baseText,
          hashtags,
          evidenceFactIds: report.verifiedFactsUsed.map((f) => f.id),
          unverifiedClaims: [...report.unverifiedClaims, ...specCheck.errors],
          contentHash: hash,
          createdByActor: "Pipeline 12 Agentes (Verificador + Plataforma)",
          createdAt: new Date().toISOString(),
        },
      ],
      approvalEvents: [],
    };

    setItems((prev) => [newItem, ...prev]);
    logAudit(
      "ai_agent",
      "pipeline_12_agents",
      "content.draft_generated",
      "content_item",
      newItem.id,
      `Borrador generado para ${aiPlatform} (${newItem.internalStatus}). Alertas: ${newItem.versions[0].unverifiedClaims.length}`
    );
    setAiDraftText("");
    setActiveNav("aprobacion");
    setBannerMsg(
      report.unverifiedClaims.length > 0
        ? `Borrador enviado con BLOQUEO DE VERIFICACIÓN: se detectaron ${report.unverifiedClaims.length} afirmaciones sin evidencia vigente.`
        : "Borrador verificado y enviado a la Bandeja de Aprobación."
    );
  };

  const handleApproveDecision = (
    item: ContentItem,
    decision: "approved" | "rejected" | "changes_requested"
  ) => {
    assertTenantScope(activeOrg.id, item.organizationId, "content_item");
    if (!hasPermission(activeRole, "content:approve")) {
      setBannerMsg("Acceso denegado: tu rol actual no puede aprobar ni rechazar publicaciones.");
      return;
    }

    const latest = item.versions[item.versions.length - 1];
    if (!latest) return;

    if (decision === "approved" && latest.unverifiedClaims.length > 0) {
      setBannerMsg("No se puede aprobar mientras existan afirmaciones sin respaldo en el Centro de Conocimiento.");
      return;
    }

    const policyEval = evaluateAutonomyPolicy({
      policy: activePolicy,
      item,
      version: latest,
      hasValidSource: latest.evidenceFactIds.length > 0,
      isInformationCurrent: true,
      isFormatCompatible: validatePlatformSpecs({
        platform: item.targetPlatform,
        format: item.format,
        caption: latest.caption,
        hashtags: latest.hashtags,
      }).valid,
      isAccountAuthorized: true,
      isDuplicate: false,
      currentHourLocal: new Date().getHours(),
      postsScheduledToday: 0,
    });

    const nextStatus =
      decision === "approved"
        ? "approved"
        : decision === "rejected"
          ? "cancelled"
          : "draft";

    setItems((prev) =>
      prev.map((it) =>
        it.id === item.id
          ? {
              ...it,
              internalStatus: nextStatus,
              approvalEvents: [
                ...it.approvalEvents,
                {
                  id: `apv_${Date.now()}`,
                  organizationId: activeOrg.id,
                  contentItemId: item.id,
                  contentVersionId: latest.id,
                  contentHash: latest.contentHash,
                  decision,
                  actorUserId: `user_${activeRole}`,
                  actorName: `Usuario (${activeRole})`,
                  targetPlatform: item.targetPlatform,
                  ruleApplied: policyEval.ruleApplied,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : it
      )
    );

    logAudit(
      "human",
      activeRole,
      `approval.${decision}`,
      "content_item",
      item.id,
      `Decisión "${decision}" sobre v${latest.versionNumber} (${item.targetPlatform}) bajo regla ${policyEval.ruleApplied}.`
    );
    setBannerMsg(`Decisión "${decision}" registrada con auditoría inmutable.`);
  };

  const handleSaveEdit = (item: ContentItem) => {
    const latest = item.versions[item.versions.length - 1];
    if (!latest) return;
    const updated = applyContentEdit(activeOrg.id, item, `Editor (${activeRole})`, {
      caption: editCaption,
      title: latest.title,
      hashtags: latest.hashtags,
      mediaDataUrl: latest.mediaDataUrl,
    });
    setItems((prev) => prev.map((it) => (it.id === item.id ? updated : it)));
    logAudit(
      "human",
      activeRole,
      "content.edited_version",
      "content_item",
      item.id,
      `Nueva versión v${updated.versions.length} creada; cualquier aprobación previa fue invalidada automáticamente.`
    );
    setEditingItemId(null);
    setBannerMsg("Contenido editado: si estaba aprobado, la aprobación anterior fue invalidada automáticamente.");
  };

  const handleDownloadPack = async (item: ContentItem) => {
    if (!activeBrand) return;
    const { blob, fileName } = await buildManualPublishZip(item, activeBrand.name);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    logAudit(
      "human",
      activeRole,
      "manual_export.zip_downloaded",
      "content_item",
      item.id,
      `Paquete manual ${fileName} descargado para publicación independiente ($0).`
    );
    setBannerMsg(`Paquete "${fileName}" descargado. Súbelo independientemente a ${item.targetPlatform.toUpperCase()}.`);
  };

  const handleMarkPublishedManually = (item: ContentItem) => {
    setItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, internalStatus: "published" } : it))
    );
    logAudit(
      "human",
      activeRole,
      "manual_export.marked_published",
      "content_item",
      item.id,
      `El usuario confirmó publicación manual independiente en ${item.targetPlatform}.`
    );
    setBannerMsg("Pieza marcada como publicada manualmente por el usuario.");
  };

  const handleAttachStudioAsset = (dataUrl: string, mimeType: string) => {
    const firstItem = orgItems[0];
    if (!firstItem) return;
    const latest = firstItem.versions[firstItem.versions.length - 1];
    if (!latest) return;
    const updated = applyContentEdit(activeOrg.id, firstItem, "Estudio Creativo", {
      caption: latest.caption,
      title: latest.title,
      hashtags: latest.hashtags,
      mediaDataUrl: dataUrl,
    });
    updated.versions[updated.versions.length - 1].mediaMimeType = mimeType;
    setItems((prev) => prev.map((it) => (it.id === firstItem.id ? updated : it)));
  };

  const filteredItems = orgItems.filter((i) =>
    platformFilter === "all" ? true : i.targetPlatform === platformFilter
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Sidebar 13 modules */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-950 text-slate-100 md:flex">
        <div className="border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />
            <div>
              <p className="text-sm font-bold tracking-tight">UNIFREIRE AI</p>
              <p className="text-[11px] text-slate-400">Social Publisher · Modo $0</p>
            </div>
          </div>
        </div>

        {/* Tenant & Brand Switcher */}
        <div className="space-y-2 border-b border-slate-800 px-4 py-3 text-xs">
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Organización (Tenant)
            </label>
            <select
              value={activeOrg.id}
              onChange={(e) => handleSwitchOrg(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Marca activa
            </label>
            <select
              value={activeBrand?.id ?? ""}
              onChange={(e) => setActiveBrandId(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
            >
              {orgBrands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3 text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
            <Lock className="h-3.5 w-3.5" /> Modo Personal / Exportación $0
          </div>
          <p className="mt-1">Sin contraseñas de redes. Descarga ZIP y sube independientemente.</p>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col">
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3.5">
          <div className="flex items-center gap-3">
            <select
              aria-label="Navegación móvil"
              value={activeNav}
              onChange={(e) => setActiveNav(e.target.value as NavSection)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-semibold md:hidden"
            >
              {MENU_ITEMS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                {activeBrand?.name ?? activeOrg.name}
              </h1>
              <p className="text-xs text-slate-500">
                Tenant: <code className="rounded bg-slate-100 px-1 py-0.5">{activeOrg.slug}</code> ·
                Política: <span className="font-semibold text-blue-700">{activePolicy.autonomyMode}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Rol simulado RBAC:</span>
            <select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as UserRole)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-800"
            >
              <option value="owner">Owner (Control total)</option>
              <option value="admin">Admin</option>
              <option value="approver">Approver</option>
              <option value="editor">Editor (sin aprobar)</option>
              <option value="analyst">Analyst (solo lectura)</option>
            </select>
          </div>
        </header>

        {bannerMsg && (
          <div className="mx-5 mt-4 flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900">
            <span>{bannerMsg}</span>
            <button
              type="button"
              onClick={() => setBannerMsg("")}
              className="text-xs font-bold text-blue-700 hover:underline"
            >
              Cerrar
            </button>
          </div>
        )}

        <main className="flex-1 p-5 md:p-7">
          {/* 1. HOY */}
          {activeNav === "hoy" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">Por aprobar</p>
                  <p className="mt-1 text-3xl font-bold text-amber-600">
                    {orgItems.filter((i) => i.internalStatus === "pending_approval" || i.internalStatus === "pending_verification").length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">Aprobados para descarga</p>
                  <p className="mt-1 text-3xl font-bold text-emerald-600">
                    {orgItems.filter((i) => i.internalStatus === "approved").length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">Hechos verificados</p>
                  <p className="mt-1 text-3xl font-bold text-blue-700">
                    {orgFacts.filter((f) => isFactCurrentlyValid(f)).length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">Costo operativo actual</p>
                  <p className="mt-1 text-3xl font-bold text-slate-900">$0</p>
                  <p className="text-[11px] text-slate-500">100% Open-Source · Exportación manual</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-bold text-slate-900">Flujo rápido en Modo Personal ($0)</h2>
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setActiveNav("conocimiento")}
                    className="rounded-lg border border-slate-200 p-4 text-left hover:border-blue-400 hover:bg-blue-50/40"
                  >
                    <p className="text-xs font-bold text-blue-700">Paso 1</p>
                    <p className="mt-1 text-sm font-semibold">Cargar Conocimiento</p>
                    <p className="mt-1 text-xs text-slate-600">Registra hechos institucionales vigentes para cero invenciones.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveNav("crear_ia")}
                    className="rounded-lg border border-slate-200 p-4 text-left hover:border-blue-400 hover:bg-blue-50/40"
                  >
                    <p className="text-xs font-bold text-blue-700">Paso 2</p>
                    <p className="mt-1 text-sm font-semibold">Generar y Verificar</p>
                    <p className="mt-1 text-xs text-slate-600">Redacta y valida automáticamente contra fuentes y specs de red.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveNav("estudio")}
                    className="rounded-lg border border-slate-200 p-4 text-left hover:border-blue-400 hover:bg-blue-50/40"
                  >
                    <p className="text-xs font-bold text-blue-700">Paso 3</p>
                    <p className="mt-1 text-sm font-semibold">Diseñar en Estudio 2D</p>
                    <p className="mt-1 text-xs text-slate-600">Crea pieza en Fabric.js o importa recurso legal de Envato/Magnific.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveNav("aprobacion")}
                    className="rounded-lg border border-slate-200 p-4 text-left hover:border-blue-400 hover:bg-blue-50/40"
                  >
                    <p className="text-xs font-bold text-blue-700">Paso 4</p>
                    <p className="mt-1 text-sm font-semibold">Aprobar y Descargar ZIP</p>
                    <p className="mt-1 text-xs text-slate-600">Aprueba la versión final y descarga tu paquete listo para subir.</p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. CALENDARIO */}
          {activeNav === "calendario" && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Calendario Editorial ({activeBrand?.name})</h2>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                {orgItems.length === 0 ? (
                  <p className="text-sm text-slate-500">No hay publicaciones programadas para esta marca.</p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {orgItems.map((it) => {
                      const latest = it.versions[it.versions.length - 1];
                      return (
                        <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                          <div>
                            <span className="mr-2 rounded bg-slate-100 px-2 py-0.5 text-xs font-bold uppercase text-slate-700">
                              {it.targetPlatform}
                            </span>
                            <span className="text-sm font-semibold">{latest?.caption.slice(0, 90)}...</span>
                            <p className="text-xs text-slate-500">
                              Programado: {it.scheduledFor ? new Date(it.scheduledFor).toLocaleString("es-MX") : "Sin fecha"} · Estado: <strong>{it.internalStatus}</strong>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDownloadPack(it)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            <Download className="h-3.5 w-3.5" /> Descargar ZIP
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. BANDEJA DE APROBACIÓN */}
          {activeNav === "aprobacion" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">Centro de Aprobación Editorial</h2>
                  <p className="text-sm text-slate-600">
                    Toda aprobación queda auditada con hash de versión. Si editas el texto después de aprobar, la aprobación previa se invalida automáticamente.
                  </p>
                </div>
                <select
                  value={platformFilter}
                  onChange={(e) => setPlatformFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="all">Todas las redes</option>
                  <option value="facebook">Facebook</option>
                  <option value="instagram">Instagram</option>
                  <option value="tiktok">TikTok</option>
                </select>
              </div>

              {filteredItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No hay piezas en bandeja para esta marca/filtro. Ve a &ldquo;Crear con IA&rdquo; para generar una nueva pieza verificada.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredItems.map((item) => {
                    const latest = item.versions[item.versions.length - 1];
                    const approvedValid = hasValidApprovalForCurrentVersion(item);
                    return (
                      <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold uppercase text-blue-800">
                                {item.targetPlatform}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                {item.format} · {item.category}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                  item.internalStatus === "approved" || item.internalStatus === "published"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : item.internalStatus === "pending_verification"
                                      ? "bg-red-100 text-red-800"
                                      : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {item.internalStatus}
                              </span>
                              <span className="text-xs text-slate-400">
                                v{latest?.versionNumber} · {latest?.contentHash}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500">Campaña: {item.campaignName}</p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleApproveDecision(item, "approved")}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Aprobar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApproveDecision(item, "changes_requested")}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                            >
                              Solicitar cambios
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApproveDecision(item, "rejected")}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Rechazar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItemId(item.id);
                                setEditCaption(latest?.caption ?? "");
                              }}
                              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Editar texto
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDownloadPack(item)}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                            >
                              <Download className="h-3.5 w-3.5" /> Descargar ZIP ($0)
                            </button>
                            {approvedValid && (
                              <button
                                type="button"
                                onClick={() => handleMarkPublishedManually(item)}
                                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                              >
                                Marcar publicada manualmente
                              </button>
                            )}
                          </div>
                        </div>

                        {editingItemId === item.id ? (
                          <div className="mt-4 space-y-2">
                            <textarea
                              rows={4}
                              value={editCaption}
                              onChange={(e) => setEditCaption(e.target.value)}
                              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(item)}
                                className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white"
                              >
                                Guardar nueva versión (invalida aprobación previa)
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingItemId(null)}
                                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
                            <div className="space-y-2 md:col-span-8">
                              <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3.5 text-sm text-slate-800">
                                {latest?.caption}
                              </p>
                              <p className="text-xs font-medium text-blue-700">
                                {latest?.hashtags.join(" ")}
                              </p>
                              {latest && latest.unverifiedClaims.length > 0 && (
                                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                                  <p className="flex items-center gap-1 font-bold">
                                    <FileWarning className="h-4 w-4" /> Bloqueo del Agente Verificador:
                                  </p>
                                  <ul className="mt-1 list-disc pl-4">
                                    {latest.unverifiedClaims.map((u, idx) => (
                                      <li key={idx}>{u}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                            <div className="md:col-span-4">
                              {latest?.mediaDataUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={latest.mediaDataUrl}
                                  alt="Vista previa creativa"
                                  className="max-h-56 w-full rounded-lg border border-slate-200 object-contain bg-slate-100"
                                />
                              ) : (
                                <div className="flex h-36 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                                  Sin pieza visual adjunta.
                                  <button
                                    type="button"
                                    onClick={() => setActiveNav("estudio")}
                                    className="mt-2 font-semibold text-blue-700 hover:underline"
                                  >
                                    Crear en Estudio Creativo →
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {item.approvalEvents.length > 0 && (
                          <div className="mt-4 border-t border-slate-100 pt-3">
                            <p className="text-xs font-bold text-slate-600">Historial de aprobaciones y auditoría:</p>
                            <ul className="mt-1 space-y-1 text-xs text-slate-500">
                              {item.approvalEvents.map((ev) => (
                                <li key={ev.id}>
                                  <strong>{ev.decision.toUpperCase()}</strong> por {ev.actorName} ({new Date(ev.createdAt).toLocaleString("es-MX")}) — regla <code>{ev.ruleApplied}</code> {ev.comment ? `· ${ev.comment}` : ""}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 4. CREAR CON IA */}
          {activeNav === "crear_ia" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleGenerateVerifiedDraft}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7"
              >
                <h2 className="text-xl font-bold">Crear con IA + Verificador Factual</h2>
                <p className="text-sm text-slate-600">
                  Redacta o genera contenido adaptado por red. El <strong>Agente Verificador</strong> bloquea automáticamente cualquier precio, porcentaje, fecha o certificación que no exista vigente en el Centro de Conocimiento.
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Red destino</label>
                    <select
                      value={aiPlatform}
                      onChange={(e) => setAiPlatform(e.target.value as SocialPlatform)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="facebook">Facebook</option>
                      <option value="instagram">Instagram</option>
                      <option value="tiktok">TikTok</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Formato</label>
                    <select
                      value={aiFormat}
                      onChange={(e) => setAiFormat(e.target.value as ContentFormat)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="square_post">Publicación cuadrada (1:1)</option>
                      <option value="vertical_post">Publicación vertical (4:5)</option>
                      <option value="story">Story (9:16)</option>
                      <option value="reel">Reel (9:16)</option>
                      <option value="short_video">Video corto / TikTok</option>
                      <option value="carousel">Carrusel</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Categoría editorial</label>
                    <select
                      value={aiCategory}
                      onChange={(e) => setAiCategory(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="institucional">Institucional</option>
                      <option value="comunicado_oficial">Comunicado oficial (Aprob. obligatoria)</option>
                      <option value="admisiones">Admisiones (Aprob. obligatoria)</option>
                      <option value="precios">Precios / Becas (Aprob. obligatoria)</option>
                      <option value="educativo">Educativo</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Tema u objetivo</label>
                  <input
                    type="text"
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    placeholder="Ej. Invitación a sesión informativa sobre enfoque humanista"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Copy (déjalo vacío para generar desde hechos verificados o prueba escribiendo un precio inventado como $999 para ver el bloqueo)
                  </label>
                  <textarea
                    rows={5}
                    value={aiDraftText}
                    onChange={(e) => setAiDraftText(e.target.value)}
                    placeholder="Escribe o pega el borrador para pasarlo por el Verificador Factual y el Validador de Plataforma..."
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Hashtags</label>
                  <input
                    type="text"
                    value={aiHashtags}
                    onChange={(e) => setAiHashtags(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  <Sparkles className="h-4 w-4" /> Ejecutar verificación y enviar a Bandeja
                </button>
              </form>

              <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
                <h3 className="text-base font-bold">Orquestación de los 12 Agentes IA</h3>
                <p className="text-xs text-slate-600">
                  Arquitectura preparada para conectar <strong>Ollama (local $0)</strong> o <strong>Gemini/Groq Free Tier</strong> sin vendor lock-in. Ningún agente puede auto-aprobar contenido.
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {AGENT_PIPELINE.map((agent) => (
                    <div
                      key={agent}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                    >
                      <Layers className="h-3.5 w-3.5 text-blue-600" />
                      {agent}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 5. CENTRO DE CONOCIMIENTO */}
          {activeNav === "conocimiento" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold">UNIFREIRE Brand Knowledge Engine</h2>
                <p className="text-sm text-slate-600">
                  Biblioteca verificable aislada por organización y marca. Registra fuentes oficiales, responsables y vigencias para impedir que la IA invente datos.
                </p>
              </div>

              <form
                onSubmit={handleAddFact}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-12"
              >
                <div className="md:col-span-12">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Hecho institucional verificable
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={newFactClaim}
                    onChange={(e) => setNewFactClaim(e.target.value)}
                    placeholder="Ej. Inicio de clases ciclo 2027-1 confirmado para el 18 de enero según calendario oficial."
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Fuente exacta</label>
                  <input
                    type="text"
                    required
                    value={newFactSource}
                    onChange={(e) => setNewFactSource(e.target.value)}
                    placeholder="Ej. Calendario Escolar Oficial PDF v2"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Categoría</label>
                  <select
                    value={newFactCategory}
                    onChange={(e) => setNewFactCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="institucional">Institucional</option>
                    <option value="admisiones">Admisiones</option>
                    <option value="precios">Precios / Becas</option>
                    <option value="carreras">Carreras y Programas</option>
                    <option value="certificaciones">Certificaciones</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Responsable</label>
                  <input
                    type="text"
                    value={newFactOwner}
                    onChange={(e) => setNewFactOwner(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex items-end md:col-span-2">
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                  >
                    <Plus className="h-4 w-4" /> Registrar
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {orgFacts.map((fact) => (
                  <div key={fact.id} className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold uppercase text-slate-700">
                          {fact.category}
                        </span>
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                          {fact.verificationStatus}
                        </span>
                        <span className="text-xs text-slate-500">Tipo: {fact.factType}</span>
                      </div>
                      <span className="text-xs text-slate-500">Responsable: {fact.ownerName}</span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-slate-900">{fact.claim}</p>
                    <p className="mt-1 text-xs text-slate-500">Fuente: {fact.sourceLabel}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. ESTUDIO CREATIVO */}
          {activeNav === "estudio" && activeBrand && (
            <CreativeStudio
              brand={activeBrand}
              organizationId={activeOrg.id}
              onSaveToLibrary={(asset) => {
                setMediaAssets((prev) => [asset, ...prev]);
                logAudit("human", activeRole, "media.asset_created", "media_asset", asset.id, `Asset "${asset.fileName}" guardado (${asset.licenseSource}).`);
              }}
              onAttachToContent={handleAttachStudioAsset}
            />
          )}

          {/* 7. CAMPAÑAS */}
          {activeNav === "campanas" && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold">Campañas de Marketing</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCampName.trim() || !activeBrand) return;
                  const c: Campaign = {
                    id: `camp_${Date.now()}`,
                    organizationId: activeOrg.id,
                    brandId: activeBrand.id,
                    name: newCampName.trim(),
                    objective: newCampObj.trim() || "Posicionamiento orgánico",
                    category: "institucional",
                    status: "active",
                    startsAt: new Date().toISOString().slice(0, 10),
                    endsAt: "2027-06-30",
                  };
                  setCampaigns((prev) => [c, ...prev]);
                  setNewCampName("");
                  setNewCampObj("");
                  setBannerMsg(`Campaña "${c.name}" creada.`);
                }}
                className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4"
              >
                <input
                  type="text"
                  required
                  value={newCampName}
                  onChange={(e) => setNewCampName(e.target.value)}
                  placeholder="Nombre de la campaña"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={newCampObj}
                  onChange={(e) => setNewCampObj(e.target.value)}
                  placeholder="Objetivo principal"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  Crear campaña
                </button>
              </form>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {orgCampaigns.map((c) => (
                  <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900">{c.name}</h3>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        {c.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{c.objective}</p>
                    <p className="mt-2 text-xs text-slate-400">
                      Vigencia: {c.startsAt} → {c.endsAt}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. BIBLIOTECA MULTIMEDIA */}
          {activeNav === "multimedia" && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Biblioteca Multimedia Aislada ({activeBrand?.name})</h2>
              {orgAssets.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  Aún no hay archivos en esta marca. Exporta una pieza desde el Estudio Creativo o importa imágenes de Envato/Magnific.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {orgAssets.map((a) => (
                    <div key={a.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={a.dataUrl} alt={a.fileName} className="h-44 w-full bg-slate-100 object-contain" />
                      <div className="p-3 text-xs">
                        <p className="truncate font-bold text-slate-900">{a.fileName}</p>
                        <p className="text-slate-500">
                          Origen: <code>{a.licenseSource}</code> · {a.mimeType}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 9. REDES CONECTADAS */}
          {activeNav === "redes" && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Redes Conectadas (Modo Personal / Exportación Manual $0)</h2>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
                <strong>Estado actual:</strong> Operando en <strong>Modo Personal con Exportación Manual ($0)</strong>. No se almacenan contraseñas ni se pagan agregadores externos. La arquitectura de adaptadores (<code>SocialProvider</code>) está lista para conectar las APIs oficiales gratuitas de Meta y TikTok cuando decidas activar publicación directa.
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {(["facebook", "instagram", "tiktok"] as SocialPlatform[]).map((net) => (
                  <div key={net} className="rounded-xl border border-slate-200 bg-white p-5">
                    <h3 className="text-base font-bold uppercase">{net}</h3>
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      Activo: Exportación ZIP + Validación de Specs ($0)
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      API Oficial Directa ($0): Pendiente de activación voluntaria (requiere OAuth oficial + App Review gratuito).
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. AUTOMATIZACIONES */}
          {activeNav === "automatizaciones" && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Autonomía Mixta y Reglas de Aprobación</h2>
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Modo de autonomía para {activeOrg.name}
                  </label>
                  <select
                    value={activePolicy.autonomyMode}
                    onChange={(e) => {
                      if (!hasPermission(activeRole, "policy:write")) {
                        setBannerMsg("Solo Owner/Admin puede modificar las políticas de autonomía.");
                        return;
                      }
                      const nextMode = e.target.value as ApprovalPolicy["autonomyMode"];
                      setPolicies((prev) => ({
                        ...prev,
                        [activeOrg.id]: {
                          ...activePolicy,
                          autonomyMode: nextMode,
                          authorizedByUserId: `user_${activeRole}`,
                          updatedAt: new Date().toISOString(),
                        },
                      }));
                      logAudit("human", activeRole, "policy.updated", "approval_policy", activeOrg.id, `Modo de autonomía cambiado a ${nextMode}.`);
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold"
                  >
                    <option value="manual_always">1. Aprobación humana obligatoria para todo (Recomendado)</option>
                    <option value="mixed">2. Modelo mixto (categorías autorizadas con 9/9 checks)</option>
                    <option value="auto_allowed_categories">3. Automático en categorías autorizadas (sensibles siempre bloqueadas)</option>
                  </select>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Categorías bloqueadas a aprobación humana obligatoria por defecto
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activePolicy.mandatoryHumanCategories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-800 ring-1 ring-red-200"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 11. ANALÍTICA */}
          {activeNav === "analitica" && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Analítica Transparente (Cero Datos Inventados)</h2>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                <strong>Política de integridad analítica:</strong> En Modo Personal / Exportación Manual ($0) no se muestran impresiones, alcance ni conversiones simuladas. Las métricas oficiales (Meta Media Views, Instagram Insights y TikTok Display API) se habilitarán únicamente cuando conectes cuentas autorizadas vía API oficial.
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">CALCULADO INTERNO</span>
                  <p className="mt-2 text-2xl font-bold">{orgItems.length}</p>
                  <p className="text-xs text-slate-500">Piezas producidas en esta marca</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">OFICIAL API · NO DISPONIBLE</span>
                  <p className="mt-2 text-2xl font-bold text-slate-400">—</p>
                  <p className="text-xs text-slate-500">Media Views (Facebook / Instagram)</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">OFICIAL API · NO DISPONIBLE</span>
                  <p className="mt-2 text-2xl font-bold text-slate-400">—</p>
                  <p className="text-xs text-slate-500">TikTok Views / Likes / Shares</p>
                </div>
              </div>
            </div>
          )}

          {/* 12. USUARIOS */}
          {activeNav === "usuarios" && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold">Usuarios, Roles RBAC y Multi-Tenancy</h2>
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Building2 className="h-4 w-4 text-blue-700" />
                  Organización activa: {activeOrg.name} (<code>{activeOrg.id}</code>)
                </div>
                <p className="text-xs text-slate-600">
                  Cambia de organización en el selector lateral izquierdo para verificar que marcas, hechos de conocimiento, campañas, biblioteca y auditoría están completamente aislados entre tenants.
                </p>
              </div>
            </div>
          )}

          {/* 13. CONFIGURACIÓN MASTER */}
          {activeNav === "configuracion" && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold">Configuración Master y Registro de Auditoría</h2>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-slate-900">Registro inmutable de auditoría ({orgLogs.length} eventos)</h3>
                <div className="mt-3 divide-y divide-slate-100 text-xs">
                  {orgLogs.map((log) => (
                    <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div>
                        <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono font-bold text-slate-700">
                          {log.action}
                        </span>
                        <span className="text-slate-800">{log.summary}</span>
                      </div>
                      <span className="text-slate-400">
                        {log.actorType}:{log.actorId} · {new Date(log.createdAt).toLocaleString("es-MX")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
