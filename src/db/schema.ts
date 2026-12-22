import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * UNIFREIRE AI SOCIAL PUBLISHER — Multi-Tenant PostgreSQL Schema (Drizzle ORM)
 * 26 entidades core con aislamiento estricto por organization_id + soporte RLS.
 */

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: text("plan").notNull().default("personal_free"),
  timezone: text("timezone").notNull().default("America/Mexico_City"),
  aiProviderConfig: jsonb("ai_provider_config").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const roles = pgTable("roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  isSystem: boolean("is_system").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const permissions = pgTable("permissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  description: text("description").notNull(),
});

export const organizationMembers = pgTable(
  "organization_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    email: text("email").notNull(),
    displayName: text("display_name").notNull(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("org_members_org_user_uidx").on(t.organizationId, t.userId),
    index("org_members_org_idx").on(t.organizationId),
  ]
);

export const brands = pgTable(
  "brands",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    toneOfVoice: text("tone_of_voice").notNull().default("Profesional, cercano y verificable"),
    primaryColor: text("primary_color").notNull().default("#1E3A8A"),
    secondaryColor: text("secondary_color").notNull().default("#0F766E"),
    logoAssetId: uuid("logo_asset_id"),
    guidelines: jsonb("guidelines").$type<Record<string, unknown>>().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("brands_org_slug_uidx").on(t.organizationId, t.slug),
    index("brands_org_idx").on(t.organizationId),
  ]
);

export const socialAccounts = pgTable(
  "social_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    platform: text("platform").notNull(), // facebook | instagram | tiktok
    accountName: text("account_name").notNull(),
    externalAccountId: text("external_account_id"),
    publishingMode: text("publishing_mode").notNull().default("manual_export"), // manual_export | official_api
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("social_accounts_org_brand_idx").on(t.organizationId, t.brandId)]
);

export const socialConnections = pgTable(
  "social_connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    socialAccountId: uuid("social_account_id")
      .notNull()
      .references(() => socialAccounts.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(), // manual_export | meta_graph | instagram_platform | tiktok_content_posting
    scopes: jsonb("scopes").$type<string[]>().default([]),
    status: text("status").notNull().default("disconnected"),
    connectedByUserId: text("connected_by_user_id"),
    connectedAt: timestamp("connected_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [index("social_connections_org_idx").on(t.organizationId)]
);

export const oauthCredentials = pgTable(
  "oauth_credentials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    socialConnectionId: uuid("social_connection_id")
      .notNull()
      .references(() => socialConnections.id, { onDelete: "cascade" }),
    encryptedAccessToken: text("encrypted_access_token").notNull(),
    encryptedRefreshToken: text("encrypted_refresh_token"),
    ivHex: text("iv_hex").notNull(),
    authTagHex: text("auth_tag_hex").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("oauth_credentials_org_idx").on(t.organizationId)]
);

export const knowledgeSources = pgTable(
  "knowledge_sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    sourceType: text("source_type").notNull(), // pdf | docx | xlsx | image | video | url | manual
    sourceUrlOrKey: text("source_url_or_key"),
    category: text("category").notNull().default("institucional"),
    ownerUserId: text("owner_user_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("knowledge_sources_org_brand_idx").on(t.organizationId, t.brandId)]
);

export const knowledgeDocuments = pgTable(
  "knowledge_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => knowledgeSources.id, { onDelete: "cascade" }),
    extractedText: text("extracted_text").notNull(),
    checksumSha256: text("checksum_sha256").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("knowledge_documents_org_idx").on(t.organizationId)]
);

export const knowledgeFacts = pgTable(
  "knowledge_facts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    documentId: uuid("document_id").references(() => knowledgeDocuments.id, { onDelete: "set null" }),
    category: text("category").notNull(),
    claim: text("claim").notNull(),
    factType: text("fact_type").notNull().default("documented_fact"), // documented_fact | source_claim | inference | creative_proposal | unavailable
    verificationStatus: text("verification_status").notNull().default("pending"), // pending | approved | deprecated | expired
    sourceLabel: text("source_label").notNull(),
    ownerUserId: text("owner_user_id").notNull(),
    validFrom: timestamp("valid_from", { withTimezone: true }).defaultNow().notNull(),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    usagePermission: text("usage_permission").notNull().default("public_marketing"),
    restrictions: text("restrictions"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("knowledge_facts_org_brand_status_idx").on(t.organizationId, t.brandId, t.verificationStatus)]
);

export const campaigns = pgTable(
  "campaigns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    objective: text("objective").notNull(),
    category: text("category").notNull().default("institucional"),
    status: text("status").notNull().default("draft"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("campaigns_org_brand_idx").on(t.organizationId, t.brandId)]
);

export const contentIdeas = pgTable(
  "content_ideas",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    campaignId: uuid("campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    angle: text("angle").notNull(),
    targetPlatforms: jsonb("target_platforms").$type<string[]>().notNull(),
    status: text("status").notNull().default("proposed"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("content_ideas_org_idx").on(t.organizationId)]
);

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    width: integer("width"),
    height: integer("height"),
    storageKey: text("storage_key").notNull(),
    licenseSource: text("license_source").notNull().default("owned"), // owned | envato_user_import | magnific_user_import | creative_studio
    createdByUserId: text("created_by_user_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("media_assets_org_brand_idx").on(t.organizationId, t.brandId)]
);

export const contentItems = pgTable(
  "content_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    campaignId: uuid("campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
    targetPlatform: text("target_platform").notNull(), // facebook | instagram | tiktok
    format: text("format").notNull(), // square_post | vertical_post | story | reel | short_video | carousel | infographic
    category: text("category").notNull().default("institucional"),
    internalStatus: text("internal_status").notNull().default("draft"),
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
    currentVersionId: uuid("current_version_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("content_items_org_status_idx").on(t.organizationId, t.internalStatus)]
);

export const contentVersions = pgTable(
  "content_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    contentItemId: uuid("content_item_id")
      .notNull()
      .references(() => contentItems.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    caption: text("caption").notNull(),
    hashtags: jsonb("hashtags").$type<string[]>().default([]),
    mediaAssetIds: jsonb("media_asset_ids").$type<string[]>().default([]),
    evidenceFactIds: jsonb("evidence_fact_ids").$type<string[]>().default([]),
    unverifiedClaimsCount: integer("unverified_claims_count").notNull().default(0),
    contentHashSha256: text("content_hash_sha256").notNull(),
    createdByActor: text("created_by_actor").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("content_versions_org_item_idx").on(t.organizationId, t.contentItemId)]
);

export const approvalPolicies = pgTable(
  "approval_policies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id").references(() => brands.id, { onDelete: "cascade" }),
    autonomyMode: text("autonomy_mode").notNull().default("manual_always"), // manual_always | auto_allowed_categories | mixed
    mandatoryHumanCategories: jsonb("mandatory_human_categories")
      .$type<string[]>()
      .notNull()
      .default(["comunicado_oficial", "precios", "promociones", "admisiones", "datos_sensibles"]),
    allowedAutoCategories: jsonb("allowed_auto_categories").$type<string[]>().notNull().default([]),
    authorizedByUserId: text("authorized_by_user_id").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("approval_policies_org_idx").on(t.organizationId)]
);

export const approvalEvents = pgTable(
  "approval_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    contentItemId: uuid("content_item_id")
      .notNull()
      .references(() => contentItems.id, { onDelete: "cascade" }),
    contentVersionId: uuid("content_version_id")
      .notNull()
      .references(() => contentVersions.id, { onDelete: "cascade" }),
    contentHashSha256: text("content_hash_sha256").notNull(),
    decision: text("decision").notNull(), // approved | rejected | changes_requested | invalidated
    actorUserId: text("actor_user_id").notNull(),
    targetPlatform: text("target_platform").notNull(),
    ruleApplied: text("rule_applied").notNull(),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("approval_events_org_item_idx").on(t.organizationId, t.contentItemId)]
);

