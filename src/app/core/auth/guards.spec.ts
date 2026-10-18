import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  convertToParamMap,
  provideRouter,
  Router,
  type RouterStateSnapshot,
  type UrlTree,
} from '@angular/router';
import type { AuthSession, Organization } from '@stayledger/contracts';
import { OrgContext } from '../org/org-context';
import { appEntryGuard, authGuard, orgGuard } from './guards';
import { SessionStore } from './session-store';

const ORG_A = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const ORG_B = 'bbbbbbbbbbbbbbbbbbbbbbbb';

function session(memberships: string[]): AuthSession {
  return {
    user: {
      id: 'u1',
      email: 'host@example.com',
      name: 'Host',
      emailVerified: true,
      isPlatformAdmin: false,
      createdAt: '',
    },
    memberships: memberships.map((id) => ({
      organizationId: id,
      organizationName: id,
      organizationSlug: id,
      role: 'owner' as const,
    })),
  };
}

class FakeSessionStore {
  constructor(public value: AuthSession | null) {}
  ensureLoaded = () => Promise.resolve(this.value);
  refresh = () => Promise.resolve(this.value);
  membership = (id: string) => this.value?.memberships.find((m) => m.organizationId === id) ?? null;
}

function setup(store: FakeSessionStore, activate: (id: string) => Promise<Organization>) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: SessionStore, useValue: store },
      { provide: OrgContext, useValue: { activate } },
    ],
  });
  return TestBed.inject(Router);
}

const route = (orgId: string) =>
  ({ paramMap: convertToParamMap({ orgId }) }) as ActivatedRouteSnapshot;
const state = { url: '/app/x' } as RouterStateSnapshot;

async function run(guard: typeof orgGuard, r = route(ORG_A)) {
  return (await TestBed.runInInjectionContext(() => guard(r, state))) as boolean | UrlTree;
}

describe('route guards', () => {
  it('orgGuard activates a workspace the user belongs to (inject() happens before any await)', async () => {
    const activate = vi.fn(() => Promise.resolve({ id: ORG_A } as Organization));
    setup(new FakeSessionStore(session([ORG_A])), activate);
    expect(await run(orgGuard)).toBe(true);
    expect(activate).toHaveBeenCalledWith(ORG_A);
  });

  it('orgGuard falls back to another workspace instead of looping when activation fails', async () => {
    const router = setup(new FakeSessionStore(session([ORG_A, ORG_B])), () =>
      Promise.reject(new Error('gone')),
    );
    const result = await run(orgGuard);
    expect(router.serializeUrl(result as UrlTree)).toBe(`/app/${ORG_B}/dashboard`);
  });

  it('orgGuard sends non-members to /app', async () => {
    const router = setup(new FakeSessionStore(session([ORG_B])), () =>
      Promise.reject(new Error('unused')),
    );
    expect(router.serializeUrl((await run(orgGuard)) as UrlTree)).toBe('/app');
  });

  it('authGuard redirects signed-out users to sign-in with a return URL', async () => {
    const router = setup(new FakeSessionStore(null), () => Promise.reject(new Error('unused')));
    expect(router.serializeUrl((await run(authGuard)) as UrlTree)).toBe(
      '/signin?returnUrl=%2Fapp%2Fx',
    );
  });

  it('appEntryGuard starts onboarding for users without workspaces', async () => {
    const router = setup(new FakeSessionStore(session([])), () =>
      Promise.reject(new Error('unused')),
    );
    expect(router.serializeUrl((await run(appEntryGuard)) as UrlTree)).toBe('/app/onboarding');
  });
});
