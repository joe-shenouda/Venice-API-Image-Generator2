# Venice API Image Generator

A clean browser interface for the [Venice AI](https://venice.ai) image generation API. Enter your own Venice API key, write a prompt, pick a model and style, tune the generation settings and get your images back on the same page. Everything runs client-side: there is no backend, no account and no database.

## Features

- **Bring your own key** - a password-style input asks for your Venice API key before generating. The key is held only in the page's memory for the current tab: it is not written to localStorage and is sent only to `api.venice.ai` in the `Authorization: Bearer ...` header. Refreshing the page clears it.
- **Prompting** - prompt and negative prompt fields.
- **Model picker** - HiDream (default), Venice SD3.5, Lustify SDXL, Lustify V7, Qwen Image and WAI Illustrious.
- **Full creative control** - width and height (default 1024x1024), steps (20), CFG scale (7.5), seed, number of variants, output format (WebP, PNG, JPEG), style preset (3D Model, Analog Film, Anime, Cinematic, Comic Book, Digital Art, Enhance, Fantasy Art, Isometric, Line Art, Low Poly, Neon Punk, Origami, Photographic, Pixel Art, Texture), Safe Mode, hide watermark, embed EXIF metadata and a LoRA strength slider.
- **Gallery + modal preview** - generated images appear in a results list; click one to open it large.
- **UX details** - toast notifications, loading spinner and a responsive layout built from shadcn/ui-style Radix components.

## Tech stack

| Layer | Choice |
|---|---|
| UI | React 19, TypeScript |
| Build | Vite 8 + SWC React plugin |
| Styling | Tailwind CSS 4, `tailwindcss-animate`, Radix UI primitives (shadcn/ui style) |
| Forms / validation | react-hook-form, zod, @hookform/resolvers |
| Data | @tanstack/react-query |
| Icons / toasts | lucide-react, sonner |
| Routing | react-router-dom |

## Getting started

Requirements: Node.js 20+ and pnpm.

```bash
git clone https://github.com/joe-shenouda/Venice-API-Image-Generator2.git
cd Venice-API-Image-Generator2
pnpm install

pnpm exec vite            # dev server -> http://localhost:8080
pnpm exec vite build      # production build -> dist/
pnpm exec vite preview    # preview the production build
```

> The `build` script in `package.json` is a placeholder echo (the project started as a plain static page). Run Vite directly, as shown above.

### Deployment

Pushes to `main` trigger `.github/workflows/deploy.yml`, which publishes the site to GitHub Pages using the official Pages actions. Production builds currently use `base: '/Venice-Img_GEN/'` in `vite.config.ts`; if you host the app under a different path, update that value so the assets resolve. For another host (Vercel, Netlify, any static server), run `pnpm exec vite build` and upload `dist/`.

## Usage

1. Paste your Venice API key and click **Save API Key**.
2. Type a prompt (and optionally a negative prompt).
3. Choose model, resolution, steps, CFG, seed, variants, format and style preset.
4. Click generate - results appear below; click any image to open it larger.

## Project structure

```text
index.html                         app shell
src/main.tsx                       React bootstrap
src/App.tsx                        providers, router
src/pages/Index.tsx                API key gate + generator page
src/pages/NotFound.tsx             404 page
src/components/ApiKeyInput.tsx     API key form
src/components/ImageGenerator.tsx  prompt form, Venice API call, results
src/components/ImageModal.tsx      full-size image preview
src/components/ui/                 shadcn/ui-style component library
src/lib/utils.ts                   cn() helper
vite.config.ts / tailwind.config.ts / postcss.config.js
```

## Notes

- This is an independent front end and is not affiliated with Venice.ai.
- API usage counts against your own Venice account and is subject to Venice's terms and pricing.
- The API is called directly from the browser (`POST https://api.venice.ai/api/v1/image/generate`), so your key must be allowed to be used from a browser origin.

## License

MIT - see [LICENSE](LICENSE).

Created by [Joe Shenouda](https://www.shenouda.nl) - [shenouda.nl](https://www.shenouda.nl)
