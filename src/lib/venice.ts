export interface AspectRatio {
  id: string;
  label: string;
  width: number;
  height: number;
}

export interface DemoOptions {
  prompt: string;
  width: number;
  height: number;
  stylePreset?: string;
  seed?: number;
  variants?: number;
  model?: string;
}

export const API_URL = "https://api.venice.ai/api/v1/image/generate";

export const ASPECT_RATIOS: AspectRatio[] = [
  { id: "1:1", label: "Square", width: 1024, height: 1024 },
  { id: "16:9", label: "Landscape", width: 1280, height: 720 },
  { id: "9:16", label: "Portrait", width: 720, height: 1280 },
  { id: "4:3", label: "Classic", width: 1152, height: 864 },
  { id: "3:4", label: "Tall", width: 864, height: 1152 },
];

export interface ImageModelConstraints {
  promptCharacterLimit?: number;
  aspectRatios?: string[];
  defaultAspectRatio?: string;
  resolutions?: string[];
  defaultResolution?: string;
  qualities?: string[];
  defaultQuality?: string;
  steps?: { default?: number; max?: number };
}

export interface ImageModel {
  value: string;
  label: string;
  constraints?: ImageModelConstraints;
}

export interface TextModel {
  value: string;
  label: string;
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export const MODELS_URL = "https://api.venice.ai/api/v1/models?type=image";
export const TEXT_MODELS_URL = "https://api.venice.ai/api/v1/models?type=text";
export const CHAT_URL = "https://api.venice.ai/api/v1/chat/completions";

export const MODELS: ImageModel[] = [
  { value: "hidream", label: "HiDream" },
  { value: "venice-sd35", label: "Venice SD3.5" },
  { value: "lustify-sdxl", label: "Lustify SDXL" },
  { value: "lustify-v7", label: "Lustify V7" },
  { value: "qwen-image", label: "Qwen Image" },
  { value: "wai-Illustrious", label: "WAI Illustrious" },
];

export const STYLE_PRESETS: string[] = [
  "3D Model",
  "Analog Film",
  "Anime",
  "Cinematic",
  "Comic Book",
  "Digital Art",
  "Enhance",
  "Fantasy Art",
  "Isometric",
  "Line Art",
  "Low Poly",
  "Neon Punk",
  "Origami",
  "Photographic",
  "Pixel Art",
  "Texture",
];

export interface GenerateOptions {
  prompt: string;
  negativePrompt: string;
  model: string;
  width: number;
  height: number;
  steps: number;
  cfgScale: number;
  seed: number;
  variants: number;
  format: string;
  stylePreset: string;
  safeMode: boolean;
  hideWatermark: boolean;
  embedExifMetadata: boolean;
  loraStrength: number;
  modelConstraints?: ImageModelConstraints;
  resolution?: string;
  quality?: string;
}

export function resolveAspect(width: number, height: number): string | null {
  const match = ASPECT_RATIOS.find((a) => a.width === width && a.height === height);
  return match ? match.id : null;
}

export function resolveAspectRatioForModel(aspectRatios: string[], defaultRatio: string | undefined, width: number, height: number): string {
  if (!aspectRatios.length) return defaultRatio || "1:1";
  const preset = resolveAspect(width, height);
  if (preset && aspectRatios.includes(preset)) return preset;
  const target = width / height;
  let best = aspectRatios[0];
  let bestDiff = Number.POSITIVE_INFINITY;
  for (const ratio of aspectRatios) {
    const parts = String(ratio).split(":").map(Number);
    if (parts.length !== 2 || !parts[0] || !parts[1]) continue;
    const diff = Math.abs(Math.log((parts[0] / parts[1]) / target));
    if (diff < bestDiff) {
      bestDiff = diff;
      best = ratio;
    }
  }
  if (defaultRatio && aspectRatios.includes(defaultRatio) && bestDiff > 0.05) return defaultRatio;
  return best;
}

export function buildRequestPayload(options: GenerateOptions): Record<string, unknown> {
  const constraints = options.modelConstraints;
  const aspectRatios = constraints && Array.isArray(constraints.aspectRatios) ? constraints.aspectRatios : [];
  const isAspectModel = aspectRatios.length > 0;
  const payload: Record<string, unknown> = {
    prompt: options.prompt.trim(),
    negative_prompt: options.negativePrompt,
    model: options.model,
    seed: options.seed || undefined,
    variants: options.variants,
    format: options.format,
    safe_mode: options.safeMode,
    hide_watermark: options.hideWatermark,
    embed_exif_metadata: options.embedExifMetadata,
  };
  if (isAspectModel) {
    payload.aspect_ratio = resolveAspectRatioForModel(aspectRatios, constraints?.defaultAspectRatio, options.width, options.height);
    const resolutions = constraints?.resolutions || [];
    if (resolutions.length) {
      payload.resolution = options.resolution && resolutions.includes(options.resolution)
        ? options.resolution
        : (constraints?.defaultResolution || resolutions[0]);
    }
    const qualities = constraints?.qualities || [];
    if (qualities.length) {
      payload.quality = options.quality && qualities.includes(options.quality)
        ? options.quality
        : (constraints?.defaultQuality || qualities[0]);
    }
    const maxSteps = constraints?.steps?.max || 0;
    if (maxSteps > 0) payload.steps = Math.max(1, Math.min(options.steps, maxSteps));
  } else {
    payload.width = options.width;
    payload.height = options.height;
    const maxSteps = constraints?.steps?.max;
    if (typeof maxSteps === "number" && maxSteps > 0) {
      payload.steps = Math.max(1, Math.min(options.steps, maxSteps));
    } else if (!constraints || typeof maxSteps !== "number") {
      payload.steps = options.steps;
    }
    payload.cfg_scale = options.cfgScale;
    payload.lora_strength = options.loraStrength;
  }
  if (options.stylePreset && options.stylePreset !== "none") {
    payload.style_preset = options.stylePreset;
  }
  return payload;
}

export async function fetchImageModels(apiKey?: string): Promise<ImageModel[]> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (apiKey) headers.Authorization = "Bearer " + apiKey;
  const response = await fetch(MODELS_URL, { headers });
  if (!response.ok) throw new Error("Model list request failed: HTTP " + response.status);
  const data: unknown = await response.json();
  const entries = data && typeof data === "object" && Array.isArray((data as { data?: unknown }).data)
    ? ((data as { data: unknown[] }).data)
    : [];
  const live: ImageModel[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const id = typeof record.id === "string" ? record.id : "";
    if (!id || seen.has(id)) continue;
    const spec = record.model_spec && typeof record.model_spec === "object"
      ? (record.model_spec as Record<string, unknown>)
      : {};
    if (spec.offline === true) continue;
    seen.add(id);
    const name = typeof spec.name === "string" && spec.name.trim() ? spec.name.trim() : id;
    const constraints = spec.constraints && typeof spec.constraints === "object"
      ? (spec.constraints as ImageModelConstraints)
      : undefined;
    live.push({ value: id, label: name, constraints });
  }
  const legacy = MODELS.filter((m) => !seen.has(m.value));
  return [...legacy, ...live];
}

