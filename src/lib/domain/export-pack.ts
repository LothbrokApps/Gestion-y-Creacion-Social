import JSZip from "jszip";
import type { ContentItem } from "./types";
import { validatePlatformSpecs } from "./platform-validator";

/**
 * Modo Personal / Exportación Manual ($0):
 * Empaqueta el contenido aprobado + pieza creativa en un archivo .zip listo para
 * que el usuario descargue y publique de forma independiente en Facebook, Instagram o TikTok.
 */
export async function buildManualPublishZip(
  item: ContentItem,
  brandName: string
): Promise<{ blob: Blob; fileName: string }> {
  const latest = item.versions[item.versions.length - 1];
  if (!latest) {
    throw new Error("No existe una versión de contenido para exportar.");
  }

  const validation = validatePlatformSpecs({
    platform: item.targetPlatform,
    format: item.format,
    caption: latest.caption,
    title: latest.title,
    hashtags: latest.hashtags,
    mediaMimeType: latest.mediaMimeType,
  });

  const zip = new JSZip();

  const fullText = [
    latest.title ? `TÍTULO:\n${latest.title}\n` : "",
    `COPY LISTO PARA PEGAR (${item.targetPlatform.toUpperCase()}):\n${latest.caption}\n`,
    latest.hashtags.length > 0 ? `HASHTAGS:\n${latest.hashtags.join(" ")}\n` : "",
  ]
    .filter(Boolean)
    .join("\n");

  zip.file("01_copy_listo_para_publicar.txt", fullText);

  const guide = [
    `UNIFREIRE AI SOCIAL PUBLISHER — GUÍA DE PUBLICACIÓN MANUAL ($0)`,
    `Marca: ${brandName}`,
    `Red destino: ${item.targetPlatform.toUpperCase()}`,
    `Formato: ${item.format} (Relación recomendada: ${validation.recommendedRatio})`,
    `Estado editorial: ${item.internalStatus}`,
    `Versión: v${latest.versionNumber} (Hash: ${latest.contentHash})`,
    ``,
    `VERIFICACIÓN TÉCNICA:`,
    validation.valid ? "- OK: Cumple especificaciones de la plataforma." : `- ERRORES: ${validation.errors.join(" | ")}`,
    validation.warnings.length > 0 ? `- AVISOS: ${validation.warnings.join(" | ")}` : "- Sin advertencias.",
    ``,
    `PASOS PARA SUBIR INDEPENDIENTEMENTE:`,
    `1. Abre la app o web oficial de ${item.targetPlatform.toUpperCase()} con tu cuenta.`,
    `2. Sube el archivo visual incluido en esta carpeta (si aplica).`,
    `3. Copia y pega el texto de "01_copy_listo_para_publicar.txt".`,
    `4. Regresa a UNIFREIRE AI Publisher y marca la pieza como "Publicada manualmente".`,
  ].join("\n");

  zip.file("02_guia_publicacion_manual.txt", guide);

  zip.file(
    "03_trazabilidad_auditoria.json",
    JSON.stringify(
      {
        organizationId: item.organizationId,
        brandId: item.brandId,
        contentItemId: item.id,
        versionNumber: latest.versionNumber,
        contentHash: latest.contentHash,
        targetPlatform: item.targetPlatform,
        format: item.format,
        evidenceFactIds: latest.evidenceFactIds,
        unverifiedClaims: latest.unverifiedClaims,
        approvalEvents: item.approvalEvents,
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );

  if (latest.mediaDataUrl && latest.mediaDataUrl.includes(",")) {
    const [header, base64] = latest.mediaDataUrl.split(",");
    const ext = header.includes("jpeg") || header.includes("jpg") ? "jpg" : "png";
    zip.file(`04_pieza_creativa_${item.targetPlatform}.${ext}`, base64, { base64: true });
  }

  const blob = await zip.generateAsync({ type: "blob" });
  const safeSlug = `${brandName}_${item.targetPlatform}_v${latest.versionNumber}`
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_");

  return { blob, fileName: `${safeSlug}.zip` };
}
