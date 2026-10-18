import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { AuthSession, InvitationPreview, MembershipSummary } from '@stayledger/contracts';
import { ApiError } from '../../core/api/api';
import { AuthApi } from '../../core/data/auth-api';
import { MembersApi, OrganizationsApi } from '../../core/data/organizations-api';
import { provideAppIcons } from '../../ui/icons';
import { ToastService } from '../../ui/toast';
import { Invitation } from './invitation';

const TOKEN = 'invite-token-0123456789abcdef';

const PREVIEW: InvitationPreview = {
  organizationName: 'Canal Ways',
  inviterName: 'Maria Lopez',
  email: 'sam@example.com',
  role: 'manager',
  expiresAt: '2026-10-25T09:00:00.000Z',
  accountExists: true,
};

function session(email: string): AuthSession {
  return {
    user: {
      id: 'u2',
      email,
      name: 'Sam Rivera',
      emailVerified: true,
      isPlatformAdmin: false,
      createdAt: '2026-10-01T00:00:00.000Z',
    },
    memberships: [],
  };
}

const MEMBERSHIP: MembershipSummary = {
  organizationId: 'org123',
  organizationName: 'Canal Ways',
  organizationSlug: 'canal-ways',
  role: 'manager',
};

interface Page {
  fixture: ComponentFixture<Invitation>;
  element: HTMLElement;
  membersApi: {
    previewInvitation: ReturnType<typeof vi.fn>;
    acceptInvitation: ReturnType<typeof vi.fn>;
  };
  authApi: { session: ReturnType<typeof vi.fn>; signOut: ReturnType<typeof vi.fn> };
}

/** `signedInAs` null = signed out (the session endpoint answers 401). */
async function open(
  signedInAs: string | null,
  preview: () => Promise<InvitationPreview> = () => Promise.resolve(PREVIEW),
): Promise<Page> {
  const membersApi = {
    previewInvitation: vi.fn(preview),
    acceptInvitation: vi.fn(),
  };
  const authApi = {
    session: vi.fn(() =>
      signedInAs
        ? Promise.resolve(session(signedInAs))
        : Promise.reject(new ApiError(401, 'unauthenticated', 'Sign in.')),
    ),
    signOut: vi.fn().mockResolvedValue(undefined),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideAppIcons(),
      { provide: MembersApi, useValue: membersApi },
      { provide: AuthApi, useValue: authApi },
      { provide: OrganizationsApi, useValue: {} },
    ],
  });
  const fixture = TestBed.createComponent(Invitation);
  fixture.componentRef.setInput('token', TOKEN);
  await fixture.whenStable();
  return { fixture, element: fixture.nativeElement as HTMLElement, membersApi, authApi };
}

function text(element: HTMLElement): string {
  return element.textContent?.replace(/\s+/g, ' ') ?? '';
}

function button(element: HTMLElement, label: string): HTMLButtonElement {
  const found = Array.from(element.querySelectorAll('button')).find(
    (b) => b.textContent?.trim() === label,
  );
  if (!found) throw new Error(`No button "${label}"`);
  return found;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
}

describe('Invitation page', () => {
  it('shows the workspace, inviter, role and expiry, and offers sign-in or sign-up when signed out', async () => {
    const { element, membersApi } = await open(null);
    expect(membersApi.previewInvitation).toHaveBeenCalledWith(TOKEN);
    expect(element.querySelector('h1')?.textContent?.trim()).toBe('Join Canal Ways on Stayledger');
    expect(text(element)).toContain('Maria Lopez invited sam@example.com');
    expect(text(element)).toContain('Manager');
    expect(text(element)).toContain('Runs day-to-day operations');
    expect(element.querySelector('time')?.getAttribute('datetime')).toBe(PREVIEW.expiresAt);

    const link = (label: string) => {
      const anchor = Array.from(element.querySelectorAll('a')).find(
        (a) => a.textContent?.trim() === label,
      );
      return new URL(anchor?.getAttribute('href') ?? '', 'http://localhost');
    };
    const signIn = link('Sign in to accept');
    expect(signIn.pathname).toBe('/signin');
    expect(signIn.searchParams.get('returnUrl')).toBe(`/invite/${TOKEN}`);
    const signUp = link('Create an account');
    expect(signUp.pathname).toBe('/signup');
    expect(signUp.searchParams.get('email')).toBe('sam@example.com');
  });

  it('explains a different signed-in address and offers to sign out', async () => {
    const page = await open('maria@example.com');
    expect(text(page.element)).toContain('This invitation is for sam@example.com');
    expect(text(page.element)).toContain('You are signed in as maria@example.com');
    expect(() => button(page.element, 'Join Canal Ways')).toThrow();

    button(page.element, 'Sign out').click();
    await settle(page.fixture);
    expect(page.authApi.signOut).toHaveBeenCalled();
    expect(text(page.element)).toContain('Sign in to accept');
  });

  it('joins the workspace when signed in with the invited address', async () => {
    const page = await open('Sam@Example.com');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const success = vi.spyOn(TestBed.inject(ToastService), 'success');
    page.membersApi.acceptInvitation.mockResolvedValue(MEMBERSHIP);

    button(page.element, 'Join Canal Ways').click();
    await settle(page.fixture);

    expect(page.membersApi.acceptInvitation).toHaveBeenCalledWith({ token: TOKEN });
    // The session is reloaded so the new workspace appears in the switcher.
    expect(page.authApi.session).toHaveBeenCalledTimes(2);
    expect(success).toHaveBeenCalledWith('Welcome to Canal Ways', {
      message: 'You joined as Manager.',
    });
    expect(navigate).toHaveBeenCalledWith(['/app', 'org123', 'dashboard']);
  });

  it('switches to the mismatch explanation when the API refuses the address', async () => {
    const page = await open('sam@example.com');
    page.membersApi.acceptInvitation.mockRejectedValue(
      new ApiError(
        403,
        'invitation_email_mismatch',
        'This invitation was sent to another address.',
      ),
    );
    button(page.element, 'Join Canal Ways').click();
    await settle(page.fixture);
    expect(text(page.element)).toContain('This invitation is for sam@example.com');
  });

  it('shows a friendly dead end for invalid or expired links', async () => {
    const { element } = await open(null, () =>
      Promise.reject(new ApiError(404, 'token_invalid', 'This invitation is invalid.')),
    );
    expect(element.querySelector('h1')?.textContent?.trim()).toBe('This invitation cannot be used');
    expect(text(element)).toContain('invitations last 7 days');
    expect(element.querySelector('a[href="/"]')).not.toBeNull();
  });

  it('offers a retry when the invitation cannot be loaded', async () => {
    const page = await open(null, () =>
      Promise.reject(new ApiError(0, 'internal_error', 'Cannot reach the server.')),
    );
    expect(text(page.element)).toContain('Cannot reach the server.');
    page.membersApi.previewInvitation.mockResolvedValue(PREVIEW);
    button(page.element, 'Try again').click();
    await settle(page.fixture);
    expect(page.element.querySelector('h1')?.textContent?.trim()).toBe(
      'Join Canal Ways on Stayledger',
    );
  });
});
