import { LiveAnnouncer } from '@angular/cdk/a11y';
import { ApplicationRef, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAppIcons } from './icons';
import { ToastService } from './toast';
import { mountToaster, Toaster } from './toaster';

describe('Toaster', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideAppIcons()] }));
  afterEach(() => document.querySelectorAll('body > app-toaster').forEach((el) => el.remove()));

  it('announces toasts politely, and errors assertively, through the live announcer', async () => {
    const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
    const toasts = TestBed.inject(ToastService);

    toasts.success('Property saved');
    toasts.error('Could not sign out', { message: 'Check your connection.' });

    expect(announce).toHaveBeenNthCalledWith(1, 'Property saved', 'polite');
    expect(announce).toHaveBeenNthCalledWith(
      2,
      'Could not sign out. Check your connection.',
      'assertive',
    );
  });

  it('renders a labelled list that is not itself a live region', async () => {
    const fixture = TestBed.createComponent(Toaster);
    TestBed.inject(ToastService).info('Sync started', { message: 'This takes a few seconds.' });
    await fixture.whenStable();

    const region: HTMLElement = fixture.nativeElement.querySelector('section');
    expect(region.getAttribute('aria-label')).toBe('Notifications');
    expect(fixture.nativeElement.querySelector('[aria-live]')).toBeNull();
    expect(region.textContent).toContain('Sync started');
    expect(region.textContent).toContain('This takes a few seconds.');
  });

  it('pauses countdowns while focus is inside and resumes when it leaves', async () => {
    const fixture = TestBed.createComponent(Toaster);
    const toasts = TestBed.inject(ToastService);
    const pause = vi.spyOn(toasts, 'pause');
    const resume = vi.spyOn(toasts, 'resume');
    toasts.success('Copied');
    await fixture.whenStable();

    const region: HTMLElement = fixture.nativeElement.querySelector('section');
    region.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(pause).toHaveBeenCalled();
    region.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    expect(resume).toHaveBeenCalled();
  });

  it('dismisses a toast from its button', async () => {
    const fixture = TestBed.createComponent(Toaster);
    TestBed.inject(ToastService).success('Saved');
    await fixture.whenStable();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('Dismiss notification');
    button.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('section')).toBeNull();
  });

  it('mounts once at the end of <body>, outside the app root', async () => {
    const injector = TestBed.inject(EnvironmentInjector);
    mountToaster(injector);
    mountToaster(injector);
    const mounted = document.querySelectorAll('body > app-toaster');
    expect(mounted).toHaveLength(1);

    TestBed.inject(ToastService).success('Workspace created');
    await TestBed.inject(ApplicationRef).whenStable();
    expect(mounted[0]!.textContent).toContain('Workspace created');
  });
});
