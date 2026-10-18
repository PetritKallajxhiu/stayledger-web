import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { AuthSession } from '@stayledger/contracts';
import { ApiError } from '../../core/api/api';
import { SessionStore } from '../../core/auth/session-store';
import { AuthApi } from '../../core/data/auth-api';
import { provideAppIcons } from '../../ui/icons';
import { rememberPendingInvitation } from './pending-invitation';
import { VerifyEmail } from './verify-email';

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
const WRONG_PASSWORD =
  'That is not the password you chose when you signed up. If you do not remember it, reset your password instead.';

interface Page {
  fixture: ComponentFixture<VerifyEmail>;
  element: HTMLElement;
}

/** Opens the page for `token`, with the API, session and router mocked. */
async function setup(token?: string) {
  const authApi = { verifyEmail: vi.fn(), resendVerification: vi.fn() };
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
  return { ...(await open(token)), authApi, session, navigate };
}

/** Another instance of the page in the same test module. */
async function open(token?: string): Promise<Page> {
  const fixture = TestBed.createComponent(VerifyEmail);
  if (token !== undefined) fixture.componentRef.setInput('token', token);
  await fixture.whenStable();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

afterEach(() => {
  localStorage.clear();
});

function passwordInput(element: HTMLElement): HTMLInputElement {
  return element.querySelector<HTMLInputElement>('input[formcontrolname=password]')!;
}

/** Waits for the async handler and the next render. */
async function settle({ fixture }: Page): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
}

/** Types `password`, submits the form and waits for the result to render. */
async function confirm(page: Page, password = 'canal-house-2026'): Promise<void> {
  const input = passwordInput(page.element);
  input.value = password;
  input.dispatchEvent(new Event('input'));
  page.element.querySelector('form')!.dispatchEvent(new Event('submit'));
  await settle(page);
}

function heading(element: HTMLElement): string {
  return element.querySelector('h1')?.textContent?.trim() ?? '';
}