export async function fetchTextModels(apiKey?: string): Promise<TextModel[]> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (apiKey) headers.Authorization = "Bearer " + apiKey;
  const response = await fetch(TEXT_MODELS_URL, { headers });
  if (!response.ok) throw new Error("Text model list request failed: HTTP " + response.status);
  const data: unknown = await response.json();
  const entries = data && typeof data === "object" && Array.isArray((data as { data?: unknown }).data)
    ? ((data as { data: unknown[] }).data)
    : [];
  const models: TextModel[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const id = typeof record.id === "string" ? record.id : "";
    if (!id || seen.has(id)) continue;
    const spec = record.model_spec && typeof record.model_spec === "object"
      ? (record.model_spec as Record<string, unknown>)
      : {};
    if (spec.offline === true) continue;
    seen.add(id);
    const name = typeof spec.name === "string" && spec.name.trim() ? spec.name.trim() : id;
    models.push({ value: id, label: name });
  }
  return models;
}

export async function sendChatCompletion(apiKey: string, model: string, messages: ChatMessage[]): Promise<string> {
  const response = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, messages }),
  });
  const rawBody = await response.text();
  if (!response.ok) throw new Error(describeVeniceChatError(response.status, rawBody));
  let data: unknown;
  try {
    data = JSON.parse(rawBody);
  } catch {
    throw new Error("Venice returned a chat response that could not be read.");
  }
  const record = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const choices = Array.isArray(record.choices) ? record.choices : [];
  const first = choices[0] && typeof choices[0] === "object" ? (choices[0] as Record<string, unknown>) : {};
  const message = first.message && typeof first.message === "object" ? (first.message as Record<string, unknown>) : {};
  let content = message.content;
  if (Array.isArray(content)) {
    content = content.map((part) => {
      if (typeof part === "string") return part;
      if (part && typeof part === "object") {
        const text = (part as Record<string, unknown>).text;
        return typeof text === "string" ? text : "";
      }
      return "";
    }).join("");
  }
  if ((typeof content !== "string" || !content.trim()) && typeof message.reasoning_content === "string") {
    content = message.reasoning_content;
  }
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Venice returned an empty chat response. Try another model.");
  }
  return content.trim();
}

