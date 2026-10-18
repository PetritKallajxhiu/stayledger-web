import { Component, input, output } from '@angular/core';
import { type Invitation, type InvitationStatus, ROLE_LABELS } from '@stayledger/contracts';
import { Badge, type Tone } from '../../../ui/badge';
import { Button } from '../../../ui/button';
import { injectNow } from '../../../ui/format/now';
import { DateTimePipe, RelativeTimePipe } from '../../../ui/format/pipes';
import { Table, TableScroll } from '../../../ui/table';

const STATUS: Readonly<Record<InvitationStatus, { label: string; tone: Tone }>> = {
  pending: { label: 'Pending', tone: 'info' },
  accepted: { label: 'Accepted', tone: 'success' },
  revoked: { label: 'Revoked', tone: 'neutral' },
  expired: { label: 'Expired', tone: 'warning' },
};

/** Pending invitations and recent history, with resend and revoke for open ones. */
@Component({
  selector: 'app-invitations-table',
  imports: [Badge, Button, DateTimePipe, RelativeTimePipe, Table, TableScroll],
  template: `
    <app-table-scroll label="Invitations">
      <table appTable>
        <caption class="sr-only">
          Invitations
        </caption>
        <thead>
          <tr>
            <th scope="col">Email</th>
            <th scope="col">Role</th>
            <th scope="col">Invited by</th>
            <th scope="col">Status</th>
            <th scope="col">Expires</th>
            @if (canManage()) {
              <th scope="col"><span class="sr-only">Actions</span></th>
            }
          </tr>
        </thead>
        <tbody>
          @for (invitation of invitations(); track invitation.id) {
            @let open = invitation.status === 'pending' || invitation.status === 'expired';
            <tr>
              <th scope="row" class="font-medium text-ink">{{ invitation.email }}</th>
              <td>{{ labels[invitation.role] }}</td>
              <td class="whitespace-nowrap text-ink-muted">{{ invitation.invitedBy.name }}</td>
              <td>
                <app-badge [tone]="status[invitation.status].tone" dot>{{
                  status[invitation.status].label
                }}</app-badge>
              </td>
              <td class="whitespace-nowrap text-ink-muted">
                @if (open) {
                  <time
                    [attr.datetime]="invitation.expiresAt"
                    [title]="invitation.expiresAt | dateTime"
                    >{{ invitation.expiresAt | relativeTime: now() }}</time
                  >
                } @else {
                  <span aria-hidden="true">–</span><span class="sr-only">Not applicable</span>
                }
              </td>
              @if (canManage()) {
                <td class="text-right whitespace-nowrap">
                  @if (open) {
                    <button
                      type="button"
                      appButton
                      variant="ghost"
                      size="sm"
                      [attr.aria-label]="'Resend invitation to ' + invitation.email"
                      [loading]="busyKey() === 'resend:' + invitation.id"
                      (click)="resend.emit(invitation)"
                    >
                      Resend
                    </button>
                    <button
                      type="button"
                      appButton
                      variant="ghost"
                      size="sm"
                      [attr.aria-label]="'Revoke invitation to ' + invitation.email"
                      [loading]="busyKey() === 'revoke:' + invitation.id"
                      (click)="revoke.emit(invitation)"
                    >
                      Revoke
                    </button>
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </app-table-scroll>
  `,
})
export class InvitationsTable {
  readonly invitations = input.required<readonly Invitation[]>();
  readonly canManage = input(false);
  /** `"<action>:<invitationId>"` of the action in progress, if any. */
  readonly busyKey = input<string | null>(null);

  readonly resend = output<Invitation>();
  readonly revoke = output<Invitation>();

  protected readonly labels = ROLE_LABELS;
  protected readonly status = STATUS;
  protected readonly now = injectNow(60_000);
}
