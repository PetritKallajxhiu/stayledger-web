/** Path and fragment of a router URL, without the query string. */
export function splitUrl(url: string): { path: string; fragment: string | null } {
  const hash = url.indexOf('#');
  const beforeHash = hash === -1 ? url : url.slice(0, hash);
  const fragment = hash === -1 ? null : decodeURIComponent(url.slice(hash + 1)) || null;
  return { path: beforeHash.split('?', 1)[0] ?? beforeHash, fragment };
}

/** Focuses a non-interactive element (a heading) without scrolling or drawing a ring. */
export function focusQuietly(element: HTMLElement): void {
  if (!element.hasAttribute('tabindex')) element.setAttribute('tabindex', '-1');
  if (element.tabIndex < 0) element.classList.add('outline-none');
  element.focus({ preventScroll: true });
}

/**
 * Where focus should go after a marketing navigation, so keyboard and
 * screen-reader users land where sighted users look:
 * - a fragment (`/#how`): the section's heading;
 * - a new page: its h1, unless focus is already inside the page content.
 * Returns null when focus should stay where it is.
 */
export function navigationFocusTarget(
  main: HTMLElement,
  fragment: string | null,
  pathChanged: boolean,
): HTMLElement | null {
  if (fragment) {
    const target = main.ownerDocument.getElementById(fragment);
    if (target && main.contains(target)) {
      return target.matches('h1, h2, h3')
        ? target
        : (target.querySelector<HTMLElement>('h1, h2, h3') ?? target);
    }
  }
  if (!pathChanged) return null;
  const active = main.ownerDocument.activeElement;
  if (active && active !== main && main.contains(active)) return null;
  return main.querySelector<HTMLElement>('h1') ?? main;
}