export const publishingJobs = pgTable(
  "publishing_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    contentItemId: uuid("content_item_id")
      .notNull()
      .references(() => contentItems.id, { onDelete: "cascade" }),
    socialAccountId: uuid("social_account_id").references(() => socialAccounts.id, { onDelete: "set null" }),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    deliveryMode: text("delivery_mode").notNull().default("manual_export"), // manual_export | official_api
    internalStatus: text("internal_status").notNull().default("scheduled"),
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }).notNull(),
    timezone: text("timezone").notNull().default("America/Mexico_City"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("publishing_jobs_org_status_idx").on(t.organizationId, t.internalStatus)]
);

export const publishingAttempts = pgTable(
  "publishing_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    publishingJobId: uuid("publishing_job_id")
      .notNull()
      .references(() => publishingJobs.id, { onDelete: "cascade" }),
    attemptNumber: integer("attempt_number").notNull(),
    status: text("status").notNull(),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    executedAt: timestamp("executed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("publishing_attempts_org_job_idx").on(t.organizationId, t.publishingJobId)]
);

export const externalPublications = pgTable(
  "external_publications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    publishingJobId: uuid("publishing_job_id")
      .notNull()
      .references(() => publishingJobs.id, { onDelete: "cascade" }),
    platform: text("platform").notNull(),
    externalPostId: text("external_post_id"),
    externalStatus: text("external_status").notNull(),
    permalink: text("permalink"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (t) => [index("external_publications_org_idx").on(t.organizationId)]
);

export const analyticsSnapshots = pgTable(
  "analytics_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    externalPublicationId: uuid("external_publication_id")
      .notNull()
      .references(() => externalPublications.id, { onDelete: "cascade" }),
    dataOrigin: text("data_origin").notNull(), // official_api | calculated | unavailable
    metricsJson: jsonb("metrics_json").$type<Record<string, number | null>>().notNull(),
    capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("analytics_snapshots_org_idx").on(t.organizationId)]
);

export const automationRules = pgTable(
  "automation_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id").references(() => brands.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    enabled: boolean("enabled").notNull().default(false),
    conditionsJson: jsonb("conditions_json").$type<Record<string, unknown>>().notNull(),
    createdByUserId: text("created_by_user_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("automation_rules_org_idx").on(t.organizationId)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    actorType: text("actor_type").notNull(), // human | ai_agent | system
    actorId: text("actor_id").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("audit_logs_org_created_idx").on(t.organizationId, t.createdAt)]
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    planCode: text("plan_code").notNull().default("personal_free"),
    status: text("status").notNull().default("active"),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("subscriptions_org_idx").on(t.organizationId)]
);

export const usageRecords = pgTable(
  "usage_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    metric: text("metric").notNull(), // ai_generations | manual_exports | api_publishes | storage_mb
    quantity: integer("quantity").notNull().default(1),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("usage_records_org_metric_idx").on(t.organizationId, t.metric)]
);
