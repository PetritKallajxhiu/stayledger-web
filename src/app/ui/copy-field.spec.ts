import { Clipboard } from '@angular/cdk/clipboard';
import { TestBed } from '@angular/core/testing';
import { CopyField } from './copy-field';
import { provideAppIcons } from './icons';

async function render(copies: boolean) {
  TestBed.configureTestingModule({ providers: [provideAppIcons()] });
  vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(copies);
  const fixture = TestBed.createComponent(CopyField);
  fixture.componentRef.setInput('label', 'Hub link for Airbnb');
  fixture.componentRef.setInput('value', 'https://stayledger.app/api/v1/feeds/abc.ics');
  await fixture.whenStable();
  return fixture;
}

describe('CopyField', () => {
  it('labels the read-only value and names the copy button', async () => {
    const fixture = await render(true);
    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector('input')!;
    expect(element.querySelector('label')?.getAttribute('for')).toBe(input.id);
    expect(input.readOnly).toBe(true);
    expect(input.value).toBe('https://stayledger.app/api/v1/feeds/abc.ics');
    expect(element.querySelector('button')?.textContent).toContain('Copy');
    expect(element.querySelector('button')?.textContent).toContain('Hub link for Airbnb');
  });

  it('confirms a copy visually and through its live region', async () => {
    const fixture = await render(true);
    const element: HTMLElement = fixture.nativeElement;
    element.querySelector('button')!.click();
    await fixture.whenStable();

    expect(TestBed.inject(Clipboard).copy).toHaveBeenCalledWith(
      'https://stayledger.app/api/v1/feeds/abc.ics',
    );
    expect(element.querySelector('button')?.textContent).toContain('Copied');
    const live = element.querySelector('[aria-live="polite"]')!;
    expect(live.textContent?.trim()).toBe('Copied to clipboard.');
  });

  it('explains what to do when copying fails', async () => {
    const fixture = await render(false);
    const element: HTMLElement = fixture.nativeElement;
    element.querySelector('button')!.click();
    await fixture.whenStable();

    const live = element.querySelector('[aria-live="polite"]')!;
    expect(live.textContent?.trim()).toBe('Copying failed. Select the text and copy it manually.');
    expect(live.classList.contains('sr-only')).toBe(false);
  });
});
