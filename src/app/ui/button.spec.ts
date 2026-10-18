import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Button, IconButton } from './button';

@Component({
  imports: [Button, IconButton],
  template: `
    <button
      type="button"
      appButton
      variant="primary"
      [loading]="loading()"
      (click)="clicks = clicks + 1"
    >
      Save
    </button>
    <button type="button" appIconButton="Close dialog" variant="ghost">x</button>
  `,
})
class Host {
  readonly loading = signal(false);
  clicks = 0;
}

describe('Button', () => {
  it('marks loading as busy and swallows clicks while loading', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const [save, close] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    );

    expect(save!.dataset['variant']).toBe('primary');
    save!.click();
    expect(fixture.componentInstance.clicks).toBe(1);

    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();
    expect(save!.getAttribute('aria-busy')).toBe('true');
    save!.click();
    expect(fixture.componentInstance.clicks).toBe(1);

    expect(close!.getAttribute('aria-label')).toBe('Close dialog');
    expect(close!.hasAttribute('data-icon-only')).toBe(true);
    expect(close!.classList).toContain('ui-btn');
  });
});
