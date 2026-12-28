import test from "node:test";
import assert from "node:assert/strict";
import {
  API_URL,
  ASPECT_RATIOS,
  MODELS,
  STYLE_PRESETS,
  buildDemoSvg,
  buildRequestPayload,
  demoImageDataUrls,
  describeNetworkError,
  describeVeniceError,
  escapeXml,
  resolveAspect,
} from "../src/lib/venice.ts";

const baseOptions = {
  prompt: "  a lighthouse on a stormy coast  ",
  negativePrompt: "blurry",
  model: "hidream",
  width: 1024,
  height: 1024,
  steps: 20,
  cfgScale: 7.5,
  seed: 0,
  variants: 1,
  format: "webp",
  stylePreset: "none",
  safeMode: true,
  hideWatermark: false,
  embedExifMetadata: false,
  loraStrength: 50,
};

test("aspect ratio presets stay inside the slider range and resolve back", () => {
  assert.ok(ASPECT_RATIOS.length >= 4);
  for (const aspect of ASPECT_RATIOS) {
    assert.ok(aspect.width >= 256 && aspect.width <= 1280, aspect.id + " width");
    assert.ok(aspect.height >= 256 && aspect.height <= 1280, aspect.id + " height");
    assert.equal(aspect.width % 16, 0, aspect.id + " width on step grid");
    assert.equal(aspect.height % 16, 0, aspect.id + " height on step grid");
    assert.equal(resolveAspect(aspect.width, aspect.height), aspect.id);
  }
  assert.equal(resolveAspect(1000, 1000), null);
  assert.ok(MODELS.some((m) => m.value === "hidream"));
  assert.ok(STYLE_PRESETS.includes("Cinematic"));
});

test("payload trims prompt and omits empty optional fields", () => {
  const payload = buildRequestPayload(baseOptions);
  assert.equal(payload.prompt, "a lighthouse on a stormy coast");
  assert.equal(payload.seed, undefined);
  assert.equal("style_preset" in payload, false);
  assert.equal(payload.safe_mode, true);
  assert.equal(payload.lora_strength, 50);
  assert.equal(API_URL, "https://api.venice.ai/api/v1/image/generate");
});

test("payload includes style preset and seed when provided", () => {
  const payload = buildRequestPayload({ ...baseOptions, stylePreset: "Cinematic", seed: 42, variants: 3 });
  assert.equal(payload.style_preset, "Cinematic");
  assert.equal(payload.seed, 42);
  assert.equal(payload.variants, 3);
});

test("escapeXml neutralises markup", () => {
  assert.equal(escapeXml('<script>alert("x") & \'y\'</script>'), "&lt;script&gt;alert(&quot;x&quot;) &amp; &apos;y&apos;&lt;/script&gt;");
});

test("demo svg is deterministic, sized and escapes the prompt", () => {
  const svg = buildDemoSvg({ prompt: "<b>sunset</b> & sea", width: 1280, height: 720, stylePreset: "Cinematic", model: "hidream" });
  assert.ok(svg.startsWith("<svg "));
  assert.ok(svg.includes('width="1280" height="720"'));
  assert.ok(svg.includes("&lt;b&gt;sunset&lt;/b&gt; &amp; sea"));
  assert.equal(svg.includes("<b>sunset</b>"), false);
  assert.equal(svg, buildDemoSvg({ prompt: "<b>sunset</b> & sea", width: 1280, height: 720, stylePreset: "Cinematic", model: "hidream" }));
  const other = buildDemoSvg({ prompt: "<b>sunset</b> & sea", width: 1280, height: 720, stylePreset: "Cinematic", model: "hidream", index: 1 });
  assert.notEqual(svg, other);
});

test("demo data urls respect variants and are valid data urls", () => {
  const urls = demoImageDataUrls({ prompt: "mountain lake", width: 1024, height: 1024, variants: 3 });
  assert.equal(urls.length, 3);
  for (const url of urls) {
    assert.ok(url.startsWith("data:image/svg+xml;charset=utf-8,"));
    const decoded = decodeURIComponent(url.slice("data:image/svg+xml;charset=utf-8,".length));
    assert.ok(decoded.startsWith("<svg "));
  }
  assert.equal(demoImageDataUrls({ prompt: "x", width: 512, height: 512, variants: 99 }).length, 4);
});

test("describeVeniceError gives actionable messages per status", () => {
  assert.match(describeVeniceError(401), /API key was rejected/);
  assert.match(describeVeniceError(402, JSON.stringify({ message: "Insufficient balance" })), /insufficient balance.*Insufficient balance/i);
  assert.match(describeVeniceError(429), /Rate limit/);
  assert.match(describeVeniceError(400, JSON.stringify({ error: "prompt too long" })), /rejected the request.*prompt too long/);
  assert.match(describeVeniceError(400, JSON.stringify({ error: "Invalid request parameters" })), /maximum of 30 steps.*lower Steps to 30.*Invalid request parameters/i);
  assert.match(describeVeniceError(503), /temporarily unavailable/);
  assert.match(describeVeniceError(418, "short and stout"), /HTTP 418.*short and stout/);
  assert.match(describeVeniceError(500, "<html>oops</html>"), /internal error/);
});

test("describeNetworkError distinguishes timeout and offline errors", () => {
  const abort = new Error("aborted");
  abort.name = "AbortError";
  assert.match(describeNetworkError(abort), /timed out/);
  assert.match(describeNetworkError(new TypeError("Failed to fetch")), /Could not reach api\.venice\.ai/);
  assert.match(describeNetworkError(new Error("boom")), /boom/);
});
