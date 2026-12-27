export interface PromptChip {
  id: string;
  label: string;
  group: 'lighting' | 'camera' | 'style';
  snippet: string;
}

export interface NegativePack {
  id: string;
  label: string;
  terms: string;
}

export interface ImageEditState {
  brightness: number; // 50..150
  contrast: number;   // 50..150
  saturate: number;   // 0..200
  lut: 'none' | 'cinematic' | 'noir' | 'warm' | 'cyber';
  flipX: boolean;
}

export const DEFAULT_EDIT_STATE: ImageEditState = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  lut: 'none',
  flipX: false,
};

export const PROMPT_CHIPS: PromptChip[] = [
  { id: 'golden-hour', label: 'Golden Hour', group: 'lighting', snippet: 'warm golden hour sunlight, soft long shadows' },
  { id: 'neon-rim', label: 'Neon Rim Light', group: 'lighting', snippet: 'dramatic cyan and magenta neon rim lighting' },
  { id: 'volumetric', label: 'Volumetric Fog', group: 'lighting', snippet: 'volumetric god rays, atmospheric mist' },
  { id: 'softbox', label: 'Studio Softbox', group: 'lighting', snippet: 'crisp studio softbox key light, clean catchlights' },
  { id: '35mm', label: '35mm Film', group: 'camera', snippet: 'shot on 35mm Kodak Portra film, subtle film grain' },
  { id: '85mm', label: '85mm f/1.4', group: 'camera', snippet: '85mm portrait lens, f/1.4 shallow depth of field, creamy bokeh' },
  { id: 'macro', label: 'Macro Detail', group: 'camera', snippet: 'ultra-sharp macro photography, intricate micro-textures' },
  { id: 'aerial', label: 'Aerial Drone', group: 'camera', snippet: 'sweeping high-altitude aerial drone perspective' },
  { id: 'hyperreal', label: 'Hyperrealistic', group: 'style', snippet: 'photorealistic, ultra-detailed 8k render' },
  { id: 'oil-paint', label: 'Oil Painting', group: 'style', snippet: 'masterpiece oil painting, visible impasto brushwork' },
  { id: 'cyber-concept', label: 'Cyberpunk Concept', group: 'style', snippet: 'futuristic cyberpunk concept art, rain-slicked reflections' },
  { id: 'blueprint', label: 'Tech Blueprint', group: 'style', snippet: 'precision isometric technical blueprint illustration' },
];

export const NEGATIVE_PACKS: NegativePack[] = [
  { id: 'clean-photo', label: 'Clean Photo', terms: 'blurry, out of focus, lowres, jpeg artifacts, overexposed, washed out' },
  { id: 'no-text', label: 'No Text / Watermarks', terms: 'text, watermark, signature, logo, caption, username, border, frame' },
  { id: 'anatomy', label: 'Clean Anatomy', terms: 'deformed hands, extra fingers, mutated limbs, asymmetrical eyes, duplicate face' },
];

export const SURPRISE_PROMPTS: string[] = [
  'A lone lighthouse perched on jagged basalt cliffs during a bioluminescent midnight storm, dramatic cyan waves, cinematic 35mm photography',
  'Sunlit brutalist glass library overlooking snow-capped Swiss Alps, warm oak bookshelves, volumetric morning light, architectural photography',
  'Cyberpunk street ramen stall in rain-drenched Neo-Tokyo, glowing amber lanterns, neon puddle reflections, 85mm f/1.4 bokeh',
  'Isometric cutaway of a cozy steampunk observatory filled with brass astrolabes and glowing star maps, intricate miniature digital art',
];

/** Append a prompt snippet idempotently (no duplicate comma clauses). */
export function appendPromptClause(base: string, clause: string): string {
  const cleanClause = clause.trim();
  if (!cleanClause) return base;
  const cleanBase = base.trim();
  if (!cleanBase) return cleanClause;
  if (cleanBase.toLowerCase().includes(cleanClause.toLowerCase())) return cleanBase;
  return cleanBase.replace(/,\s*$/, '') + ', ' + cleanClause;
}

/** Build a deterministic CSS / Canvas 2D filter string from ImageEditState. */
export function buildCanvasFilter(edit: ImageEditState): string {
  const b = Math.max(50, Math.min(150, Math.round(edit.brightness)));
  const c = Math.max(50, Math.min(150, Math.round(edit.contrast)));
  const s = Math.max(0, Math.min(200, Math.round(edit.saturate)));
  const parts = [`brightness(${b}%)`, `contrast(${c}%)`, `saturate(${s}%)`];
  if (edit.lut === 'cinematic') parts.push('contrast(112%)', 'sepia(14%)');
  else if (edit.lut === 'noir') parts.push('grayscale(100%)', 'contrast(124%)');
  else if (edit.lut === 'warm') parts.push('sepia(24%)', 'saturate(118%)');
  else if (edit.lut === 'cyber') parts.push('hue-rotate(190deg)', 'saturate(135%)', 'contrast(110%)');
  return parts.join(' ');
}
