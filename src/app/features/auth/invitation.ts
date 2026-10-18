import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  type InvitationPreview,
  INVITATION_TTL_DAYS,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
} from '@stayledger/contracts';
import { ApiError, toApiError } from '../../core/api/api';
import { SessionStore } from '../../core/auth/session-store';
import { MembersApi } from '../../core/data/organizations-api';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { injectNow } from '../../ui/format/now';
import { DateTimePipe, RelativeTimePipe } from '../../ui/format/pipes';
import { Skeleton } from '../../ui/skeleton';
import { ToastService } from '../../ui/toast';
import { AuthHeading } from './auth-heading';
import { rememberPendingInvitation, takePendingInvitation } from './pending-invitation';
import { injectSignOut } from './sign-out';

/** Who is looking at a valid invitation, which decides the next step. */
export type InvitationViewer =
  | { state: 'signed-out' }
  | { state: 'mismatch'; signedInAs: string }
  | { state: 'ready'; signedInAs: string };

/** What the invitation page shows, derived from the preview and who is signed in. */
export type InvitationView =
  | { kind: 'loading' }
  | { kind: 'invalid' }
  | { kind: 'error'; message: string }
  | { kind: 'invite'; preview: InvitationPreview; viewer: InvitationViewer };

function sameEmail(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * `/invite/:token`: shows who invited whom to which workspace and with which
 * role, then the one next step that fits: sign in or sign up (signed out),
 * switch account (signed in with another address), or join.
 */
@Component({
  selector: 'app-invitation',
  imports: [AuthHeading, Button, Callout, DateTimePipe, RelativeTimePipe, RouterLink, Skeleton],
  templateUrl: './invitation.html',
})
export class Invitation {
  private readonly membersApi = inject(MembersApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly endSession = injectSignOut();

  /** Route parameter (component input binding). */
  readonly token = input.required<string>();

  protected readonly roleLabels = ROLE_LABELS;
  protected readonly roleDescriptions = ROLE_DESCRIPTIONS;
  protected readonly invalidLead = `It may have expired (invitations last ${INVITATION_TTL_DAYS} days), been accepted already, or been withdrawn. Ask the person who invited you to send a new one.`;
  protected readonly now = injectNow();
  protected readonly signedIn = this.session.isAuthenticated;

  protected readonly preview = resource({
    params: () => this.token(),
    loader: async ({ params }) => {
      const [preview] = await Promise.all([
        this.membersApi.previewInvitation(params).catch((error: unknown) => {
          throw toApiError(error);
        }),
        // The page works signed in and signed out; it only needs to know which.
        this.session.ensureLoaded().catch(() => null),
      ]);
      return preview;
    },
  });

  protected readonly joining = signal(false);
  protected readonly signingOut = signal(false);
  /** Set when the API refuses the address (e.g. an unconfirmed account with the same email). */
  private readonly refusedByApi = signal(false);
  protected readonly acceptError = signal<string | null>(null);

  protected readonly view = computed<InvitationView>(() => {
    const error = this.preview.error();
    if (error) {
      const gone =
        error instanceof ApiError && (error.code === 'token_invalid' || error.code === 'not_found');
      return gone ? { kind: 'invalid' } : { kind: 'error', message: error.message };
    }
    if (!this.preview.hasValue()) return { kind: 'loading' };
    const preview = this.preview.value();
    const user = this.session.user();
    if (!user) return { kind: 'invite', preview, viewer: { state: 'signed-out' } };
    const matches = !this.refusedByApi() && sameEmail(user.email, preview.email);
    return {
      kind: 'invite',
      preview,
      viewer: { state: matches ? 'ready' : 'mismatch', signedInAs: user.email },
    };
  });

  /** Signing up goes through email verification; remember to come back here afterwards. */
  protected rememberInvitation(): void {
    rememberPendingInvitation(this.token());
  }

  protected async join(): Promise<void> {
    if (this.joining()) return;
    this.joining.set(true);
    this.acceptError.set(null);
    try {
      const membership = await this.membersApi.acceptInvitation({ token: this.token() });
      takePendingInvitation();
      await this.session.refresh();
      this.toasts.success(`Welcome to ${membership.organizationName}`, {
        message: `You joined as ${ROLE_LABELS[membership.role]}.`,
      });
      await this.router.navigate(['/app', membership.organizationId, 'dashboard']);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === 'invitation_email_mismatch') {
        this.refusedByApi.set(true);
      } else if (apiError.code === 'token_invalid') {
        this.preview.reload();
      } else {
        this.acceptError.set(apiError.message);
      }
    } finally {
      this.joining.set(false);
    }
  }

  protected async signOut(): Promise<void> {
    if (this.signingOut()) return;
    this.signingOut.set(true);
    if (await this.endSession()) this.refusedByApi.set(false);
    this.signingOut.set(false);
  }
}
