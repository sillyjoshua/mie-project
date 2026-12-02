# mie — Model it easy

A browser-native 3D modeling studio. Shape primitives, tune materials, and export
real files — free, with no account and no uploads.

## Run locally

```bash
npm install
npm run dev
```

Open the printed local URL. The landing page lives at `/`, the studio at `/app`.

## Build

```bash
npm run build
npm run preview
```

The production bundle is written to `dist/`.

## What's inside

- **Studio** — orbit/pan/zoom viewport, selection, move/rotate/scale gizmos,
  numeric transform fields, editable primitive parameters, grid and camera presets.
- **Materials** — clay, chrome, ink, coral, glass, and moss presets with color,
  roughness, metalness, opacity, transmission, and wireframe controls.
- **Scene tools** — outliner with visibility toggles, duplicate/delete, undo/redo,
  local autosave, and a starter scene.
- **Export** — GLB, STL, OBJ, and PNG. Files are generated in the browser.
- **Interface** — light and dark themes, liquid-glass panels, keyboard shortcuts,
  and responsive drawers for tablet and mobile.

## Stack

React 19, TypeScript, Vite, Three.js, Lucide icons, Manrope and Instrument Serif
(via Fontsource).

## Deployment

The app is a single-page application. `vercel.json` and `public/_redirects`
provide the `/app` fallback on Vercel and Netlify. Any static host works as long
as unknown routes serve `index.html`.
