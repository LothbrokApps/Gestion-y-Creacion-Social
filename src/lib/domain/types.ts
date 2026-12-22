import { z } from "zod";
import type { SocialPlatform } from "@/lib/social/types";

export const FactTypeSchema = z.enum([
  "documented_fact",
  "source_claim",
  "inference",
  "creative_proposal",
  "unavailable",
]);
export type FactType = z.infer<typeof FactTypeSchema>;

export const VerificationStatusSchema = z.enum([
  "pending",
  "approved",
  "deprecated",
  "expired",
]);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const InternalContentStatusSchema = z.enum([
  "draft",
  "pending_verification",
  "pending_approval",
  "approved",
  "scheduled",
  "queued",
  "publishing",
  "submitted",
  "published",
  "failed",
  "cancelled",
  "expired",
]);
export type InternalContentStatus = z.infer<typeof InternalContentStatusSchema>;

export const ContentFormatSchema = z.enum([
  "square_post",
  "vertical_post",
  "story",
  "reel",
  "short_video",
  "carousel",
  "infographic",
]);
export type ContentFormat = z.infer<typeof ContentFormatSchema>;

export const AutonomyModeSchema = z.enum([
  "manual_always",
  "auto_allowed_categories",
  "mixed",
]);
export type AutonomyMode = z.infer<typeof AutonomyModeSchema>;

export const UserRoleSchema = z.enum([
  "owner",
  "admin",
  "approver",
  "editor",
  "analyst",
  "viewer",
]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export interface Organization {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  mode: "personal_manual_free" | "saas_multi_tenant";
}

export interface Brand {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  toneOfVoice: string;
  primaryColor: string;
  secondaryColor: string;
}

export interface KnowledgeFact {
  id: string;
  organizationId: string;
  brandId: string;
  category: string;
  claim: string;
  factType: FactType;
  verificationStatus: VerificationStatus;
  sourceLabel: string;
  ownerName: string;
  validFrom: string;
  validUntil: string | null;
  usagePermission: string;
  restrictions?: string;
  updatedAt: string;
}

export interface ContentVersion {
  id: string;
  versionNumber: number;
  caption: string;
  title?: string;
  hashtags: string[];
  mediaDataUrl?: string;
  mediaMimeType?: string;
  evidenceFactIds: string[];
  unverifiedClaims: string[];
  contentHash: string;
  createdByActor: string;
  createdAt: string;
}

export interface ApprovalEvent {
  id: string;
  organizationId: string;
  contentItemId: string;
  contentVersionId: string;
  contentHash: string;
  decision: "approved" | "rejected" | "changes_requested" | "invalidated";
  actorUserId: string;
  actorName: string;
  targetPlatform: SocialPlatform;
  ruleApplied: string;
  comment?: string;
  createdAt: string;
}

export interface ContentItem {
  id: string;
  organizationId: string;
  brandId: string;
  campaignId?: string;
  campaignName?: string;
  targetPlatform: SocialPlatform;
  format: ContentFormat;
  category: string;
  internalStatus: InternalContentStatus;
  scheduledFor?: string;
  versions: ContentVersion[];
  approvalEvents: ApprovalEvent[];
}

export interface ApprovalPolicy {
  organizationId: string;
  brandId?: string;
  autonomyMode: AutonomyMode;
  mandatoryHumanCategories: string[];
  allowedAutoCategories: string[];
  allowedHoursStart: number;
  allowedHoursEnd: number;
  maxPostsPerDay: number;
  authorizedByUserId: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  organizationId: string;
  actorType: "human" | "ai_agent" | "system";
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface Campaign {
  id: string;
  organizationId: string;
  brandId: string;
  name: string;
  objective: string;
  category: string;
  status: "draft" | "active" | "paused" | "completed";
  startsAt: string;
  endsAt: string;
}

export interface MediaAssetItem {
  id: string;
  organizationId: string;
  brandId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  dataUrl: string;
  licenseSource: "owned" | "envato_user_import" | "magnific_user_import" | "creative_studio";
  createdAt: string;
}
