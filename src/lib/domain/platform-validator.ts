import type { SocialPlatform } from "@/lib/social/types";
import type { ContentFormat } from "./types";

export interface PlatformValidationInput {
  platform: SocialPlatform;
  format: ContentFormat;
  caption: string;
  title?: string;
  hashtags: string[];
  mediaMimeType?: string;
  mediaCount?: number;
}

export interface PlatformValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  recommendedRatio: string;
}

const RECOMMENDED_RATIOS: Record<ContentFormat, string> = {
  square_post: "1:1 (1080x1080)",
  vertical_post: "4:5 (1080x1350)",
  story: "9:16 (1080x1920)",
  reel: "9:16 (1080x1920)",
  short_video: "9:16 (1080x1920)",
  carousel: "4:5 o 1:1 (1080x1350 / 1080x1080)",
  infographic: "4:5 (1080x1350)",
};

/**
 * Agente de Plataforma — Validador técnico basado en especificaciones reales 2026
 * de Meta Graph API (Facebook), Instagram Platform API y TikTok Content Posting API.
 */
export function validatePlatformSpecs(input: PlatformValidationInput): PlatformValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const fullCaptionLength =
    input.caption.length +
    (input.hashtags.length > 0 ? 1 + input.hashtags.join(" ").length : 0);

  if (!input.caption.trim()) {
    errors.push("El copy principal no puede estar vacío.");
  }

  if (input.platform === "instagram") {
    if (fullCaptionLength > 2200) {
      errors.push(`Instagram permite máximo 2,200 caracteres en caption (actual: ${fullCaptionLength}).`);
    }
    if (input.hashtags.length > 30) {
      errors.push(`Instagram permite máximo 30 hashtags (actual: ${input.hashtags.length}).`);
    }
    if (input.format === "carousel" && (input.mediaCount ?? 1) > 20) {
      errors.push("Instagram API soporta máximo 20 elementos por carrusel.");
    }
    if (input.mediaMimeType && input.mediaMimeType === "image/png") {
      warnings.push("Instagram Graph API recomienda JPEG para Feed/Carrusel; al exportar desde el Estudio convierte a JPEG.");
    }
  }

  if (input.platform === "tiktok") {
    if (input.title && input.title.length > 90) {
      errors.push(`TikTok Photo/Video restringe el título a 90 caracteres (actual: ${input.title.length}).`);
    }
    if (fullCaptionLength > 4000) {
      errors.push(`TikTok permite máximo 4,000 caracteres en descripción (actual: ${fullCaptionLength}).`);
    }
    if (
      (input.format === "carousel" || input.format === "square_post" || input.format === "vertical_post") &&
      input.mediaMimeType === "image/png"
    ) {
      errors.push("TikTok Photo Post NO soporta formato PNG; debe exportarse como JPEG o WebP.");
    }
    if (input.format === "carousel" && (input.mediaCount ?? 1) > 35) {
      errors.push("TikTok Photo Post admite máximo 35 imágenes.");
    }
  }

  if (input.platform === "facebook") {
    if (fullCaptionLength > 63206) {
      errors.push("El texto excede el límite de Facebook Pages (63,206 caracteres).");
    }
    if (input.hashtags.length > 10) {
      warnings.push("En Facebook se recomiendan entre 2 y 5 hashtags para mejor legibilidad orgánica.");
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    recommendedRatio: RECOMMENDED_RATIOS[input.format],
  };
}
