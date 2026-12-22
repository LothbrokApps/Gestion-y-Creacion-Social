"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Download,
  ExternalLink,
  ImagePlus,
  Layers,
  Palette,
  RefreshCw,
  Sparkles,
  Type,
  Upload,
} from "lucide-react";
import type { Brand, MediaAssetItem } from "@/lib/domain/types";

interface CreativeStudioProps {
  brand: Brand;
  organizationId: string;
  onSaveToLibrary: (asset: MediaAssetItem) => void;
  onAttachToContent?: (dataUrl: string, mimeType: string) => void;
}

type FormatPreset = {
  id: string;
  label: string;
  width: number;
  height: number;
  previewWidth: number;
  previewHeight: number;
};

const FORMAT_PRESETS: FormatPreset[] = [
  { id: "square", label: "1:1 Cuadrado (1080×1080)", width: 1080, height: 1080, previewWidth: 420, previewHeight: 420 },
  { id: "vertical", label: "4:5 Vertical Feed (1080×1350)", width: 1080, height: 1350, previewWidth: 360, previewHeight: 450 },
  { id: "story", label: "9:16 Story / Reel / TikTok (1080×1920)", width: 1080, height: 1920, previewWidth: 270, previewHeight: 480 },
];

export default function CreativeStudio({
  brand,
  organizationId,
  onSaveToLibrary,
  onAttachToContent,
}: CreativeStudioProps) {
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fabricRef = useRef<any>(null);

  const [preset, setPreset] = useState<FormatPreset>(FORMAT_PRESETS[0]);
  const [bgColor, setBgColor] = useState<string>(brand.primaryColor || "#1E3A8A");
  const [accentColor, setAccentColor] = useState<string>(brand.secondaryColor || "#0F766E");
  const [headline, setHeadline] = useState<string>("Formación con sentido humano");
  const [subtext, setSubtext] = useState<string>(brand.name);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [magnificPrompt, setMagnificPrompt] = useState<string>(
    `Editorial photography for ${brand.name}, modern university campus, warm natural daylight, clean composition, high resolution`
  );
  const [envatoQuery, setEnvatoQuery] = useState<string>("university students modern campus minimal");

  useEffect(() => {
    setBgColor(brand.primaryColor || "#1E3A8A");
    setAccentColor(brand.secondaryColor || "#0F766E");
    setSubtext(brand.name);
  }, [brand]);

  const initTemplate = async (targetPreset: FormatPreset, bg: string, accent: string, title: string, sub: string) => {
    if (!canvasElRef.current) return;
    const fabric = await import("fabric");

    if (fabricRef.current) {
      fabricRef.current.dispose();
      fabricRef.current = null;
    }

    const canvas = new fabric.Canvas(canvasElRef.current, {
      width: targetPreset.previewWidth,
      height: targetPreset.previewHeight,
      backgroundColor: bg,
      preserveObjectStacking: true,
    });

    const accentBar = new fabric.Rect({
      left: 24,
      top: targetPreset.previewHeight - 92,
      width: targetPreset.previewWidth - 48,
      height: 68,
      rx: 12,
      ry: 12,
      fill: accent,
      opacity: 0.92,
    });

    const titleObj = new fabric.Textbox(title, {
      left: 28,
      top: 48,
      width: targetPreset.previewWidth - 56,
      fontSize: 28,
      fontWeight: "bold",
      fill: "#FFFFFF",
      fontFamily: "system-ui, sans-serif",
    });

    const subObj = new fabric.Textbox(sub, {
      left: 40,
      top: targetPreset.previewHeight - 72,
      width: targetPreset.previewWidth - 80,
      fontSize: 16,
      fontWeight: "600",
      fill: "#F8FAFC",
      fontFamily: "system-ui, sans-serif",
    });

    const badge = new fabric.Textbox("VERIFICADO · MODO PERSONAL $0", {
      left: 28,
      top: 20,
      width: targetPreset.previewWidth - 56,
      fontSize: 11,
      fontWeight: "700",
      fill: "#CBD5E1",
      fontFamily: "system-ui, sans-serif",
    });

    canvas.add(accentBar, badge, titleObj, subObj);
    canvas.renderAll();
    fabricRef.current = canvas;
  };

  useEffect(() => {
    void initTemplate(preset, bgColor, accentColor, headline, subtext);
    return () => {
      if (fabricRef.current) {
        fabricRef.current.dispose();
        fabricRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  const handleAddText = async () => {
    if (!fabricRef.current) return;
    const fabric = await import("fabric");
    const txt = new fabric.Textbox("Nuevo texto editable", {
      left: 36,
      top: 150,
      width: preset.previewWidth - 72,
      fontSize: 20,
      fill: "#FFFFFF",
      fontFamily: "system-ui, sans-serif",
    });
    fabricRef.current.add(txt);
    fabricRef.current.setActiveObject(txt);
    fabricRef.current.renderAll();
  };

  const handleImageFile = async (
    file: File,
    source: MediaAssetItem["licenseSource"] = "owned"
  ) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      if (!dataUrl || !fabricRef.current) return;
      const fabric = await import("fabric");
      const img = await fabric.FabricImage.fromURL(dataUrl);
      const scale = Math.min(
        (preset.previewWidth * 0.85) / (img.width || 400),
        (preset.previewHeight * 0.6) / (img.height || 400)
      );
      img.set({ left: 28, top: 110, scaleX: scale, scaleY: scale });
      fabricRef.current.add(img);
      fabricRef.current.setActiveObject(img);
      fabricRef.current.renderAll();

      onSaveToLibrary({
        id: `med_${Date.now()}`,
        organizationId,
        brandId: brand.id,
        fileName: file.name,
        mimeType: file.type || "image/png",
        sizeBytes: file.size,
        dataUrl,
        licenseSource: source,
        createdAt: new Date().toISOString(),
      });
      setStatusMsg(`Imagen "${file.name}" agregada al lienzo y guardada en Biblioteca (${source}).`);
    };
    reader.readAsDataURL(file);
  };

  const handleExport = (format: "jpeg" | "png", attach: boolean) => {
    if (!fabricRef.current) return;
    const multiplier = preset.width / preset.previewWidth;
    const dataUrl: string = fabricRef.current.toDataURL({
      format,
      quality: 0.92,
      multiplier,
    });
    const mimeType = format === "jpeg" ? "image/jpeg" : "image/png";
    const fileName = `${brand.slug}_${preset.id}_${Date.now()}.${format === "jpeg" ? "jpg" : "png"}`;

    onSaveToLibrary({
      id: `med_${Date.now()}`,
      organizationId,
      brandId: brand.id,
      fileName,
      mimeType,
      sizeBytes: Math.round((dataUrl.length * 3) / 4),
      width: preset.width,
      height: preset.height,
      dataUrl,
      licenseSource: "creative_studio",
      createdAt: new Date().toISOString(),
    });

    if (attach && onAttachToContent) {
      onAttachToContent(dataUrl, mimeType);
      setStatusMsg(`Pieza exportada (${preset.width}×${preset.height} ${format.toUpperCase()}) y adjuntada a la bandeja.`);
      return;
    }

    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = fileName;
    link.click();
    setStatusMsg(`Descargada "${fileName}" (${preset.width}×${preset.height} ${format.toUpperCase()}).`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Estudio Creativo 2D (Fabric.js MIT)</h2>
          <p className="text-sm text-slate-600">
            Edita textos, mueve elementos, importa imágenes o logotipos y exporta en JPEG/PNG real listo para Facebook, Instagram o TikTok.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExport("jpeg", false)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <Download className="h-4 w-4" /> Exportar JPG (IG/TikTok)
          </button>
          <button
            type="button"
            onClick={() => handleExport("png", false)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" /> Exportar PNG
          </button>
          {onAttachToContent && (
            <button
              type="button"
              onClick={() => handleExport("jpeg", true)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Layers className="h-4 w-4" /> Adjuntar a borrador activo
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Formato de salida
            </label>
            <select
              value={preset.id}
              onChange={(e) => {
                const found = FORMAT_PRESETS.find((p) => p.id === e.target.value);
                if (found) setPreset(found);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {FORMAT_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
                <Palette className="h-3.5 w-3.5" /> Fondo
              </label>
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-9 w-full cursor-pointer rounded border border-slate-300"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
                <Palette className="h-3.5 w-3.5" /> Acento
              </label>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="h-9 w-full cursor-pointer rounded border border-slate-300"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Titular principal</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Pie / Marca</label>
            <input
              type="text"
              value={subtext}
              onChange={(e) => setSubtext(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => void initTemplate(preset, bgColor, accentColor, headline, subtext)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Aplicar plantilla
            </button>
            <button
              type="button"
              onClick={() => void handleAddText()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Type className="h-3.5 w-3.5" /> Añadir texto
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <ImagePlus className="h-3.5 w-3.5" /> Subir logo/imagen
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleImageFile(f, "owned");
                }}
              />
            </label>
          </div>

          {/* Puente Legal Envato / Magnific */}
          <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Puente Legal de Navegador (Envato / Magnific)
            </div>
            <p className="text-xs text-indigo-900/80">
              Sin guardar contraseñas ni scraping. Abre tu sesión propia en una pestaña nueva, descarga el recurso y súbelo aquí con registro de origen.
            </p>
            <div className="space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={envatoQuery}
                  onChange={(e) => setEnvatoQuery(e.target.value)}
                  className="w-full rounded border border-indigo-200 bg-white px-2 py-1 text-xs"
                  placeholder="Búsqueda Envato Elements"
                />
                <a
                  href={`https://elements.envato.com/all-items/${encodeURIComponent(envatoQuery)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded bg-indigo-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-800"
                >
                  Envato <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={magnificPrompt}
                  onChange={(e) => setMagnificPrompt(e.target.value)}
                  className="w-full rounded border border-indigo-200 bg-white px-2 py-1 text-xs"
                  placeholder="Prompt para Magnific AI"
                />
                <a
                  href="https://magnific.ai/"
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => {
                    if (typeof navigator !== "undefined" && navigator.clipboard) {
                      void navigator.clipboard.writeText(magnificPrompt);
                      setStatusMsg("Prompt copiado al portapapeles para pegar en Magnific AI.");
                    }
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded bg-violet-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-violet-800"
                >
                  Magnific <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-indigo-400 bg-white py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-50">
                <Upload className="h-3.5 w-3.5" /> Importar archivo descargado de Envato / Magnific
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleImageFile(f, "envato_user_import");
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Live Canvas */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-100 p-6 lg:col-span-8">
          <div className="mb-3 text-xs font-medium text-slate-500">
            Lienzo interactivo — haz doble clic en los textos para editarlos o arrástralos libremente ({preset.width}×{preset.height}px al exportar)
          </div>
          <div className="overflow-hidden rounded-lg shadow-xl ring-1 ring-slate-300">
            <canvas ref={canvasElRef} />
          </div>
        </div>
      </div>
    </div>
  );
}
