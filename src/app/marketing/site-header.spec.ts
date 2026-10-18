import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideAppIcons } from '../ui/icons';
import { SiteHeader } from './site-header';

async function render() {
  TestBed.configureTestingModule({ providers: [provideAppIcons(), provideRouter([])] });
  const fixture = TestBed.createComponent(SiteHeader);
  await fixture.whenStable();
  const element: HTMLElement = fixture.nativeElement;
  const toggle = element.querySelector<HTMLButtonElement>('button[aria-controls="site-menu"]')!;
  const menu = element.querySelector<HTMLElement>('#site-menu')!;
  return { fixture, element, toggle, menu };
}

const escape = () =>
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

describe('SiteHeader', () => {
  it('is the banner landmark with a stable, stateful menu toggle', async () => {
    const { fixture, element, toggle, menu } = await render();
    expect(element.getAttribute('role')).toBe('banner');
    expect(toggle.getAttribute('aria-label')).toBe('Menu');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(menu.hidden).toBe(true);

    toggle.click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-label')).toBe('Menu');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(menu.hidden).toBe(false);
  });

  it('closes on Escape and returns focus to the toggle when focus was in the menu', async () => {
    const { fixture, toggle, menu } = await render();
    toggle.click();
    await fixture.whenStable();
    menu.querySelector<HTMLAnchorElement>('a')!.focus();

    escape();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(menu.hidden).toBe(true);
    expect(document.activeElement).toBe(toggle);
  });

  it('ignores Escape while the menu is closed', async () => {
    const { fixture, toggle } = await render();
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();

    escape();
    await fixture.whenStable();
    expect(document.activeElement).toBe(outside);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    outside.remove();
  });
});
