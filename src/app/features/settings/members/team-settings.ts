import { Component, computed, inject, resource, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideUserPlus } from '@ng-icons/lucide';
import {
  type Invitation,
  INVITATION_TTL_DAYS,
  type Member,
  ROLE_LABELS,
} from '@stayledger/contracts';
import { firstValueFrom } from 'rxjs';
import { toApiError } from '../../../core/api/api';
import { SessionStore } from '../../../core/auth/session-store';
import { MembersApi } from '../../../core/data/organizations-api';
import { OrgContext } from '../../../core/org/org-context';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { Card } from '../../../ui/card';
import { DialogService } from '../../../ui/dialog';
import { EmptyState } from '../../../ui/empty-state';
import { Skeleton } from '../../../ui/skeleton';
import { ToastService } from '../../../ui/toast';
import { InvitationsTable } from './invitations-table';
import { InviteDialog, type InviteDialogData } from './invite-dialog';
import { MembersTable, type RoleChange } from './members-table';
import { isDemotion, type MemberRow, memberRows } from './role-options';

/** `settings/members`: the team, role changes, removal, leaving, and invitations. */
@Component({
  selector: 'app-team-settings',
  imports: [Button, Callout, Card, EmptyState, InvitationsTable, MembersTable, NgIcon, Skeleton],
  viewProviders: [provideIcons({ lucideUserPlus })],
  templateUrl: './team-settings.html',
})
export class TeamSettings {
  private readonly membersApi = inject(MembersApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);
  protected readonly org = inject(OrgContext);

  protected readonly members = resource({
    params: () => this.org.orgId() ?? undefined,
    loader: ({ params }) =>
      this.membersApi.list(params).catch((error: unknown) => {
        throw toApiError(error);
      }),
  });
  protected readonly invitations = resource({
    params: () => this.org.orgId() ?? undefined,
    loader: ({ params }) =>
      this.membersApi.invitations(params).catch((error: unknown) => {
        throw toApiError(error);
      }),
  });

