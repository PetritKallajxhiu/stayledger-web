# 0006 — Prerendered marketing pages, client-rendered product

**Status:** Accepted (2026-10-18)

## Context

The public website needs SEO, fast first paint and shareable pages. The product is behind sign-in, highly interactive, and must never render user data on a server or at build time.

## Decision

One Angular 22 application with `@angular/ssr` server routes and `outputMode: 'static'`:

- `/`, `/pricing`, `/integrations`, `/security` → `RenderMode.Prerender` (static HTML generated at build time, then hydrated).
- Everything else (`/signin`, `/signup`, `/app/**`, …) → `RenderMode.Client`, served from `index.csr.html`.

The build output is a folder of static files. Any CDN or web server can host it with one rewrite rule: unknown paths → `/index.csr.html` (not `/index.html`, which is the prerendered home page). The provided `nginx.conf.template` (used by the Docker image) does exactly this and proxies `/api` to the API.

## Consequences

- No Node.js server is needed for the web app; hosting is cheap and simple.
- Code that runs during prerendering (the root component and marketing pages) must be SSR-safe: no `window`, `document` or `localStorage` outside `afterNextRender`, no API calls. Guards and the session store only run on client-rendered routes.
- Per-request server rendering (`RenderMode.Server`) would require switching `outputMode` to `server` and deploying the generated Node server.
