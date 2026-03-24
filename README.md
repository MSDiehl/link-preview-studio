# Link Preview Studio

Link Preview Studio is a React + Vite web app for marketing teams who need to validate how a URL will look when it is shared in tools like X, Slack, and LinkedIn.

Paste in a public URL, let the server fetch the page, extract its social metadata, and compare the resulting preview cards before the link gets dropped into a campaign, deck, or announcement.

## Features

- Server-side preview fetch through `POST /api/preview`
- Required tag extraction for:
  - `og:title`
  - `og:description`
  - `og:image`
  - `og:url`
  - `twitter:card`
  - `twitter:title`
  - `twitter:description`
  - `twitter:image`
  - page `<title>`
  - `<meta name="description">`
- Preview cards for X, Slack, and LinkedIn
- Meta completeness score and required-tag checklist
- Copy-to-clipboard for any extracted tag value
- Persistent history of the last 10 successful checks
- UTM builder for campaign-ready preview URLs
- Dark mode and mobile-responsive layout
- Graceful handling for invalid URLs, timeouts, non-HTML responses, redirects, and pages with no supported metadata

## Quick Start

### Prerequisites

- Node.js 20 or newer

### Run locally

From the repo root:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

### Production-style preview

```bash
npm run build
npm run preview
```

## How it works

- The frontend lives in [`link-preview-studio/src/App.tsx`](./link-preview-studio/src/App.tsx).
- The server-side fetch endpoint lives in [`link-preview-studio/server/previewApi.ts`](./link-preview-studio/server/previewApi.ts) and is mounted through Vite so it works in both `dev` and `preview`.
- The endpoint validates `http` and `https` URLs, blocks localhost/private-network targets, follows redirects safely, enforces a timeout, limits HTML size, and extracts the required tags from the fetched document.

## History Storage Approach

Recent URL history is stored in `localStorage`.

This is a good fit because:

- the history is lightweight
- it is user-specific rather than team-shared
- it should survive refreshes without requiring auth or a database
- only the most recent 10 successful checks need to persist

## Notes

- Preview cards are intentionally close approximations of real platforms, not pixel-perfect clones.
- Pages that rely on client-side JavaScript to inject metadata after load may not expose those tags to a simple HTML fetch.
- The app keeps the last successful preview visible if a later request fails, so users do not lose context while debugging a broken URL.
