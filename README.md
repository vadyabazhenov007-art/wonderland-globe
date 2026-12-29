# Wonderland — an interactive Christmas snow globe

**Live:** https://vadyabazhenov007-art.github.io/wonderland-globe/

A single-page Three.js experience: a hand-blown glass globe on a turned walnut and brass pedestal, holding a tiny North Pole village with a waving Santa, a snow-laden cottage with candle-lit windows, a twinkling fir, a snowman and gifts.

## Run locally

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # production bundle in dist/
npm run preview  # serve the production build
```

## Controls

- **Drag** — orbit the globe 360°
- **Scroll / pinch** — dolly in and out (the camera idles into a slow orbit whenever you stop)
- **Tap the glass globe** or press **“Shake the globe”** — a physical blizzard spins up inside the glass, then gravity and drag settle it back down

## What is inside

- **Glass** — `MeshPhysicalMaterial` with transmission, IOR 1.46, clearcoat and chromatic attenuation, plus an additive Fresnel/specular sheen shader for long lacquer highlights.
- **Lighting** — procedurally authored HDR studio environment baked through `PMREMGenerator`, cool moon key with soft shadows, warm window and fairy lights, spot lights and practical point lights.
- **Post** — HDR half-float pipeline with 4× MSAA: `UnrealBloomPass` (glow on windows, star, fairy lights and gold dust), `OutputPass` with **ACES Filmic** tone mapping, then a subtle vignette/grade/grain pass.
- **Snow** — 3,000 volumetric GPU points driven by a CPU physics loop: gravity, air drag, wind, floor settling and respawn, plus a decaying vortex/impulse field triggered by shaking. The globe itself also wobbles and settles.
- **Procedural assets** — cottage, fir (merged foliage/snow layers, fluted tiers), Santa (articulated waving arm, head and beard), snowman, gifts, pines (instanced), brass plaque and wood grain are all generated at runtime. Canvas textures are original; no external 3D models or images are used.
- **UI** — loading curtain, editorial typography, glass pill, animated intro, responsive desktop / tablet / phone framing, reduced-motion support and keyboard-accessible button.

## Stack

Three.js 0.185 (WebGL2), Vite 7, OrbitControls, EffectComposer, UnrealBloomPass, OutputPass. Fonts: Cormorant Garamond and Manrope via Google Fonts (graceful system fallbacks offline).

## QA

`node scripts/qa.mjs` runs Playwright (Microsoft Edge, real GPU WebGL) at 1440×900, 1024×768 and 390×844; it captures screenshots, taps the globe, drags, zooms and verifies the storm builds and decays, then prints console output.
