# 0007 — In-house design system on Tailwind CSS v4, Angular CDK and Angular Aria

**Status:** Accepted (2026-10-18)

## Context

The product must look deliberate and commercially credible rather than like a generic admin template, be accessible (WCAG 2.2 AA), and work with Angular 22's zoneless, OnPush-by-default model.

## Options considered

| Option                                                    | Pros                                                                                                                        | Cons                                                        |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Angular Material (M3)                                     | Mature, accessible                                                                                                          | Recognisably "Material"; theming fights a distinct identity |
| PrimeNG / other kits                                      | Many components                                                                                                             | Heavy, opinionated look, upgrade lag on new Angular majors  |
| Tailwind v4 + Angular CDK + Angular Aria + own components | Full control of the visual identity; CDK and Aria provide accessible behaviour (focus traps, overlays, keyboard navigation) | We build and maintain our components                        |

## Decision

Build a small design system in `src/app/ui`:

- **Tokens** as CSS custom properties exposed to Tailwind v4 through `@theme` in `src/styles.css` (colour, type, radius, shadow).
- **Behaviour** from `@angular/cdk` (dialog, overlay, a11y, clipboard) and `@angular/aria` (menu, tabs, listbox; stable since Angular 22).
- **Fonts** self-hosted through Fontsource packages (Geist, Geist Mono, Instrument Serif), so no visitor IP reaches a third-party font CDN (GDPR).
- **Icons** from Lucide through `@ng-icons/lucide`, registered once.

`docs/design/design-system.md` documents tokens, components and patterns.

## Consequences

- Every new component is reviewed against the design doc for consistency and accessibility.
- No dark mode yet; tokens are structured so a dark theme only swaps variables.
