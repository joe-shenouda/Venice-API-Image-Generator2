import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_PRESET,
  MAX_PROMPT_HISTORY,
  PRESET_SCHEMA_VERSION,
  appendPromptHistory,
  parsePresetJson,
  readPromptHistory,
  sanitizePreset,
  serializePreset,
} from "../src/lib/presets.ts";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

test("serializePreset strips API keys/sensitive fields and clamps numeric ranges", () => {
  const json = serializePreset(
    {
      prompt: "cyberpunk skyline in rain",
      negativePrompt: "blurry",
      model: "venice-sd35",
      width: 9999,
      height: 100,
      steps: 999,
      cfgScale: 25.55,
      seed: 123456,
      seedLocked: true,
      variants: 9,
      format: "PNG",
      stylePreset: "Cinematic",
      safeMode: false,
      hideWatermark: true,
      embedExifMetadata: true,
      loraStrength: 150,
      apiKey: "venice-secret-key-do-not-export",
      authorization: "Bearer secret",
      token: "tok_123",
    },
    "2026-12-27T17:00:00.000Z",
  );

  assert.equal(json.includes("venice-secret-key"), false, "must never serialize apiKey");
  assert.equal(json.includes("Bearer secret"), false, "must never serialize authorization");
  assert.equal(json.includes("tok_123"), false, "must never serialize token");

  const parsed = JSON.parse(json);
  assert.equal(parsed.version, PRESET_SCHEMA_VERSION);
  assert.equal(parsed.preset.width, 1280);
  assert.equal(parsed.preset.height, 256);
  assert.equal(parsed.preset.steps, 50);
  assert.equal(parsed.preset.cfgScale, 20);
  assert.equal(parsed.preset.variants, 4);
  assert.equal(parsed.preset.format, "png");
  assert.equal(parsed.preset.loraStrength, 100);
  assert.equal(parsed.preset.seed, 123456);
  assert.equal(parsed.preset.seedLocked, true);
});

test("parsePresetJson round-trips wrapped and flat presets and rejects invalid inputs", () => {
  const raw = serializePreset({ ...DEFAULT_PRESET, prompt: "neon owl", seed: 42, seedLocked: true });
  const restored = parsePresetJson(raw);
  assert.equal(restored.prompt, "neon owl");
  assert.equal(restored.seed, 42);
  assert.equal(restored.seedLocked, true);

  const flat = parsePresetJson(JSON.stringify({ prompt: "alpine peak", model: "hidream", format: "invalid" }));
  assert.equal(flat.prompt, "alpine peak");
  assert.equal(flat.format, "webp");

  assert.throws(() => parsePresetJson("{bad json"), /not valid JSON/);
  assert.throws(() => parsePresetJson("[]"), /must be an object/);
  assert.throws(() => parsePresetJson(JSON.stringify({ unrelated: true })), /does not contain generation settings/);
});

test("prompt history deduplicates, caps length, and never stores secrets", () => {
  let list = [];
  for (let i = 0; i < MAX_PROMPT_HISTORY + 5; i++) {
    list = appendPromptHistory(list, {
      prompt: `prompt #${i}`,
      model: "hidream",
      seed: i,
      apiKey: "secret-should-not-stick",
    });
  }
  assert.equal(list.length, MAX_PROMPT_HISTORY);
  assert.equal(list[0].preset.prompt, `prompt #${MAX_PROMPT_HISTORY + 4}`);

  const serialized = JSON.stringify(list);
  assert.equal(serialized.includes("secret-should-not-stick"), false);

  const reloaded = readPromptHistory(serialized);
  assert.equal(reloaded.length, MAX_PROMPT_HISTORY);
  assert.equal(reloaded[0].preset.seed, MAX_PROMPT_HISTORY + 4);

  // Deduplicating identical prompt+model+seed moves it to top without growing list
  const again = appendPromptHistory(reloaded, { prompt: `prompt #${MAX_PROMPT_HISTORY + 4}`, model: "hidream", seed: MAX_PROMPT_HISTORY + 4 });
  assert.equal(again.length, MAX_PROMPT_HISTORY);
  assert.equal(sanitizePreset(null).model, "hidream");
});

test("legacy directory is removed", () => {
  assert.equal(fs.existsSync(path.join(root, "legacy")), false);
});
