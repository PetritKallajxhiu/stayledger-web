# 0008 — Typed Reactive Forms for product forms

**Status:** Accepted (2026-10-18)

## Context

The project brief asked for Reactive Forms. Angular 22 also made Signal Forms (`@angular/forms/signals`) stable in June 2026; they are model-first and fit zoneless, OnPush components well.

## Decision

Use **typed Reactive Forms** (`NonNullableFormBuilder`, explicit control types) for all forms in the MVP.

Reasons:

- Explicitly requested, mature and fully supported in Angular 22, with a large body of examples and testing patterns.
- Signal Forms had been stable for about four months at the time of the decision; fewer patterns and third-party integrations exist.
- In a zoneless app, Reactive Forms still render correctly because control directives react to DOM events. Derived state from `valueChanges` must go through `toSignal()` rather than being read imperatively.

Server-side validation errors (RFC 9457 `errors[]`) are mapped onto controls with `ApiError.fieldError(field)` and shown by the design system's `FieldErrors` component.

## Consequences

- If Signal Forms become the clear Angular default, migration can happen form by form; both APIs coexist.