  protected readonly emptyInvitations = `Invite co-hosts, property owners or your accountant. Each invitation link works for ${INVITATION_TTL_DAYS} days.`;
  protected readonly canManage = computed(() => this.org.can('members:manage'));
  protected readonly rows = computed<MemberRow[]>(() =>
    this.members.hasValue() ? memberRows(this.members.value(), this.org.role()) : [],
  );
  protected readonly membersDescription = computed(() => {
    const base = 'People who can sign in to this workspace.';
    const max = this.org.organization()?.plan.entitlements.maxMembers ?? null;
    if (max === null || !this.members.hasValue()) return base;
    const pending = this.invitations.hasValue()
      ? this.invitations.value().filter((i) => i.status === 'pending').length
      : 0;
    return `${base} ${this.members.value().length + pending} of ${max} seats used, counting pending invitations.`;
  });
  /** `"<action>:<id>"` while an action runs, so only that row shows progress. */
  protected readonly busy = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);

  protected async invite(): Promise<void> {
    const actorRole = this.org.role();
    const organization = this.org.organization();
    if (!actorRole || !organization) return;
    const ref = this.dialogs.open<Invitation, InviteDialogData, InviteDialog>(InviteDialog, {
      data: { orgId: organization.id, organizationName: organization.name, actorRole },
      size: 'md',
    });
    const invitation = await firstValueFrom(ref.closed);
    if (!invitation) return;
    this.toasts.success('Invitation sent', {
      message: `${invitation.email} has ${ROLE_LABELS[invitation.role]} access once they accept.`,
    });
    this.invitations.reload();
  }

  protected async changeRole({ member, role }: RoleChange): Promise<void> {
    if (this.busy()) return;
    this.actionError.set(null);
    // Show the choice right away; put the old role back if it is cancelled or fails.
    this.setRole(member.id, role);
    if (member.isCurrentUser && isDemotion(member.role, role)) {
      const confirmed = await this.dialogs.confirm({
        heading: `Change your own role to ${ROLE_LABELS[role]}?`,
        message: `You will have ${ROLE_LABELS[role]} access from now on and cannot raise it again yourself.`,
        confirmLabel: `Become ${ROLE_LABELS[role]}`,
        tone: 'danger',
      });
      if (!confirmed) {
        this.setRole(member.id, member.role);
        return;
      }
    }
    this.busy.set(`role:${member.id}`);
    try {
      const updated = await this.membersApi.update(this.org.requireOrgId(), member.id, { role });
      this.members.update((list) => list?.map((m) => (m.id === updated.id ? updated : m)));
      if (updated.isCurrentUser) await this.session.refresh();
      this.toasts.success(
        updated.isCurrentUser
          ? `You are now ${ROLE_LABELS[updated.role]}`
          : `${updated.name} is now ${ROLE_LABELS[updated.role]}`,
      );
    } catch (error) {
      this.setRole(member.id, member.role);
      this.actionError.set(toApiError(error).message);
    } finally {
      this.busy.set(null);
    }
  }

  protected async remove(member: Member): Promise<void> {
    if (this.busy()) return;
    this.actionError.set(null);
    const confirmed = await this.dialogs.confirm({
      heading: `Remove ${member.name}?`,
      message: `${member.name} loses access to ${this.org.organization()?.name ?? 'this workspace'} straight away. To bring them back, invite them again.`,
      confirmLabel: 'Remove member',
      tone: 'danger',
    });
    if (!confirmed) return;
    this.busy.set(`remove:${member.id}`);
    try {
      await this.membersApi.remove(this.org.requireOrgId(), member.id);
      this.members.update((list) => list?.filter((m) => m.id !== member.id));
      this.toasts.success(`${member.name} was removed`);
      this.org.reload().catch(() => undefined);
    } catch (error) {
      this.actionError.set(toApiError(error).message);
    } finally {
      this.busy.set(null);
    }
  }

  protected async leave(row: MemberRow): Promise<void> {
    if (this.busy()) return;
    if (row.leaveBlocked) {
      this.actionError.set(row.leaveBlocked);
      return;
    }
    this.actionError.set(null);
    const name = this.org.organization()?.name ?? 'this workspace';
    const confirmed = await this.dialogs.confirm({
      heading: `Leave ${name}?`,
      message:
        'You lose access straight away. To come back, someone in the workspace has to invite you again.',
      confirmLabel: 'Leave workspace',
      tone: 'danger',
    });
    if (!confirmed) return;
    this.busy.set(`remove:${row.member.id}`);
    try {
      await this.membersApi.remove(this.org.requireOrgId(), row.member.id);
      await this.session.refresh();
      this.toasts.success(`You left ${name}`);
      // /app opens another workspace (the guards re-resolve the context) or onboarding.
      await this.router.navigate(['/app']);
    } catch (error) {
      this.actionError.set(toApiError(error).message);
    } finally {
      this.busy.set(null);
    }
  }

  protected async resend(invitation: Invitation): Promise<void> {
    if (this.busy()) return;
    this.actionError.set(null);
    this.busy.set(`resend:${invitation.id}`);
    try {
      const updated = await this.membersApi.resendInvitation(
        this.org.requireOrgId(),
        invitation.id,
      );
      this.invitations.update((list) => list?.map((i) => (i.id === updated.id ? updated : i)));
      this.toasts.success('Invitation sent again', {
        message: `A new link is on its way to ${updated.email}. The previous link no longer works.`,
      });
    } catch (error) {
      this.actionError.set(toApiError(error).message);
    } finally {
      this.busy.set(null);
    }
  }

  protected async revoke(invitation: Invitation): Promise<void> {
    if (this.busy()) return;
    this.actionError.set(null);
    const confirmed = await this.dialogs.confirm({
      heading: `Revoke the invitation for ${invitation.email}?`,
      message:
        'The link in their email stops working straight away. You can invite them again later.',
      confirmLabel: 'Revoke invitation',
      tone: 'danger',
    });
    if (!confirmed) return;
    this.busy.set(`revoke:${invitation.id}`);
    try {
      await this.membersApi.revokeInvitation(this.org.requireOrgId(), invitation.id);
      this.invitations.reload();
      this.toasts.success('Invitation revoked');
    } catch (error) {
      this.actionError.set(toApiError(error).message);
    } finally {
      this.busy.set(null);
    }
  }

  private setRole(memberId: string, role: Member['role']): void {
    this.members.update((list) => list?.map((m) => (m.id === memberId ? { ...m, role } : m)));
  }
}
