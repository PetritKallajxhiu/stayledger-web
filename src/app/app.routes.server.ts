import { RenderMode, type ServerRoute } from '@angular/ssr';

/**
 * Marketing pages are prerendered to static HTML for SEO and fast first paint.
 * Everything else (auth and the product) renders in the browser only, so no
 * user data or API calls ever run at build time.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'pricing', renderMode: RenderMode.Prerender },
  { path: 'integrations', renderMode: RenderMode.Prerender },
  { path: 'security', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
