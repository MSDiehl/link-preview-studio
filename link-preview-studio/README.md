# Link Preview Studio App

This package contains the Link Preview Studio frontend and its server-side preview endpoint.

## Start from the repo root

```bash
npm install
npm run dev
```

## Start from this package directly

```bash
cd link-preview-studio
npm install
npm run dev
```

## Scripts

- `npm run dev`
- `npm run build`
- `npm run preview`
- `npm run lint`

## Architecture

- [`src/App.tsx`](./src/App.tsx): UI, state, history persistence, previews, copy actions
- [`server/previewApi.ts`](./server/previewApi.ts): server-side fetch, URL validation, metadata extraction, API responses
- [`src/types.ts`](./src/types.ts): shared preview response and tag types
