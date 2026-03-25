# Link Preview Studio App

This package contains the Link Preview Studio frontend and its server-side preview endpoint.

The app is organized as a small app shell, a state hook, screen components, workspace panels, and shared preview utilities instead of a single large `App.tsx` file.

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

- [`src/App.tsx`](./src/App.tsx): top-level app shell that switches between screens
- [`src/hooks/usePreviewStudio.ts`](./src/hooks/usePreviewStudio.ts): preview fetch flow, theme/history persistence, navigation, copy actions, and derived UI state
- [`src/components/screens/HomeScreen.tsx`](./src/components/screens/HomeScreen.tsx): URL entry flow, latest result summary, UTM builder, and status messaging
- [`src/components/screens/WorkspaceScreen.tsx`](./src/components/screens/WorkspaceScreen.tsx): workspace layout, summary strip, and empty-state handling
- [`src/components/workspace/`](./src/components/workspace): focused workspace panels for preview rendering, metadata audit, health, and history
- [`src/components/shared/`](./src/components/shared): reusable UI pieces like loading overlays, summary cards, metric cards, and platform previews
- [`src/utils/preview.ts`](./src/utils/preview.ts): preview card shaping, source mapping, timestamp formatting, history helpers, and refresh-state helpers
- [`src/app/constants.ts`](./src/app/constants.ts): shared UI labels, groups, UTM field config, and storage keys
- [`src/app/types.ts`](./src/app/types.ts): app-specific frontend types for platforms, filters, screen state, and preview cards
- [`src/app/storage.ts`](./src/app/storage.ts): localStorage bootstrapping helpers for theme, screen, and recent history
- [`server/previewApi.ts`](./server/previewApi.ts): server-side fetch, URL validation, metadata extraction, API responses
- [`src/types.ts`](./src/types.ts): shared preview response and tag types

## Recent UX Changes

- Switching between previously scanned URLs now keeps the current workspace visible but adds loading overlays so users can tell the preview data is being refreshed.
- The history list highlights the active URL and shows a loading indicator while a saved result is being fetched again.
