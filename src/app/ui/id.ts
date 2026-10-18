let counter = 0;

/**
 * Unique DOM id for client-rendered UI (label/aria wiring). Prerendered
 * marketing pages use static ids instead, so hydration never depends on order.
 */
export function uniqueId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}
