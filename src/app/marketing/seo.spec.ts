import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, scriptSafeJson, Seo, SITE_URL } from './seo';

function meta(selector: string): string | null {
  return (
    TestBed.inject(DOCUMENT).head.querySelector(`meta[${selector}]`)?.getAttribute('content') ??
    null
  );
}

function canonical(): string | null {
  return (
    TestBed.inject(DOCUMENT).head.querySelector('link[rel="canonical"]')?.getAttribute('href') ??
    null
  );
}

function structuredData(): string | null {
  return TestBed.inject(DOCUMENT).head.querySelector('script#structured-data')?.textContent ?? null;
}

describe('Seo', () => {
  afterEach(() => TestBed.inject(Seo).reset());

  it('writes title, description, canonical, social card and structured data for indexed pages', () => {
    TestBed.inject(Seo).apply({
      title: 'Pricing · Stayledger',
      description: 'Per-property pricing.',
      path: '/pricing',
      structuredData: { '@type': 'WebPage', name: 'Pricing' },
    });
    expect(TestBed.inject(DOCUMENT).title).toBe('Pricing · Stayledger');
    expect(meta('name="description"')).toBe('Per-property pricing.');
    expect(canonical()).toBe(`${SITE_URL}/pricing`);
    expect(meta('property="og:url"')).toBe(`${SITE_URL}/pricing`);
    expect(meta('property="og:image"')).toBe(`${SITE_URL}/og-image.png`);
    expect(meta('name="twitter:card"')).toBe('summary_large_image');
    expect(meta('name="robots"')).toBeNull();
    expect(JSON.parse(structuredData()!)).toEqual({ '@type': 'WebPage', name: 'Pricing' });
  });

  it('marks pages without a path noindex and drops the previous page’s tags', () => {
    const seo = TestBed.inject(Seo);
    seo.apply({ title: 'Home', description: 'Home page.', path: '/', structuredData: { a: 1 } });
    seo.apply({ title: 'Page not found · Stayledger', description: 'Not here.' });

    expect(meta('name="robots"')).toBe('noindex');
    expect(canonical()).toBeNull();
    expect(meta('property="og:title"')).toBeNull();
    expect(meta('property="og:url"')).toBeNull();
    expect(meta('name="twitter:card"')).toBeNull();
    expect(structuredData()).toBeNull();
  });

  it('restores the defaults when leaving the public site', () => {
    const seo = TestBed.inject(Seo);
    seo.apply({
      title: 'Security · Stayledger',
      description: 'How we protect data.',
      path: '/security',
    });
    seo.reset();

    expect(TestBed.inject(DOCUMENT).title).toBe(DEFAULT_TITLE);
    expect(meta('name="description"')).toBe(DEFAULT_DESCRIPTION);
    expect(canonical()).toBeNull();
    expect(meta('property="og:image"')).toBeNull();
    expect(meta('name="robots"')).toBeNull();
  });

  it('escapes structured data so it cannot close its script tag', () => {
    expect(scriptSafeJson({ name: '</script><b>' })).toBe('{"name":"\\u003c/script>\\u003cb>"}');
  });
});
