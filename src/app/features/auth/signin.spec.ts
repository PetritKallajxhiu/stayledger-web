import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { AuthSession } from '@stayledger/contracts';
import { ApiError } from '../../core/api/api';
import { SessionStore } from '../../core/auth/session-store';
import { AuthApi } from '../../core/data/auth-api';
import { provideAppIcons } from '../../ui/icons';
import { SignIn } from './signin';

const SESSION: AuthSession = {
  user: {
    id: 'u1',
    email: 'maria@example.com',
    name: 'Maria Lopez',
    emailVerified: true,
    isPlatformAdmin: false,
    createdAt: '2026-10-01T00:00:00.000Z',
  },
  memberships: [],
};

interface Setup {
  fixture: ComponentFixture<SignIn>;
  element: HTMLElement;
  authApi: { signIn: ReturnType<typeof vi.fn>; resendVerification: ReturnType<typeof vi.fn> };
  session: { set: ReturnType<typeof vi.fn> };
  navigate: ReturnType<typeof vi.fn>;
}

async function setup(inputs: { returnUrl?: string; expired?: string } = {}): Promise<Setup> {
  const authApi = { signIn: vi.fn(), resendVerification: vi.fn() };
  const session = { set: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideAppIcons(),
      { provide: AuthApi, useValue: authApi },
      { provide: SessionStore, useValue: session },
    ],
  });
  const navigate = vi.fn().mockResolvedValue(true);
  vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockImplementation(navigate);
  const fixture = TestBed.createComponent(SignIn);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  return { fixture, element: fixture.nativeElement as HTMLElement, authApi, session, navigate };
}

function type(element: HTMLElement, selector: string, value: string): void {
  const input = element.querySelector<HTMLInputElement>(selector)!;
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

/** Fills the form, submits it and waits for the async handler and the next render. */
async function submit({ fixture, element }: Setup): Promise<void> {
  type(element, 'input[type=email]', 'maria@example.com');
  type(element, 'input[formcontrolname=password]', 'canal-house-2026');
  element.querySelector('form')!.dispatchEvent(new Event('submit'));
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
}

function alertText(element: HTMLElement): string {
  return element.querySelector('[role=alert]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

describe('SignIn', () => {
  it('signs in, stores the session and returns to a safe returnUrl', async () => {
    const page = await setup({ returnUrl: '/invite/token-abc' });
    page.authApi.signIn.mockResolvedValue(SESSION);
    await submit(page);
    expect(page.authApi.signIn).toHaveBeenCalledWith({
      email: 'maria@example.com',
      password: 'canal-house-2026',
    });
    expect(page.session.set).toHaveBeenCalledWith(SESSION);
    expect(page.navigate).toHaveBeenCalledWith('/invite/token-abc');
  });

  it('ignores a returnUrl that points to another site', async () => {
    const page = await setup({ returnUrl: '//evil.example/phish' });
    page.authApi.signIn.mockResolvedValue(SESSION);
    await submit(page);
    expect(page.navigate).toHaveBeenCalledWith('/app');
  });

  it('does not call the API while the form is invalid', async () => {
    const page = await setup();
    page.element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await page.fixture.whenStable();
    expect(page.authApi.signIn).not.toHaveBeenCalled();
    expect(page.element.textContent).toContain('This field is required.');
  });

  it('explains wrong credentials as a form-level error', async () => {
    const page = await setup();
    page.authApi.signIn.mockRejectedValue(
      new ApiError(401, 'invalid_credentials', 'Incorrect email or password.'),
    );
    await submit(page);
    expect(alertText(page.element)).toBe('Incorrect email or password. Check both and try again.');
    expect(page.session.set).not.toHaveBeenCalled();
  });

  it('offers a new verification link for unconfirmed addresses', async () => {
    const page = await setup();
    page.authApi.signIn.mockRejectedValue(
      new ApiError(403, 'email_not_verified', 'Confirm your email address first.'),
    );
    page.authApi.resendVerification.mockResolvedValue({ message: 'Check your inbox.' });
    await submit(page);
    expect(alertText(page.element)).toContain('Confirm your email first');
    expect(alertText(page.element)).toContain('maria@example.com');

    const resend = Array.from(page.element.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Send a new link',
    )!;
    resend.click();
    await new Promise((resolve) => setTimeout(resolve));
    await page.fixture.whenStable();
    expect(page.authApi.resendVerification).toHaveBeenCalledWith({ email: 'maria@example.com' });
    expect(page.element.querySelector('[aria-live=polite]')?.textContent).toContain(
      'New link sent to maria@example.com',
    );
  });

  it('explains the temporary lock and links to a password reset', async () => {
    const page = await setup();
    page.authApi.signIn.mockRejectedValue(
      new ApiError(429, 'account_locked', 'Too many failed attempts.'),
    );
    await submit(page);
    expect(alertText(page.element)).toContain('Sign-in paused for 15 minutes');
    const reset = page.element.querySelector<HTMLAnchorElement>('[role=alert] a');
    expect(reset?.getAttribute('href')).toBe('/forgot-password');
  });

  it('asks to wait when rate limited', async () => {
    const page = await setup();
    page.authApi.signIn.mockRejectedValue(new ApiError(429, 'rate_limited', 'Too many requests.'));
    await submit(page);
    expect(alertText(page.element)).toContain('Wait a minute, then try again.');
  });

  it('shows a calm notice after the session expired', async () => {
    const page = await setup({ expired: '1' });
    expect(page.element.textContent).toContain('You were signed out');
    expect(page.element.querySelector('[role=alert]')).toBeNull();
  });
});
