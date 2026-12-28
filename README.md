# Venice.AI API Image Generator

**Windows desktop app:** download the desktop build from the [latest release](https://github.com/joe-shenouda/Venice-API-Image-Generator2/releases/latest) (Venice-API-Image-Generator-Setup-1.2.0.exe installer, plus a portable Venice-API-Image-Generator.exe). It wraps the same app in a native Tauri window using WebView2. Builds are unsigned while code-signing certificate secrets are not configured, so Windows SmartScreen may show an "Unknown publisher" warning; verify the SHA-256 against SHA256SUMS-desktop.txt.

Project page: [www.shenouda.nl/venice-api-image-generator2](https://www.shenouda.nl/venice-api-image-generator2/).

[![OpenSSF Scorecard](https://raw.githubusercontent.com/joe-shenouda/joe-shenouda/main/assets/badges/scorecard-Venice-API-Image-Generator2.svg)](https://securityscorecards.dev/viewer/?uri=github.com/joe-shenouda/Venice-API-Image-Generator2)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/joe-shenouda/Venice-API-Image-Generator2/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/joe-shenouda/Venice-API-Image-Generator2/actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/Live%20demo-online-2ea44f?style=flat-square)](https://www.shenouda.nl/venice-api-image-generator2/studio/)

A clean browser interface for the [Venice AI](https://venice.ai) image generation API. Enter your own Venice API key or try **demo mode** without a key, write a prompt, pick a model, style and aspect ratio, tune the generation settings and get your images back on the same page. Everything runs client-side: there is no backend, no account and no database.

![Live Venice.AI API Image Generator session with a saved API key: four Amsterdam images, recent history, the live model picker and the Image Generator / Chat tabs](screenshot.png)

## Live demo

- Hosted app: https://www.shenouda.nl/venice-api-image-generator2/studio/
- Click **Try demo mode (no key needed)** to explore the full interface and generate local SVG placeholder artwork without a Venice account or credits.

## Features

- **Side-by-Side A/B Model Comparison:** Compare two Venice models simultaneously on the exact same prompt and locked seed in both Live BYOK and Demo modes.
- **Visual Prompt Craft Builder & Negative Packs:** 1-click Lighting, Camera/Lens, and Art Style chips, Negative Prompt packs (*Clean Photo*, *No Text/Watermarks*, *Clean Anatomy*), and a *Surprise Me* curated prompt generator.
- **In-Browser Canvas Post-Editor:** Open any generated image to adjust Brightness, Contrast, and Saturation, apply 5 LUT presets (*Cinematic*, *Noir B&W*, *Warm Film*, *Cyber Cool*), flip horizontally, and export edited PNG or WebP directly in the browser.
- **Searchable Prompt & Preset Vault:** Export/import non-sensitive preset JSON files (API keys excluded) and search/restore saved prompts in one click.
- **Demo mode** - renders deterministic SVG placeholder artwork locally in the browser from your prompt, model, style preset, seed and aspect ratio. No request is sent to Venice and no credits are used, so the full flow is testable without a key.
- **Bring your own key (BYOK)** - a password-style input asks for your Venice API key before generating. By default the key is held only in the page's memory for the current tab and is sent only to `api.venice.ai` in the `Authorization: Bearer ...` header. Ticking **Remember this key on this device** opts in to storing it in this browser's local storage; **Change API Key** clears it again.
- **All Venice image models** - loads the live catalog from GET /api/v1/models?type=image (Flux, GPT Image, Nano Banana, Seedream, Qwen Image, Krea, Ideogram, Grok Imagine, Lustify, Venice SD3.5, WAI Illustrious and more) with HiDream kept as a legacy fallback. Aspect-ratio models automatically switch to their supported aspect ratio, resolution, quality and step limits.
- **Chat tab** - chat with all Venice text models (from GET /api/v1/models?type=text) through the OpenAI-compatible POST /api/v1/chat/completions endpoint, with conversation bubbles, model search/filter, Enter to send and clear chat.
- **Aspect ratio presets** - Square 1:1 (1024x1024), Landscape 16:9 (1280x720), Portrait 9:16 (720x1280), Classic 4:3 (1152x864) and Tall 3:4 (864x1152), plus fine-grained width and height sliders.
- **Full creative control** - steps (20), CFG scale (7.5), seed, seed locking, number of variants (1–4), output format (WebP, PNG, JPEG), style presets, Safe Mode, hide watermark, embed EXIF metadata and LoRA strength slider.
- **Error handling** - API responses are parsed into human-readable messages for 400, 401, 402, 403, 404, 413, 415, 422, 429, 500 and 502/503/504, including a 30-step guidance hint when a model rejects Steps=50, with timeouts (180 s) and offline/CORS failures reported clearly through toasts.

## Tech stack

| Layer | Choice |
|---|---|
| UI | React 19, TypeScript |
| Build | Vite 8 + SWC React plugin |
| Styling | Tailwind CSS 4, `tailwindcss-animate`, Radix UI primitives (shadcn/ui style) |
| Forms / validation | react-hook-form, zod, @hookform/resolvers |
| Data | @tanstack/react-query |
| Icons / toasts | lucide-react, sonner |
| Routing | react-router-dom (hash router, works on any sub-path) |

## Getting started

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/joe-shenouda/Venice-API-Image-Generator2.git
cd Venice-API-Image-Generator2
npm install

npm run dev        # dev server -> http://127.0.0.1:8080
npm run lint       # eslint
npm test           # node --test unit tests for src/lib/venice.ts
npm run build      # production build -> dist/
npm run preview    # preview the production build
```

### Deployment

Pushes to `main` run `.github/workflows/deploy.yml`: it installs with `npm ci`, lints, tests, builds `dist/` with `base: '/Venice-API-Image-Generator2/'` (set in `vite.config.ts`) and publishes `dist/` to GitHub Pages. For another host (Vercel, Netlify, any static server), run `npm run build` and upload `dist/`; if you host under a different path, update `base` in `vite.config.ts` so assets resolve.

## Usage

1. Paste your Venice API key and click **Save API Key** (optionally tick **Remember this key on this device**), or click **Try demo mode (no key needed)**.
2. Type a prompt (and optionally a negative prompt).
3. Pick an aspect ratio preset or fine-tune width/height, then choose model, steps, CFG, seed, variants, format and style preset.
4. Click generate - results appear beside the form; click the zoom button on an image to preview or download it.

## Tests and CI

- `tests/venice.test.mjs` uses the built-in `node --test` runner against the pure helpers in `src/lib/venice.ts`: aspect presets stay on the slider grid, payload building (trimmed prompt, optional seed/style preset), XML escaping, deterministic demo SVG generation, demo data URLs, and the HTTP/network error-message mapping (now covering model constraints, aspect-ratio resolution/quality payloads, step caps, chat errors and the 30-step guidance).
- `.github/workflows/ci.yml` runs lint, tests and the production build on every push and pull request to `main`; `deploy.yml` runs the same checks before deploying to Pages.

## Project structure

```text
index.html                         Vite app shell
src/main.tsx                       React bootstrap
src/App.tsx                        providers, hash router
src/pages/Index.tsx                API key gate, demo entry, remembered-key handling
src/pages/NotFound.tsx             404 page
src/components/ApiKeyInput.tsx     API key form + remember-on-device option + demo button
src/components/ImageGenerator.tsx  prompt form, aspect presets, Venice API call, results
src/components/ImageModal.tsx      full-size image preview (zoom, pan, download)
src/components/ui/                 shadcn/ui-style component library
src/lib/venice.ts                  pure helpers: presets, payload builder, demo SVG, error mapping
src/lib/utils.ts                   cn() helper
tests/venice.test.mjs              node --test unit tests
legacy/                            original static HTML/CSS/JS version (kept for reference, not built)
vite.config.ts / tailwind.config.ts / postcss.config.js
.github/workflows/ci.yml           lint + test + build
.github/workflows/deploy.yml       build + deploy dist/ to GitHub Pages
```

## Roadmap

- **Local generation history:** keep recent prompts, seeds and parameters in the browser for one-click reproduction.
- **Batch and upscaling:** background batch runs across models plus client-side upscale and crop before download.
- **Prompt helpers:** style presets with suggested negative prompts and a seed lock for consistent characters.
- **Installable PWA:** an offline demo shell with shareable preset links.

## Notes

- This is an independent front end and is not affiliated with Venice.ai.
- API usage counts against your own Venice account and is subject to Venice's terms and pricing.
- The API is called directly from the browser (`POST https://api.venice.ai/api/v1/image/generate`), so your key must be allowed to be used from a browser origin.
- The earlier plain static version lives in `legacy/` for reference; the Vite/React app at the repository root is the deployed one.

## License

MIT - see [LICENSE](LICENSE).

Created by [Joe Shenouda](https://www.shenouda.nl) - [shenouda.nl](https://www.shenouda.nl)
