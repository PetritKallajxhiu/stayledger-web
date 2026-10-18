import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideAppIcons } from './icons';
import { PageHeader } from './page-header';
import { TabNav } from './tab-nav';

@Component({
  imports: [PageHeader, TabNav],
  template: `
    <app-page-header
      heading="Canal 2B"
      description="Amsterdam · 3 calendar connections"
      [breadcrumbs]="[{ label: 'Properties', link: '/properties' }]"
    />
    <app-tab-nav
      label="Property sections"
      [tabs]="[
        { label: 'Overview', link: '/properties/canal', exact: true },
        { label: 'Calendars', link: '/properties/canal/calendars' },
      ]"
    />
  `,
})
class PropertyPage {}

async function render(url: string): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    providers: [
      provideAppIcons(),
      provideRouter([
        { path: 'properties', children: [] },
        { path: 'properties/canal', component: PropertyPage },
        { path: 'properties/canal/calendars', component: PropertyPage },
      ]),
    ],
  });
  const harness = await RouterTestingHarness.create(url);
  return harness.routeNativeElement as HTMLElement;
}

describe('PageHeader', () => {
  it('renders the single, focusable h1 with breadcrumbs', async () => {
    const element = await render('/properties/canal');
    const headings = element.querySelectorAll('h1');
    expect(headings).toHaveLength(1);
    expect(headings[0]!.textContent).toBe('Canal 2B');
    expect(headings[0]!.getAttribute('tabindex')).toBe('-1');
    const crumbs = element.querySelector('nav[aria-label="Breadcrumb"]');
    expect(crumbs?.querySelector('a')?.getAttribute('href')).toBe('/properties');
  });
});

describe('TabNav', () => {
  it('marks only the active tab with aria-current="page"', async () => {
    const element = await render('/properties/canal/calendars');
    const nav = element.querySelector('nav[aria-label="Property sections"]')!;
    const current = Array.from(nav.querySelectorAll('a[aria-current="page"]'));
    expect(current.map((a) => a.textContent?.trim())).toEqual(['Calendars']);
  });

  it('matches the index tab exactly', async () => {
    const element = await render('/properties/canal');
    const nav = element.querySelector('nav[aria-label="Property sections"]')!;
    const current = Array.from(nav.querySelectorAll('a[aria-current="page"]'));
    expect(current.map((a) => a.textContent?.trim())).toEqual(['Overview']);
  });

  it.each([
    ['/properties/canal?status=open', 'Overview'],
    ['/properties/canal/calendars?connect=1', 'Calendars'],
  ])('keeps the tab active when %s adds query params', async (url, active) => {
    const element = await render(url);
    const nav = element.querySelector('nav[aria-label="Property sections"]')!;
    const current = Array.from(nav.querySelectorAll('a[aria-current="page"]'));
    expect(current.map((a) => a.textContent?.trim())).toEqual([active]);
  });
});