export function describeVeniceChatError(status: number, bodyText?: string): string {
  const detail = extractErrorDetail(bodyText || "");
  const suffix = detail ? " Details: " + detail : "";
  if (status === 400) {
    return "Venice rejected the chat request (400). Check the selected model and message." + suffix;
  }
  return describeVeniceError(status, bodyText);
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? current + " " + word : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
    if (lines.length === maxLines) break;
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (words.join(" ").length > lines.join(" ").length && lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = (last.length > maxChars - 1 ? last.slice(0, maxChars - 1) : last) + "...";
  }
  return lines;
}

export function buildDemoSvg(options: DemoOptions & { index?: number }): string {
  const width = Math.max(256, Math.min(2048, Math.round(options.width || 1024)));
  const height = Math.max(256, Math.min(2048, Math.round(options.height || 1024)));
  const index = options.index ?? 0;
  const prompt = (options.prompt || "Demo image").trim() || "Demo image";
  const seedKey = [prompt, options.stylePreset || "none", options.model || "hidream", options.seed || 0, index].join("|");
  const rand = mulberry32(hashString(seedKey));
  const baseHue = Math.floor(rand() * 360);
  const accentHue = (baseHue + 60 + Math.floor(rand() * 180)) % 360;
  const bg1 = "hsl(" + baseHue + ", 62%, 22%)";
  const bg2 = "hsl(" + accentHue + ", 68%, 46%)";
  const accent = "hsl(" + ((accentHue + 40) % 360) + ", 90%, 66%)";
  const shapeCount = 16;
  const shapes: string[] = [];
  for (let i = 0; i < shapeCount; i++) {
    const cx = Math.round(rand() * width);
    const cy = Math.round(rand() * height);
    const size = Math.round((0.06 + rand() * 0.24) * Math.min(width, height));
    const opacity = (0.12 + rand() * 0.4).toFixed(2);
    const hue = (baseHue + Math.floor(rand() * 180)) % 360;
    const color = "hsl(" + hue + ", 85%, " + Math.round(55 + rand() * 25) + "%)";
    if (rand() > 0.55) {
      shapes.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + Math.round(size / 2) + '" fill="' + color + '" opacity="' + opacity + '" />');
    } else {
      const rotation = Math.round(rand() * 90 - 45);
      shapes.push(
        '<rect x="' + (cx - Math.round(size / 2)) + '" y="' + (cy - Math.round(size / 2)) + '" width="' + size + '" height="' + size +
        '" rx="' + Math.round(size * 0.22) + '" fill="' + color + '" opacity="' + opacity +
        '" transform="rotate(' + rotation + ' ' + cx + ' ' + cy + ')" />'
      );
    }
  }
  const captionSize = Math.max(13, Math.round(Math.min(width, height) * 0.018));
  const titleSize = Math.max(18, Math.round(Math.min(width, height) * 0.032));
  const wrapped = wrapText(prompt, 46, 3);
  const textLines = wrapped
    .map((line, i) => '<text x="' + Math.round(width * 0.05) + '" y="' + Math.round(height - captionSize * (5.2 - i * 1.5)) +
      '" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="' + captionSize + '" fill="#ffffff" fill-opacity="0.92">' +
      escapeXml(line) + "</text>")
    .join("");
  const badge = escapeXml("DEMO - " + (options.model || "hidream") + (options.stylePreset && options.stylePreset !== "none" ? " - " + options.stylePreset : ""));
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="' + escapeXml("Demo image for: " + prompt) + '">' +
    '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + bg1 + '"/><stop offset="100%" stop-color="' + bg2 + '"/></linearGradient>' +
    '<radialGradient id="glow" cx="70%" cy="25%" r="75%"><stop offset="0%" stop-color="' + accent + '" stop-opacity="0.55"/><stop offset="100%" stop-color="' + accent + '" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="' + width + '" height="' + height + '" fill="url(#bg)"/>' +
    '<rect width="' + width + '" height="' + height + '" fill="url(#glow)"/>' +
    shapes.join("") +
    '<rect x="' + Math.round(width * 0.04) + '" y="' + Math.round(height * 0.06) + '" width="' + Math.round(width * 0.92) + '" height="' + Math.round(height * 1.02) + '" rx="' + Math.round(width * 0.02) + '" fill="#000000" fill-opacity="0.18"/>' +
    '<rect x="' + Math.round(width * 0.05) + '" y="' + Math.round(height * 0.07) + '" width="' + Math.round(width * 0.9) + '" height="' + Math.round(height * 0.16) + '" rx="' + Math.round(captionSize) + '" fill="#000000" fill-opacity="0.45"/>' +
    '<text x="' + Math.round(width * 0.05) + '" y="' + Math.round(height * 0.16) + '" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="' + captionSize + '" font-weight="600" fill="#ffffff">' + badge + "</text>" +
    '<text x="' + Math.round(width * 0.05) + '" y="' + Math.round(height * 0.2) + '" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="' + titleSize + '" font-weight="700" fill="#ffffff" fill-opacity="0.9">' + width + " x " + height + "</text>" +
    textLines +
    "</svg>";
  return svg;
}

