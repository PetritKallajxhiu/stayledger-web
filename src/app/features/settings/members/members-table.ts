import { Component, input, output } from '@angular/core';
import { type Member, ROLE_LABELS, type Role } from '@stayledger/contracts';
import { Avatar } from '../../../ui/avatar';
import { Badge } from '../../../ui/badge';
import { Button } from '../../../ui/button';
import { injectNow } from '../../../ui/format/now';
import { DateTimePipe, RelativeTimePipe } from '../../../ui/format/pipes';
import { SelectInput } from '../../../ui/form-controls';
import { Table, TableScroll } from '../../../ui/table';
import { isRole, type MemberRow } from './role-options';

export interface RoleChange {
  member: Member;
  role: Role;
}

/** Members with their role (editable where allowed), join date and remove / leave actions. */
@Component({
  selector: 'app-members-table',
  imports: [Avatar, Badge, Button, DateTimePipe, RelativeTimePipe, SelectInput, Table, TableScroll],
  template: `
    <app-table-scroll label="Team members">
      <table appTable>
        <caption class="sr-only">
          Team members
        </caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
            <th scope="col">Role</th>
            <th scope="col">Joined</th>
            <th scope="col"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.member.id) {
            @let member = row.member;
            <tr>
              <th scope="row" class="font-normal">
                <span class="flex items-center gap-2.5">
                  <app-avatar [name]="member.name" size="sm" />
                  <span class="font-medium whitespace-nowrap text-ink">{{ member.name }}</span>
                  @if (member.isCurrentUser) {
                    <app-badge tone="brand">You</app-badge>
                  }
                </span>
              </th>
              <td class="text-ink-muted">{{ member.email }}</td>
              <td>
                @if (row.roleOptions; as options) {
                  <select
                    #roleSelect
                    appSelect
                    class="h-8 w-32"
                    [attr.aria-label]="'Role for ' + member.name"
                    [disabled]="busyKey() === 'role:' + member.id"
                    (change)="pickRole(member, roleSelect.value)"
                  >
                    @for (role of options; track role) {
                      <option [value]="role" [selected]="role === member.role">
                        {{ labels[role] }}
                      </option>
                    }
                  </select>
                } @else {
                  {{ labels[member.role] }}
                }
              </td>
              <td class="whitespace-nowrap text-ink-muted">
                <time [attr.datetime]="member.joinedAt" [title]="member.joinedAt | dateTime">{{
                  member.joinedAt | relativeTime: now()
                }}</time>
              </td>
              <td class="text-right">
                @if (member.isCurrentUser) {
                  <button
                    type="button"
                    appButton
                    variant="ghost"
                    size="sm"
                    [loading]="busyKey() === 'remove:' + member.id"
                    (click)="leave.emit(row)"
                  >
                    Leave workspace
                  </button>
                } @else if (row.canRemove) {
                  <button
                    type="button"
                    appButton
                    variant="ghost"
                    size="sm"
                    [attr.aria-label]="'Remove ' + member.name"
                    [loading]="busyKey() === 'remove:' + member.id"
                    (click)="remove.emit(member)"
                  >
                    Remove
                  </button>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </app-table-scroll>
  `,
})
export class MembersTable {
  readonly rows = input.required<readonly MemberRow[]>();
  /** `"<action>:<memberId>"` of the action in progress, if any. */
  readonly busyKey = input<string | null>(null);

  readonly roleChange = output<RoleChange>();
  readonly remove = output<Member>();
  readonly leave = output<MemberRow>();

  protected readonly labels = ROLE_LABELS;
  protected readonly now = injectNow(60_000);

  protected pickRole(member: Member, value: string): void {
    if (isRole(value) && value !== member.role) this.roleChange.emit({ member, role: value });
  }
}