function alertText(element: HTMLElement): string {
  return element.querySelector('[role=alert]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

describe('VerifyEmail', () => {
  it('asks for the sign-up password instead of confirming on load', async () => {
    const page = await setup('token-abc');
    expect(heading(page.element)).toBe('Confirm your email');
    expect(page.authApi.verifyEmail).not.toHaveBeenCalled();

    const input = passwordInput(page.element);
    expect(input.type).toBe('password');
    expect(input.getAttribute('autocomplete')).toBe('current-password');
    expect(document.activeElement).toBe(input);
    const forgot = page.element.querySelector<HTMLAnchorElement>('a[href="/forgot-password"]');
    expect(forgot?.textContent?.trim()).toBe('Forgot your password?');
  });

  it('does not call the API without a password', async () => {
    const page = await setup('token-abc');
    page.element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle(page);
    expect(page.authApi.verifyEmail).not.toHaveBeenCalled();
    expect(page.element.textContent).toContain('This field is required.');
  });

  it('confirms with the token and password, signs in and continues to the app', async () => {
    const page = await setup(' token-abc ');
    page.authApi.verifyEmail.mockResolvedValue(SESSION);
    await confirm(page);
    expect(page.authApi.verifyEmail).toHaveBeenCalledWith({
      token: 'token-abc',
      password: 'canal-house-2026',
    });
    expect(page.session.set).toHaveBeenCalledWith(SESSION);
    expect(page.navigate).toHaveBeenCalledWith('/app', { replaceUrl: true });
  });

  it('returns to the invitation the account was created for', async () => {
    rememberPendingInvitation('invite-token');
    const page = await setup('token-abc');
    page.authApi.verifyEmail.mockResolvedValue(SESSION);
    await confirm(page);
    expect(page.navigate).toHaveBeenCalledWith('/invite/invite-token', { replaceUrl: true });
  });

  it('shows a wrong password on the field and lets the user try again', async () => {
    const page = await setup('token-abc');
    page.authApi.verifyEmail
      .mockRejectedValueOnce(
        new ApiError(422, 'validation_failed', 'Some fields are invalid.', [
          { field: 'password', message: WRONG_PASSWORD },
        ]),
      )
      .mockResolvedValueOnce(SESSION);
    await confirm(page, 'not the right one');

    expect(heading(page.element)).toBe('Confirm your email');
    const input = passwordInput(page.element);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(page.element.textContent).toContain(WRONG_PASSWORD);
    expect(page.element.querySelector('[role=alert]')).toBeNull();
    expect(page.session.set).not.toHaveBeenCalled();

    await confirm(page, 'canal-house-2026');
    expect(page.authApi.verifyEmail).toHaveBeenLastCalledWith({
      token: 'token-abc',
      password: 'canal-house-2026',
    });
    expect(page.navigate).toHaveBeenCalledWith('/app', { replaceUrl: true });
  });

  it('offers a new link when the link is invalid, expired or used', async () => {
    const page = await setup('token-abc');
    page.authApi.verifyEmail.mockRejectedValue(
      new ApiError(400, 'token_invalid', 'This link is invalid or has expired.'),
    );
    page.authApi.resendVerification.mockResolvedValue({ message: 'Check your inbox.' });
    await confirm(page);
    expect(heading(page.element)).toBe('This link has expired or was already used');

    const email = page.element.querySelector<HTMLInputElement>('input[type=email]')!;
    email.value = 'maria@example.com';
    email.dispatchEvent(new Event('input'));
    page.element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle(page);
    expect(page.authApi.resendVerification).toHaveBeenCalledWith({ email: 'maria@example.com' });
    expect(page.element.querySelector('[aria-live=polite]')?.textContent).toContain(
      'a new link is on its way',
    );
  });

  it('treats a malformed token like an invalid link', async () => {
    const page = await setup('short');
    page.authApi.verifyEmail.mockRejectedValue(
      new ApiError(422, 'validation_failed', 'Some fields are invalid.', [
        { field: 'token', message: 'token must be longer than or equal to 20 characters' },
      ]),
    );
    await confirm(page);
    expect(heading(page.element)).toBe('This link has expired or was already used');
  });

  it('offers a new link straight away without a token', async () => {
    const page = await setup();
    expect(heading(page.element)).toBe('This link has expired or was already used');
    expect(passwordInput(page.element)).toBeNull();
  });

  it('explains the temporary lock and links to a password reset', async () => {
    const page = await setup('token-abc');
    page.authApi.verifyEmail.mockRejectedValue(
      new ApiError(429, 'account_locked', 'Too many failed attempts.'),
    );
    await confirm(page);
    expect(alertText(page.element)).toContain('Paused for 15 minutes');
    const reset = page.element.querySelector<HTMLAnchorElement>('[role=alert] a');
    expect(reset?.getAttribute('href')).toBe('/forgot-password');
  });

  it('asks to wait when rate limited', async () => {
    const page = await setup('token-abc');
    page.authApi.verifyEmail.mockRejectedValue(
      new ApiError(429, 'rate_limited', 'Too many requests.'),
    );
    await confirm(page);
    expect(alertText(page.element)).toContain('Wait a minute, then try again.');
    expect(heading(page.element)).toBe('Confirm your email');
  });

  it('reports other failures and lets the user retry', async () => {
    const page = await setup('token-abc');
    page.authApi.verifyEmail
      .mockRejectedValueOnce(
        new ApiError(0, 'internal_error', 'Cannot reach the server. Check your connection.'),
      )
      .mockResolvedValueOnce(SESSION);
    await confirm(page);
    expect(alertText(page.element)).toContain('Cannot reach the server.');

    await confirm(page);
    expect(page.authApi.verifyEmail).toHaveBeenCalledTimes(2);
    expect(page.session.set).toHaveBeenCalledWith(SESSION);
  });

  it('sends one request per token and password while it is running', async () => {
    const page = await setup('token-abc');
    const pending: ((session: AuthSession) => void)[] = [];
    page.authApi.verifyEmail.mockImplementation(
      () => new Promise<AuthSession>((resolve) => pending.push(resolve)),
    );
    // The same page created again while the request runs, and a page used with another password.
    const again = await open('token-abc');
    const other = await open('token-abc');
    await confirm(page);
    await confirm(again);
    await confirm(other, 'a different password');
    expect(page.authApi.verifyEmail.mock.calls).toEqual([
      [{ token: 'token-abc', password: 'canal-house-2026' }],
      [{ token: 'token-abc', password: 'a different password' }],
    ]);

    pending[0]!(SESSION);
    await settle(page);
    await settle(again);
    expect(page.session.set).toHaveBeenCalledTimes(2);
    expect(page.navigate).toHaveBeenCalledWith('/app', { replaceUrl: true });

    // Once settled, the request is forgotten: submitting again asks the API again.
    await confirm(page);
    expect(page.authApi.verifyEmail).toHaveBeenCalledTimes(3);
  });
});
