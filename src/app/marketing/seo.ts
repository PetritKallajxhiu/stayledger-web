import { DOCUMENT, inject, Service } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

/**
 * Public origin used for canonical and Open Graph URLs. Also hard-coded in
 * public/robots.txt and public/sitemap.xml: change all three together once
 * the product name and domain are confirmed.
 */
export const SITE_URL = 'https://stayledger.app';

export const DEFAULT_TITLE =
  'Stayledger: calendar sync health and night caps for multi-platform hosts';
export const DEFAULT_DESCRIPTION =
  'One calm ledger of every stay across Airbnb, Booking.com, Vrbo and more. Catch double bookings and broken calendar links early, and count nights against local limits.';

/** Social preview card (public/og-image.png, 1200 × 630). */
export const SOCIAL_IMAGE = {
  url: `${SITE_URL}/og-image.png`,
  width: '1200',
  height: '630',
  alt: 'Stayledger: every stay, on every platform, in one calm ledger.',
} as const;

export interface PageMeta {
  title: string;
  description: string;
  /** Path of the page, e.g. `/pricing`; omit for pages that must not be indexed. */
  path?: string;
  /** schema.org JSON-LD for the page (written as a script tag in <head>). */
  structuredData?: Readonly<Record<string, unknown>>;
}

const STRUCTURED_DATA_ID = 'structured-data';

const SOCIAL_TAGS = [
  'property="og:title"',
  'property="og:description"',
  'property="og:url"',
  'property="og:type"',
  'property="og:site_name"',
  'property="og:locale"',
  'property="og:image"',
  'property="og:image:width"',
  'property="og:image:height"',
  'property="og:image:alt"',
  'name="twitter:card"',
  'name="twitter:title"',
  'name="twitter:description"',
  'name="twitter:image"',
  'name="twitter:image:alt"',
];

/** JSON for a <script> element: `<` is escaped so the text can never close the tag. */
export function scriptSafeJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * Title, description, canonical URL, social cards and structured data for
 * marketing pages. Runs during prerendering, so every static page ships its
 * own tags; pages without a `path` are marked noindex and lose every
 * page-specific tag left by the previous page.
 */
@Service()
export class Seo {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  apply(page: PageMeta): void {
    this.title.setTitle(page.title);
    this.meta.updateTag({ name: 'description', content: page.description });
    this.setStructuredData(page.structuredData ?? null);
    if (!page.path) {
      this.removeSocialTags();
      this.removeCanonical();
      this.meta.updateTag({ name: 'robots', content: 'noindex' });
      return;
    }
    const url = `${SITE_URL}${page.path === '/' ? '/' : page.path}`;
    this.meta.removeTag('name="robots"');
    this.meta.updateTag({ property: 'og:title', content: page.title });
    this.meta.updateTag({ property: 'og:description', content: page.description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:site_name', content: 'Stayledger' });
    this.meta.updateTag({ property: 'og:locale', content: 'en_GB' });
    this.meta.updateTag({ property: 'og:image', content: SOCIAL_IMAGE.url });
    this.meta.updateTag({ property: 'og:image:width', content: SOCIAL_IMAGE.width });
    this.meta.updateTag({ property: 'og:image:height', content: SOCIAL_IMAGE.height });
    this.meta.updateTag({ property: 'og:image:alt', content: SOCIAL_IMAGE.alt });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: page.title });
    this.meta.updateTag({ name: 'twitter:description', content: page.description });
    this.meta.updateTag({ name: 'twitter:image', content: SOCIAL_IMAGE.url });
    this.meta.updateTag({ name: 'twitter:image:alt', content: SOCIAL_IMAGE.alt });
    this.canonical().setAttribute('href', url);
  }

  /** Restores the defaults when leaving the marketing site for the app. */
  reset(): void {
    this.title.setTitle(DEFAULT_TITLE);
    this.meta.updateTag({ name: 'description', content: DEFAULT_DESCRIPTION });
    this.removeSocialTags();
    this.meta.removeTag('name="robots"');
    this.removeCanonical();
    this.setStructuredData(null);
  }

  private removeSocialTags(): void {
    for (const selector of SOCIAL_TAGS) this.meta.removeTag(selector);
  }

  private canonical(): HTMLLinkElement {
    const existing = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (existing) return existing;
    const link = this.document.createElement('link');
    link.setAttribute('rel', 'canonical');
    this.document.head.appendChild(link);
    return link;
  }

  private removeCanonical(): void {
    this.document.head.querySelector('link[rel="canonical"]')?.remove();
  }

  private setStructuredData(data: Readonly<Record<string, unknown>> | null): void {
    const head = this.document.head;
    let script = head.querySelector<HTMLScriptElement>(`script#${STRUCTURED_DATA_ID}`);
    if (!data) {
      script?.remove();
      return;
    }
    if (!script) {
      script = this.document.createElement('script');
      script.id = STRUCTURED_DATA_ID;
      script.type = 'application/ld+json';
      head.appendChild(script);
    }
    script.textContent = scriptSafeJson(data);
  }
}
