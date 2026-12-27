export const PRESET_SCHEMA_VERSION = 1;
export const PROMPT_HISTORY_KEY = "venice-prompt-history-v1";
export const MAX_PROMPT_HISTORY = 20;

const ALLOWED_FORMATS = new Set(["webp", "png", "jpeg"]);

export interface GenerationPreset {
  prompt: string;
  negativePrompt: string;
  model: string;
  width: number;
  height: number;
  steps: number;
  cfgScale: number;
  seed: number;
  seedLocked: boolean;
  variants: number;
  format: string;
  stylePreset: string;
  safeMode: boolean;
  hideWatermark: boolean;
  embedExifMetadata: boolean;
  loraStrength: number;
}

export interface PromptHistoryEntry {
  id: string;
  createdAt: string;
  preset: GenerationPreset;
}

export const DEFAULT_PRESET: GenerationPreset = {
  prompt: "",
  negativePrompt: "",
  model: "hidream",
  width: 1024,
  height: 1024,
  steps: 20,
  cfgScale: 7.5,
  seed: 0,
  seedLocked: false,
  variants: 1,
  format: "webp",
  stylePreset: "none",
  safeMode: true,
  hideWatermark: false,
  embedExifMetadata: false,
  loraStrength: 50,
};

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function clampGrid(value: unknown, min: number, max: number, step: number, fallback: number): number {
  const clamped = clampNumber(value, min, max, fallback);
  return Math.round(clamped / step) * step;
}

/**
 * Normalize and allowlist-copy a generation preset so sensitive fields
 * (such as API keys or bearer tokens) can never be stored or exported.
 */
export function sanitizePreset(input: Record<string, unknown> | null | undefined): GenerationPreset {
  const src = input && typeof input === "object" ? input : {};
  const rawFormat = typeof src.format === "string" ? src.format.toLowerCase().trim() : "";
  const rawModel = typeof src.model === "string" ? src.model.trim() : "";
  const rawStyle = typeof src.stylePreset === "string" ? src.stylePreset.trim() : "";

  return {
    prompt: typeof src.prompt === "string" ? src.prompt : DEFAULT_PRESET.prompt,
    negativePrompt: typeof src.negativePrompt === "string" ? src.negativePrompt : DEFAULT_PRESET.negativePrompt,
    model: rawModel || DEFAULT_PRESET.model,
    width: clampGrid(src.width, 256, 1280, 16, DEFAULT_PRESET.width),
    height: clampGrid(src.height, 256, 1280, 16, DEFAULT_PRESET.height),
    steps: Math.round(clampNumber(src.steps, 1, 50, DEFAULT_PRESET.steps)),
    cfgScale: Math.round(clampNumber(src.cfgScale, 0.1, 20, DEFAULT_PRESET.cfgScale) * 10) / 10,
    seed: Math.round(clampNumber(src.seed, -999999999, 999999999, DEFAULT_PRESET.seed)),
    seedLocked: typeof src.seedLocked === "boolean" ? src.seedLocked : DEFAULT_PRESET.seedLocked,
    variants: Math.round(clampNumber(src.variants, 1, 4, DEFAULT_PRESET.variants)),
    format: ALLOWED_FORMATS.has(rawFormat) ? rawFormat : DEFAULT_PRESET.format,
    stylePreset: rawStyle || DEFAULT_PRESET.stylePreset,
    safeMode: typeof src.safeMode === "boolean" ? src.safeMode : DEFAULT_PRESET.safeMode,
    hideWatermark: typeof src.hideWatermark === "boolean" ? src.hideWatermark : DEFAULT_PRESET.hideWatermark,
    embedExifMetadata: typeof src.embedExifMetadata === "boolean" ? src.embedExifMetadata : DEFAULT_PRESET.embedExifMetadata,
    loraStrength: Math.round(clampNumber(src.loraStrength, 0, 100, DEFAULT_PRESET.loraStrength)),
  };
}

export function serializePreset(input: Record<string, unknown>, exportedAt?: string): string {
  const payload = {
    version: PRESET_SCHEMA_VERSION,
    exportedAt: exportedAt || new Date().toISOString(),
    preset: sanitizePreset(input),
  };
  return JSON.stringify(payload, null, 2);
}

export function parsePresetJson(raw: string): GenerationPreset {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Preset file is not valid JSON.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Preset JSON must be an object.");
  }
  const obj = parsed as Record<string, unknown>;
  const candidate = obj.preset && typeof obj.preset === "object" && !Array.isArray(obj.preset)
    ? (obj.preset as Record<string, unknown>)
    : obj;
  if (typeof candidate.prompt !== "string" && typeof candidate.model !== "string") {
    throw new Error("Preset JSON does not contain generation settings.");
  }
  return sanitizePreset(candidate);
}

export function readPromptHistory(raw: string | null): PromptHistoryEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const entries: PromptHistoryEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      const preset = sanitizePreset((rec.preset as Record<string, unknown>) || rec);
      if (!preset.prompt.trim()) continue;
      entries.push({
        id: typeof rec.id === "string" && rec.id ? rec.id : String(entries.length),
        createdAt: typeof rec.createdAt === "string" ? rec.createdAt : "",
        preset,
      });
      if (entries.length >= MAX_PROMPT_HISTORY) break;
    }
    return entries;
  } catch {
    return [];
  }
}

export function appendPromptHistory(
  existing: PromptHistoryEntry[],
  input: Record<string, unknown>,
  now?: string,
): PromptHistoryEntry[] {
  const preset = sanitizePreset(input);
  const trimmed = preset.prompt.trim();
  if (!trimmed) return existing.slice(0, MAX_PROMPT_HISTORY);
  const cleanPreset: GenerationPreset = { ...preset, prompt: trimmed };
  const deduped = existing.filter(
    (entry) =>
      entry.preset.prompt !== cleanPreset.prompt ||
      entry.preset.model !== cleanPreset.model ||
      entry.preset.seed !== cleanPreset.seed,
  );
  const stamp = now || new Date().toISOString();
  const next: PromptHistoryEntry = {
    id: stamp + "-" + Math.floor(Math.random() * 10000),
    createdAt: stamp,
    preset: cleanPreset,
  };
  return [next, ...deduped].slice(0, MAX_PROMPT_HISTORY);
}
