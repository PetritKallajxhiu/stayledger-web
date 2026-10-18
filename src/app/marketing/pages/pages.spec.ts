import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideAppIcons } from '../../ui/icons';
import { MARKETING_ROUTES } from '../marketing.routes';
import { SITE_URL } from '../seo';

/** What every prerendered page must ship: the same checks a crawler or screen reader makes first. */
const PAGES = ['/', '/pricing', '/integrations', '/security'] as const;

async function render(url: string) {
  TestBed.configureTestingModule({
    providers: [provideAppIcons(), provideRouter(MARKETING_ROUTES)],
  });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  const document = TestBed.inject(DOCUMENT);
  return { root: harness.fixture.nativeElement as HTMLElement, head: document.head, document };
}

describe('Marketing pages', () => {
  const titles = new Set<string>();

  for (const path of PAGES) {
    it(`${path} has a unique title, description, canonical URL, landmarks and one h1`, async () => {
      const { root, head, document } = await render(path);

      expect(document.title).toMatch(/Stayledger/);
      expect(titles.has(document.title)).toBe(false);
      titles.add(document.title);

      const description = head.querySelector('meta[name="description"]')?.getAttribute('content');
      expect(description?.length).toBeGreaterThan(50);
      expect(head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
        `${SITE_URL}${path}`,
      );
      expect(head.querySelector('meta[property="og:image"]')).not.toBeNull();

      expect(root.querySelectorAll('h1')).toHaveLength(1);
      expect(root.querySelector('main h1')).not.toBeNull();
      expect(root.querySelectorAll('[role="banner"]')).toHaveLength(1);
      expect(root.querySelectorAll('[role="contentinfo"]')).toHaveLength(1);
    });
  }

  it('never claims to prevent double bookings or to know exact let nights', async () => {
    const { root } = await render('/');
    const text = root.textContent ?? '';
    expect(text).not.toMatch(/prevents double bookings|we prevent/i);
    expect(text).not.toMatch(/know exactly how many nights/i);
    expect(text).toContain('Does Stayledger prevent double bookings?');
  });
});