export function demoImageDataUrls(options: DemoOptions): string[] {
  const variants = Math.max(1, Math.min(4, Math.round(options.variants || 1)));
  const urls: string[] = [];
  for (let index = 0; index < variants; index++) {
    const svg = buildDemoSvg({ ...options, index });
    urls.push("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
  }
  return urls;
}

function extractErrorDetail(bodyText: string): string {
  if (!bodyText) return "";
  try {
    const parsed = JSON.parse(bodyText);
    if (parsed && typeof parsed === "object") {
      const record = parsed as Record<string, unknown>;
      const message = record.message ?? record.error ?? record.detail ?? record.error_description;
      if (typeof message === "string" && message.trim()) return message.trim();
      if (record.errors && Array.isArray(record.errors) && record.errors.length > 0) {
        const first = record.errors[0];
        if (typeof first === "string") return first;
        if (first && typeof first === "object" && typeof (first as Record<string, unknown>).message === "string") {
          return String((first as Record<string, unknown>).message);
        }
      }
    }
  } catch {
    // fall through to raw text
  }
  return bodyText.trim().slice(0, 240);
}

export function describeVeniceError(status: number, bodyText?: string): string {
  const detail = extractErrorDetail(bodyText || "");
  const suffix = detail ? " Details: " + detail : "";
  switch (status) {
    case 400:
      return "Venice rejected the request (400). Some models allow a maximum of 30 steps - if Steps is above 30, lower Steps to 30 (or below) and generate again. Also check the prompt and other settings." + suffix;
    case 401:
      return "Your Venice API key was rejected (401). Make sure the key is active and has API access, then re-enter it." + suffix;
    case 402:
      return "Venice reports insufficient balance for this request (402). Top up your credits or try fewer variants." + suffix;
    case 403:
      return "Venice refused this request (403). Your key may not have access to this model." + suffix;
    case 404:
      return "The selected model or endpoint was not found (404). Try another model." + suffix;
    case 413:
      return "The request was too large for Venice (413). Try a shorter prompt or fewer variants." + suffix;
    case 415:
      return "Venice rejected the request content type (415)." + suffix;
    case 422:
      return "Venice could not validate the parameters (422)." + suffix;
    case 429:
      return "Rate limit reached (429). Wait a moment and try again." + suffix;
    case 500:
      return "Venice hit an internal error (500). Try again shortly." + suffix;
    case 502:
    case 503:
    case 504:
      return "Venice is temporarily unavailable (" + status + "). Try again in a moment." + suffix;
    default:
      return "Venice returned HTTP " + status + "." + suffix;
  }
}

export function describeNetworkError(error: unknown): string {
  if (error && typeof error === "object" && (error as { name?: string }).name === "AbortError") {
    return "The request timed out. The image may still be generating on Venice - try again or lower the variant count.";
  }
  const message = error instanceof Error ? error.message : String(error || "");
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    return "Could not reach api.venice.ai. Check your internet connection, or a browser extension blocking the request.";
  }
  return message || "Unexpected error while generating the image.";
}
