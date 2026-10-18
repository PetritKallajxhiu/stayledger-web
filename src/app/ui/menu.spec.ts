import { ApplicationRef, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAppIcons } from './icons';
import { Menu, type MenuAction } from './menu';

@Component({
  imports: [Menu],
  template: `
    <app-menu label="Actions for Canal 2B" iconOnly [items]="items" (selected)="chosen.set($event)">
      <span aria-hidden="true">…</span>
    </app-menu>
  `,
})
class Host {
  readonly items: MenuAction[] = [
    { id: 'edit', label: 'Edit property', icon: 'lucideSettings' },
    { id: 'archive', label: 'Archive', tone: 'danger', separatorBefore: true },
  ];
  readonly chosen = signal<string | null>(null);
}

describe('Menu', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideAppIcons()] }));
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('opens from its labelled trigger and emits the chosen item', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(trigger.getAttribute('aria-label')).toBe('Actions for Canal 2B');
    expect(trigger.getAttribute('aria-haspopup')).toBe('true');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    trigger.click();
    await TestBed.inject(ApplicationRef).whenStable();

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const menu = document.querySelector('[role="menu"]');
    expect(menu?.getAttribute('aria-label')).toBe('Actions for Canal 2B');
    const items = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    expect(items.map((i) => i.textContent?.trim())).toEqual(['Edit property', 'Archive']);
    expect(document.querySelector('[role="separator"]')).not.toBeNull();

    items[1]!.click();
    await TestBed.inject(ApplicationRef).whenStable();

    expect(fixture.componentInstance.chosen()).toBe('archive');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('supports the keyboard: arrows move through items, Escape returns focus to the trigger', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const appRef = TestBed.inject(ApplicationRef);
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    const press = (target: Element, key: string) =>
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

    trigger.focus();
    press(trigger, 'ArrowDown');
    await appRef.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement?.textContent?.trim()).toBe('Edit property');

    press(document.activeElement!, 'ArrowDown');
    await appRef.whenStable();
    expect(document.activeElement?.textContent?.trim()).toBe('Archive');

    press(document.activeElement!, 'Escape');
    await appRef.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
    expect(fixture.componentInstance.chosen()).toBeNull();
  });
});
