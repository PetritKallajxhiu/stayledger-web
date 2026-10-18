import { ApplicationRef, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DialogService } from './dialog';
import { DialogLayout } from './dialog-layout';
import { provideAppIcons } from './icons';

function button(label: string): HTMLButtonElement {
  const match = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.cdk-overlay-container button'),
  ).find((b) => b.textContent?.trim() === label);
  if (!match) throw new Error(`No button "${label}"`);
  return match;
}

function describedText(dialog: Element | null): string | null {
  const id = dialog?.getAttribute('aria-describedby');
  return id ? (document.getElementById(id)?.textContent?.trim() ?? null) : null;
}

@Component({
  imports: [DialogLayout],
  template: `
    <app-dialog-layout
      heading="Add calendar connection"
      description="Paste the export link from the platform."
    >
      <input aria-label="Export link" />
    </app-dialog-layout>
  `,
})
class DescribedDialog {}

@Component({
  imports: [DialogLayout],
  template: `<app-dialog-layout heading="Rename property"
    ><input aria-label="Name"
  /></app-dialog-layout>`,
})
class PlainDialog {}

@Component({ template: '<nav aria-label="Main"><a href="/">Dashboard</a></nav>' })
class DrawerContent {}

const settle = () => TestBed.inject(ApplicationRef).whenStable();

describe('DialogService', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideAppIcons()] }));
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('labels a dialog by its heading and describes it by its description', async () => {
    TestBed.inject(DialogService).open(DescribedDialog);
    await settle();
    const dialog = document.querySelector('[role="dialog"]');
    const titleId = dialog?.getAttribute('aria-labelledby');
    expect(document.getElementById(titleId!)?.textContent).toBe('Add calendar connection');
    expect(describedText(dialog)).toBe('Paste the export link from the platform.');
  });

  it('drops aria-describedby when the dialog has no description', async () => {
    TestBed.inject(DialogService).open(PlainDialog);
    await settle();
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog?.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog?.hasAttribute('aria-describedby')).toBe(false);
  });

  it('opens a named drawer on the requested side', async () => {
    const ref = TestBed.inject(DialogService).openDrawer(DrawerContent, {
      ariaLabel: 'Navigation',
      side: 'right',
    });
    await settle();
    const drawer = document.querySelector('[role="dialog"]');
    expect(drawer?.getAttribute('aria-label')).toBe('Navigation');
    const pane = document.querySelector('.cdk-overlay-pane');
    expect(pane?.classList).toContain('ui-drawer-pane');
    expect(pane?.classList).toContain('ui-drawer-right');
    ref.close();
  });
});

describe('DialogService.confirm', () => {
  const options = {
    heading: 'Remove demo data?',
    message: 'This deletes the sample properties and reservations.',
    confirmLabel: 'Remove demo data',
    tone: 'danger' as const,
  };

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  /** Opens the dialog and waits for it to render; the result is wrapped so awaiting does not wait for it. */
  async function open(): Promise<{ result: Promise<boolean> }> {
    const result = TestBed.inject(DialogService).confirm(options);
    await settle();
    return { result };
  }

  it('renders a labelled and described alert dialog', async () => {
    await open();
    const dialog = document.querySelector('[role="alertdialog"]');
    const titleId = dialog?.getAttribute('aria-labelledby');
    expect(titleId).toBeTruthy();
    expect(document.getElementById(titleId!)?.textContent).toBe('Remove demo data?');
    expect(describedText(dialog)).toBe('This deletes the sample properties and reservations.');
  });

  it('resolves true when confirmed', async () => {
    const { result } = await open();
    button('Remove demo data').click();
    await expect(result).resolves.toBe(true);
  });

  it('resolves false when cancelled', async () => {
    const { result } = await open();
    button('Cancel').click();
    await expect(result).resolves.toBe(false);
  });

  it('resolves false when dismissed with Escape', async () => {
    const { result } = await open();
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
    Object.defineProperty(escape, 'keyCode', { value: 27 });
    document.body.dispatchEvent(escape);
    await expect(result).resolves.toBe(false);
  });
});
