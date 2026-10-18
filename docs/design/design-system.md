# Stayledger design system

**Where:** `src/app/ui/` (components, directives, pipes) and `src/app/ui/styles/` (tokens and primitives, imported by `src/styles.css`). Import from the barrel: `import { Button, Card, Field } from '../../ui';` (adjust the relative path).

## Principles

1. **A calm, precise ledger.** Warm paper neutrals, one deep teal accent, hairline borders. Colour is for meaning (status, channel), never decoration. No gradients, glass or gratuitous motion.
2. **Dense where people work, generous where people read.** The app runs at 14px with 13px tables and tabular figures; the marketing site runs at 16px with serif display headings.
3. **Honest by default.** Say what happened and what to do next. We detect and alert; copy never claims we prevent double bookings or hold API partnerships.
4. **Native first.** Directives style native `<button>`, `<input>`, `<select>`, `<table>`, so semantics, autofill and Reactive Forms keep working.
5. **Accessible is the baseline**, not a pass at the end (rules below).

## Tokens

All tokens are CSS variables on `:root` and Tailwind utilities (`ui/styles/tokens.css`). Use the semantic names; do not use Tailwind's default palette (`gray-*`, `blue-*`) in product code.

| Group      | Tokens (utility examples)                                                                            | Use                                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Surfaces   | `paper` #f7f5f0, `canvas` #f5f4f1, `surface` #fff, `surface-muted` #faf9f7, `surface-sunken` #f0eeea | Marketing background, app background, cards, table headers and subtle fills, hover and tracks |
| Lines      | `line` #e7e3dc, `line-strong` #cbc4b8, `line-control` #958e83                                        | Card and table borders, control borders, hover border and switch track                        |
| Text       | `ink` #1c1a17, `ink-muted` #57524b, `ink-subtle` #6f685f, `ink-inverse` #fff                         | Primary, secondary and tertiary text (all ≥ 4.5:1 on surfaces)                                |
| Brand      | `brand-50` … `brand-950` (600 #0f766e, 700 #115e59)                                                  | Primary actions, focus ring, active navigation, links                                         |
| Status     | `success-*`, `warning-*`, `danger-*`, `info-*` (50, 100, 200, 500, 600, 700, 800)                    | Badges, callouts, meters. Text uses 700/800 on 50/100 backgrounds                             |
| Channels   | `CHANNEL_CATALOG[key].color`, `DIRECT_CHANNEL.color` via `channelColor()`                            | Calendar bars, channel dots. Never invent channel colours                                     |
| Properties | `PROPERTY_COLORS` from contracts                                                                     | Telling homes apart in the calendar                                                           |
| Identity   | `avatar-{teal,stone,plum,slate,sand}` with `-ink` text                                               | Avatars and monograms only; deliberately not status hues                                      |
| Focus      | `--focus-ring` (brand-600; paper inside `.ui-on-dark`)                                               | The 2px focus outline. Put `.ui-on-dark` on any dark block so the ring keeps ≥ 3:1            |

**Type.** `font-sans` Geist (UI and body), `font-serif` Instrument Serif (marketing display headings only, via `.ui-display`), `font-mono` Geist Mono (codes, URLs, IDs; `.ui-mono` adds tabular figures). Scale: `text-xs` 12 (badges, table headers), `text-caption` 13 (tables, hints, meta), `text-sm` 14 (app body, default), `text-base` 16 (marketing body, section headings), `text-xl` 20 (page `h1`), `text-2xl` 24 (stat values). Marketing display: `text-4xl`–`text-7xl` with `.ui-display`. Use `tabular-nums` for any column of numbers.

**Spacing.** Tailwind's 4px scale. Page padding `px-4 sm:px-6 lg:px-10`; stack page sections with `space-y-6`; card body `p-5`; form fields `space-y-4`; inline controls `gap-2`.

**Shape.** `rounded-control` (8px) for buttons, inputs, menus and nav items, `rounded-card` (12px) for cards, dialogs, callouts and large marketing blocks, `rounded-full` for badges and avatars. No other radii. Borders are 1px `border-line`; inputs and selects use `line-control` (3.2:1) so their edge is identifiable.

**Elevation.** `shadow-xs` (cards, controls), `shadow-sm` (active nav item, primary buttons), `shadow-lg` (menus, dialogs, toasts). Never stack shadows for emphasis.

**Motion.** 150ms (`--duration-fast`) for hover and state changes, 200ms (`--duration-base`) for entering overlays, easing `--ease-standard`. Everything is disabled under `prefers-reduced-motion`.

**Dark mode.** Not in the MVP. To add it, redefine the semantic variables under `[data-theme='dark']`; components only reference variables.

## Components

| Piece                                                                                                                  | Import                   | Usage                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button` `[appButton]`                                                                                                 | `ui/button`              | On `<button>`/`<a>`. `variant`: primary (one per view), secondary (default), ghost, danger, link. `size`: sm, md. `[loading]` keeps width, sets `aria-busy`, blocks clicks.                                                                                                                                                                  |
| `IconButton` `[appIconButton]="'Label'"`                                                                               | `ui/button`              | Square icon-only button; the label is required and becomes `aria-label`. Same `variant`/`size`/`loading`.                                                                                                                                                                                                                                    |
| `TextInput` `[appInput]`, `SelectInput` `[appSelect]`, `Checkbox` `[appCheckbox]`/`[appRadio]`, `Switch` `[appSwitch]` | `ui/form-controls`       | Native controls; use inside `<app-field>`. Add `data-mono` to inputs holding codes or URLs.                                                                                                                                                                                                                                                  |
| `Field` `<app-field>`                                                                                                  | `ui/field`               | `label`, `hint`, `layout="inline"` (checkbox/switch), `[messages]` overrides. Wires ids and ARIA, shows one error once touched or submitted. The required marker and `aria-required` follow `Validators.required`; `required` only forces them on.                                                                                           |
| `Fieldset` `<app-fieldset>`                                                                                            | `ui/fieldset`            | Native `<fieldset>`/`<legend>` for radio groups, radio cards and paired fields: `legend`, `hint`, `[control]` (its own errors show once touched/submitted), `[messages]`, `hideLegend`, `contentClass`.                                                                                                                                      |
| `FieldErrors`                                                                                                          | `ui/field-errors`        | Error text for any `ValidationErrors`; `Fieldset` uses it for group-level errors.                                                                                                                                                                                                                                                            |
| `applyServerErrors`, `validationMessage`, `focusFirstInvalid`                                                          | `ui/validation`          | Form helpers (see Forms).                                                                                                                                                                                                                                                                                                                    |
| `Card`                                                                                                                 | `ui/card`                | `heading`, `description`, `level` (2/3), `padding="none"` for tables; slots `[cardActions]`, `[cardFooter]`.                                                                                                                                                                                                                                 |
| `PageHeader`                                                                                                           | `ui/page-header`         | The page's only `h1` (focusable with `tabindex="-1"`; the shell focuses it after navigation): `heading`, `description`, `breadcrumbs`; projected content = actions.                                                                                                                                                                          |
| `SectionHeading`                                                                                                       | `ui/section-heading`     | `h2`/`h3` for groups of cards or form sections, with actions.                                                                                                                                                                                                                                                                                |
| `TabNav`                                                                                                               | `ui/tab-nav`             | Router-link tabs for sub-pages; `aria-current="page"` on the active tab.                                                                                                                                                                                                                                                                     |
| `Table` `table[appTable]`, `TableScroll` `<app-table-scroll>`                                                          | `ui/table`               | 13px, row hover; `stickyHeader`; `stickyFirstColumn` keeps row labels visible; `class="num"` right-aligns numbers. Wrap in `<app-table-scroll label="…">`: while it overflows it is a labelled, focusable region (arrow keys scroll). Always add a `<caption>` and `scope`.                                                                  |
| `Pagination`                                                                                                           | `ui/pagination`          | `[page] [pageSize] [total] (pageChange)` for `Paginated<T>`; shows "1–25 of 132". `pageWindow()` holds the maths.                                                                                                                                                                                                                            |
| `Badge`                                                                                                                | `ui/badge`               | `tone`: neutral, brand, success, warning, danger, info; `dot`. Text must state the status.                                                                                                                                                                                                                                                   |
| `ChannelBadge`                                                                                                         | `ui/channel-badge`       | `[channel]` (`BookingChannel \| null`): colour marker + name; `null` shows "Manual".                                                                                                                                                                                                                                                         |
| `HealthBadge`                                                                                                          | `ui/health-badge`        | `[health]` (`ConnectionHealth`) → label, tone, explanation (`HEALTH_META`). The explanation is in the accessible text; add `showDescription` to show it to everyone where there is room.                                                                                                                                                     |
| `Stat`                                                                                                                 | `ui/stat`                | Dashboard figure: `label`, `value`, `hint`.                                                                                                                                                                                                                                                                                                  |
| `ProgressMeter`                                                                                                        | `ui/progress-meter`      | `role="meter"` for night caps: `label`, `value`, `max`, `unit`, `warnAt` (default `COMPLIANCE_APPROACHING_RATIO`), `compact` (hides the label row but keeps a visible "71/90"). Tone via `meterTone()`; warning fill is `warning-600`.                                                                                                       |
| `Avatar`                                                                                                               | `ui/avatar`              | Initials in an identity colour (never a status hue), decorative; always show the name as text nearby.                                                                                                                                                                                                                                        |
| `CopyField`                                                                                                            | `ui/copy-field`          | Read-only monospace value + copy button with live "Copied" feedback (hub links, tokens).                                                                                                                                                                                                                                                     |
| `EmptyState`                                                                                                           | `ui/empty-state`         | `icon`, `heading`, `description`, `level` (2, or 3 inside a card with its own h2); projected content = next-step actions.                                                                                                                                                                                                                    |
| `Skeleton`                                                                                                             | `ui/skeleton`            | Shaped placeholder: `<app-skeleton class="h-4 w-40" />`.                                                                                                                                                                                                                                                                                     |
| `Spinner`                                                                                                              | `ui/spinner`             | Short indeterminate waits; give it a `label` when it is the only loading signal (its status region is always mounted, so the label is announced).                                                                                                                                                                                            |
| `Callout`                                                                                                              | `ui/callout`             | Inline message: `tone` info/success/warning/danger, `heading`, `[calloutActions]` slot.                                                                                                                                                                                                                                                      |
| `Menu`                                                                                                                 | `ui/menu`                | Dropdown of `MenuAction[]` (`id`, `label`, `icon`, `description`, `tone: 'danger'`, `disabled`, `current`, `separatorBefore`) → `(selected)` emits the id. `label` is required (menu name; trigger name when `iconOnly`). Keyboard: arrows, Home/End, typeahead, Esc.                                                                        |
| `DialogService`                                                                                                        | `ui/dialog`              | `open(Component, { data, size: 'sm'\|'md'\|'lg', disableClose })` returns a CDK `DialogRef`; `confirm({ heading, message, confirmLabel, tone })` resolves `Promise<boolean>` (alertdialog, message = description, first focus on Cancel); `openDrawer(Component, { ariaLabel, side: 'left'\|'right', width, data })` for full-height panels. |
| `DialogLayout`                                                                                                         | `ui/dialog-layout`       | Chrome for dialog components: `heading` (labels the dialog), `description` (describes it), body, `[dialogFooter]` slot. Custom content can put `inject(DIALOG_DESCRIPTION_ID)` on its own explanatory element instead.                                                                                                                       |
| `ToastService` / `Toaster`                                                                                             | `ui/toast`, `ui/toaster` | `success(title, { message })`, `error(...)`, `info(...)`. Works on every route: `provideAppUi()` mounts one outlet at the end of `<body>`. Announced through the CDK `LiveAnnouncer` (errors assertively), including from inside dialogs.                                                                                                    |
| Pipes                                                                                                                  | `ui/format/pipes`        | `dateRange`, `calendarDate`, `dateTime`, `relativeTime` (pass `now()` from `injectNow()`), `nights`, `count`. Pure functions in `ui/format/*` for TypeScript code.                                                                                                                                                                           |
| Icons                                                                                                                  | `ui/icons`               | `<ng-icon name="lucideX" aria-hidden="true" />` (import `NgIcon` from `@ng-icons/core`). Register new icons in `APP_ICONS` only.                                                                                                                                                                                                             |
| `Wordmark`                                                                                                             | `ui/wordmark`            | Logo; wrap in a link with an accessible name.                                                                                                                                                                                                                                                                                                |

Dates: `IsoDate` values are calendar dates and are formatted in UTC so they never shift; `checkOut` is the departure day (`12–15 Jul 2026` = 3 nights). Instants (`IsoDateTime`) use `dateTime` with the property's time zone where it matters.

## Forms

Typed Reactive Forms with native controls:

```html
<form [formGroup]="form" (ngSubmit)="save()" #formEl>
  @if (formError()) {
  <app-callout tone="danger" role="alert">{{ formError() }}</app-callout>
  }
  <app-field label="Property name" hint="Shown in calendars and alerts.">
    <input appInput formControlName="name" autocomplete="off" />
  </app-field>
  <app-field label="Time zone">
    <select appSelect formControlName="timezone">
      …
    </select>
  </app-field>
  <app-field
    label="Block remaining nights in export feeds"
    layout="inline"
    hint="Every platform closes once the limit is reached."
  >
    <input type="checkbox" appSwitch formControlName="enforceInExportFeeds" />
  </app-field>
  <button type="submit" appButton variant="primary" [loading]="saving()">Save property</button>
</form>
```

- Validate on the client with `Validators.*` mirroring contracts constants (`PROPERTY_NAME_MAX_LENGTH`, `PASSWORD_MIN_LENGTH`, …). `FieldErrors` maps `required`, `email`, `minlength`, `maxlength`, `min`, `max`, `pattern` and `server`; override text per key with `[messages]`.
- On submit: if invalid, `form.markAllAsTouched()` then `focusFirstInvalid(formEl, this.injector)` (with `private readonly injector = inject(Injector)`): `aria-invalid` is written on the next render in a zoneless app, so the helper moves focus after it. Do not disable the submit button for invalid forms.
- Required: add `Validators.required`; the asterisk and `aria-required` follow it automatically.
- Groups: wrap radios, radio cards and paired fields (check-in/check-out) in `<app-fieldset legend="…" [control]="form.controls.dates">`; the group's own errors (e.g. `dateOrder`) show under it.
- On an API error: `const error = toApiError(e)`; `const rest = applyServerErrors(form, error.fieldErrors)` puts each message on its control (cleared when the user edits); show `rest` or `error.message` in a danger `Callout` with `role="alert"` above the form. Use a toast only for errors not tied to the form.
- Labels are sentence case and name the thing ("Check-in date"), hints say why or in what format; buttons name the action ("Save property", not "Submit").

## Layout patterns

- **Page:** `<app-page-header>` → content stacked with `space-y-6`. The shell supplies padding, max width (`max-w-content`, 82rem) and the `<main>` landmark; pages never add their own `<main>`.
- **List page:** `PageHeader` with primary action → filters row (`SelectInput`, search `TextInput`, `.ui-segmented`) → `<app-card padding="none">` wrapping `.ui-table-scroll` + `table[appTable]` → `<app-pagination>` inside the card below the table. Keep page and filters in the URL query params.
- **Loading:** render the final layout with `Skeleton` blocks (e.g. five table rows) and `aria-busy="true"` on the region; avoid full-page spinners.
- **Empty:** `EmptyState` inside the card that would hold the data, with the single next step as its action. **Filtered to nothing:** a short line plus a "Clear filters" link button.
- **Detail page:** `PageHeader` with breadcrumbs → optional `TabNav` → cards with `SectionHeading`s.
- **Choices:** `.ui-segmented` for 2–4 view options, always on a `<fieldset>` so the radios have a group name: `<fieldset class="ui-segmented"><legend class="sr-only">Calendar view</legend><label><input type="radio" …> Month</label>…</fieldset>`. `.ui-radio-card` labels for choices that need a description, inside `<app-fieldset legend="…">`.
- **Public page:** call `Seo.apply({ title, description, path, structuredData? })` in the constructor (unique title and description, canonical URL, Open Graph and Twitter cards with `public/og-image.png`); omit `path` for pages that must not be indexed. One `h1`, sections labelled by their `h2`, dark blocks get `.ui-on-dark`, and section content sits inside the same `max-w-6xl px-4 sm:px-6 lg:px-8` column.
- **Drawer:** `DialogService.openDrawer()` (the shell uses it for mobile navigation; use `side: 'right'` for details beside a list).

## Feedback patterns

| Situation                                                                                                         | Use                                                                          |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| An action succeeded ("Property saved", "Link copied") or a background action failed without a place on screen     | Toast (`ToastService`)                                                       |
| A persistent condition the user should see while on the page (feed failing, plan limit reached, provisional data) | `Callout`                                                                    |
| A form submission failed                                                                                          | Field errors + danger `Callout` with `role="alert"`                          |
| Destructive or hard-to-undo actions (remove demo data, delete a connection, regenerate a hub link)                | `DialogService.confirm({ tone: 'danger', confirmLabel: 'Regenerate link' })` |
| Status of a thing in a list                                                                                       | `Badge`, `HealthBadge`, `ChannelBadge`                                       |

Write messages in plain language: what happened, then what to do. Never blame the user, never promise what iCal cannot do.

## Accessibility rules

- One `h1` per page (PageHeader); headings in order; landmarks come from the shell (skip link, `nav aria-label="Main"`, `main#main-content`) or the public layout (`banner`, `main#main`, `contentinfo`).
- Page titles: every route gets one from `AppTitleStrategy` (route `title`, else the nav label) as "Page · Workspace · Stayledger"; give new routes a `title`. Marketing pages set theirs with `Seo.apply()`.
- Focus after navigation: the shell moves focus to the new page's `h1` (or `<main>`), unless focus is still inside the page (tab links, filters); query-only changes never move focus. The public site does the same and focuses the section heading for `#fragment` links, which land below the sticky header.
- Every control has a visible label (`Field`) or, when icon-only, `appIconButton="…"`; icons are `aria-hidden="true"`.
- Status never relies on colour alone: badges carry text, meters expose `aria-valuetext`, channel colours sit next to names.
- Text contrast ≥ 4.5:1 (all `ink-*` tokens on all surfaces qualify); control boundaries and focus indicators ≥ 3:1. Focus is always visible: 2px `--focus-ring` outline (paper on `.ui-on-dark` blocks), or on inputs a 1px border plus 1px ring in brand/danger; never removed without a replacement.
- Keyboard: everything reachable by Tab; menus and dialogs trap and restore focus and close on Esc; no keyboard traps elsewhere.
- Tables: `<caption>`, `scope="col"`/`scope="row"`, numbers right-aligned with `.num`.
- Dynamic updates: toasts announce through the LiveAnnouncer, politely (errors assertively), even from dialogs; use `role="alert"` on callouts that appear after an action; loading regions use `aria-busy`; live regions must exist before their content changes (never `@if` a region together with its message).
- Respect `prefers-reduced-motion` (handled globally) and keep touch targets ≥ 32px (`size="sm"` is the minimum).
- Prerendered marketing pages must stay SSR-safe: no `window`/`document`/storage outside `afterNextRender`, static ids only.
