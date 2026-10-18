# Stayledger Web

The Angular web app for **Stayledger**, one calm ledger of every stay: the public marketing site (prerendered) and the product (client-rendered) for short-term-rental hosts and small property managers who list the same homes on several platforms.

The API, the shared API contracts and the product and architecture documentation are in **stayledger-api**, normally cloned next to this repository. See its README for what the product does and does not do.

## Tech stack

Angular 22 (zoneless, signals, standalone components, lazy routes, typed Reactive Forms, prerendered marketing pages) · TypeScript 6.0 · Tailwind CSS 4 + Angular CDK + Angular Aria · Vitest · ESLint + Prettier · pnpm 12 · nginx (Docker image).

```
src/app/core/        API client layer, session store, org context, guards
src/app/ui/          design system components and tokens
src/app/shell/       authenticated app layout
src/app/marketing/   prerendered public pages (/, /pricing, /integrations, /security)
src/app/features/    auth, onboarding, dashboard, calendar, reservations, properties,
                     integrations, compliance, alerts, settings
contracts/           copy of stayledger-api's @stayledger/contracts (see below)
docs/                design system and web decision records
```

## Getting started

### Prerequisites

- Node.js **24.15 or newer on the 24.x line** (`.nvmrc` pins 24.22.0): `nvm install && nvm use`
- pnpm 12 via Corepack: `corepack enable pnpm`
- The API running on http://localhost:3000 (see stayledger-api: `pnpm dev`)

### Install and run

```bash
pnpm install
```

```bash
pnpm dev
```

This serves the app on http://localhost:4200 and proxies `/api` to http://localhost:3000 ([proxy.conf.json](proxy.conf.json)), so the session cookie stays first-party and no CORS is needed.

## Scripts

| Command                             | What it does                                                             |
| ----------------------------------- | ------------------------------------------------------------------------ |
| `pnpm dev`                          | Dev server with the API proxy                                            |
| `pnpm build`                        | Production build; prerenders the marketing pages into `dist/web/browser` |
| `pnpm typecheck`                    | TypeScript checks (app, specs, contracts)                                |
| `pnpm lint`                         | ESLint (TypeScript, templates and accessibility rules; contracts)        |
| `pnpm test`                         | Unit tests (components, formatters, guards; contracts)                   |
| `pnpm format` / `pnpm format:check` | Prettier                                                                 |
| `pnpm contracts:sync`               | Copies `../stayledger-api/contracts` over `contracts/`                   |
| `pnpm contracts:check`              | Fails when `contracts/` differs from the API's copy                      |

## Contracts

`contracts/` holds the request and response types, catalogs (platforms, plans, roles, jurisdictions) and date maths shared with the API, imported as `@stayledger/contracts`. **stayledger-api owns them**: change them there, then run `pnpm contracts:sync` here and commit the result together with the web change. Do not edit `contracts/` in this repository. `CONTRACTS_SOURCE=/path/to/contracts` points the scripts at another folder.

## Docker

The image builds the app and serves it with nginx, proxying `/api` to `API_UPSTREAM` (default `http://api:3000`). With the API container running from stayledger-api (`docker compose --profile app up -d --build` there):

```bash
docker compose up --build
```

then open http://localhost:8080.

## Deploying elsewhere

The build output is static. Any CDN or web server can host `dist/web/browser` with one rewrite rule: unknown paths go to `/index.csr.html` (not `/index.html`, which is the prerendered home page), and `/api` must be served by the API on the same site. [nginx.conf.template](nginx.conf.template) is a complete example.

## Documentation

|                  |                                                                         |
| ---------------- | ----------------------------------------------------------------------- |
| Design system    | [docs/design/design-system.md](docs/design/design-system.md)            |
| Decision records | [docs/decisions/](docs/decisions/README.md) (web: 0006–0008)            |
| Everything else  | stayledger-api `docs/` (product, architecture, billing, security, plan) |
