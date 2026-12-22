export type SocialPlatform = "facebook" | "instagram" | "tiktok";

export type PublishingMode = "manual_export" | "official_api";

export interface SocialAccountRef {
  id: string;
  organizationId: string;
  brandId: string;
  platform: SocialPlatform;
  accountName: string;
  externalAccountId?: string;
  publishingMode: PublishingMode;
}

export interface PublishPayload {
  idempotencyKey: string;
  organizationId: string;
  contentItemId: string;
  versionNumber: number;
  platform: SocialPlatform;
  caption: string;
  hashtags: string[];
  mediaUrls: string[];
  format:
    | "square_post"
    | "vertical_post"
    | "story"
    | "reel"
    | "short_video"
    | "carousel"
    | "infographic";
}

export interface PublicationReceipt {
  deliveryMode: PublishingMode;
  externalPostId?: string;
  externalStatus:
    | "ready_for_manual_upload"
    | "IN_PROGRESS"
    | "FINISHED"
    | "PUBLISH_COMPLETE"
    | "FAILED";
  permalink?: string;
  verifiedAt: string;
}

export interface OAuthManager {
  getAuthorizationUrl(organizationId: string, state: string, redirectUri: string): string;
  exchangeCode(code: string, redirectUri: string): Promise<{ scopes: string[]; expiresInSec: number }>;
  revoke(connectionId: string): Promise<void>;
}

export interface MediaUploader {
  uploadMedia(organizationId: string, fileBuffer: Uint8Array, mimeType: string): Promise<{ mediaRef: string }>;
}

export interface ContentPublisher {
  publish(account: SocialAccountRef, payload: PublishPayload): Promise<PublicationReceipt>;
}

export interface PublicationStatusReader {
  getStatus(account: SocialAccountRef, externalPostId: string): Promise<PublicationReceipt>;
}

export interface InsightsProvider {
  fetchOfficialInsights(
    account: SocialAccountRef,
    externalPostId: string
  ): Promise<{
    dataOrigin: "official_api" | "unavailable";
    metrics: Record<string, number | null>;
    note?: string;
  }>;
}

export interface WebhookHandler {
  verifySignature(rawBody: string, signatureHeader: string): boolean;
}

/**
 * Interfaz maestra desacoplada: permite operar en Modo Personal Manual ($0) hoy
 * y activar adaptadores oficiales de Meta / Instagram / TikTok mañana sin reescribir el núcleo.
 */
export interface SocialProvider {
  readonly id: string;
  readonly platform: SocialPlatform;
  readonly mode: PublishingMode;
  readonly oauth?: OAuthManager;
  readonly mediaUploader?: MediaUploader;
  readonly publisher: ContentPublisher;
  readonly statusReader: PublicationStatusReader;
  readonly insights: InsightsProvider;
  readonly webhook?: WebhookHandler;
}

export function createManualExportProvider(platform: SocialPlatform): SocialProvider {
  return {
    id: `manual_export_${platform}`,
    platform,
    mode: "manual_export",
    publisher: {
      async publish(_account, payload) {
        return {
          deliveryMode: "manual_export",
          externalPostId: `manual-${payload.idempotencyKey}`,
          externalStatus: "ready_for_manual_upload",
          verifiedAt: new Date().toISOString(),
        };
      },
    },
    statusReader: {
      async getStatus(_account, externalPostId) {
        return {
          deliveryMode: "manual_export",
          externalPostId,
          externalStatus: "ready_for_manual_upload",
          verifiedAt: new Date().toISOString(),
        };
      },
    },
    insights: {
      async fetchOfficialInsights() {
        return {
          dataOrigin: "unavailable",
          metrics: { views: null, likes: null, comments: null, shares: null },
          note: "Modo Personal/Exportación Manual activo ($0). Las métricas oficiales estarán disponibles al conectar APIs oficiales.",
        };
      },
    },
  };
}
