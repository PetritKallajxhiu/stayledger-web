import type { Member, Role } from '@stayledger/contracts';
import {
  assignableRoles,
  canManageMember,
  defaultInviteRole,
  isDemotion,
  isRole,
  memberRows,
  SOLE_OWNER_MESSAGE,
} from './role-options';

function member(id: string, role: Role, isCurrentUser = false): Member {
  return {
    id,
    userId: `user-${id}`,
    name: `Member ${id}`,
    email: `${id}@example.com`,
    role,
    emailVerified: true,
    joinedAt: '2026-10-01T09:00:00.000Z',
    isCurrentUser,
  };
}

describe('role options', () => {
  it('lets members grant roles up to their own rank, highest first', () => {
    expect(assignableRoles('owner')).toEqual(['owner', 'admin', 'manager', 'viewer']);
    expect(assignableRoles('admin')).toEqual(['admin', 'manager', 'viewer']);
    expect(assignableRoles('manager')).toEqual(['manager', 'viewer']);
    expect(assignableRoles('viewer')).toEqual(['viewer']);
  });

  it('preselects Manager for invitations when the inviter may grant it', () => {
    expect(defaultInviteRole('owner')).toBe('manager');
    expect(defaultInviteRole('admin')).toBe('manager');
    expect(defaultInviteRole('viewer')).toBe('viewer');
  });

  it('only lets members with members:manage change people at or below their rank', () => {
    expect(canManageMember('owner', { role: 'owner' })).toBe(true);
    expect(canManageMember('admin', { role: 'admin' })).toBe(true);
    expect(canManageMember('admin', { role: 'owner' })).toBe(false);
    // Managers cannot manage the team at all, even below their rank.
    expect(canManageMember('manager', { role: 'viewer' })).toBe(false);
    expect(canManageMember(null, { role: 'viewer' })).toBe(false);
  });

  it('recognises roles and demotions', () => {
    expect(isRole('admin')).toBe(true);
    expect(isRole('superuser')).toBe(false);
    expect(isDemotion('owner', 'admin')).toBe(true);
    expect(isDemotion('viewer', 'manager')).toBe(false);
  });

  it('builds per-member actions for an admin', () => {
    const rows = memberRows(
      [member('a', 'owner'), member('b', 'admin', true), member('c', 'viewer')],
      'admin',
    );
    expect(rows.map((r) => [r.member.id, r.roleOptions, r.canRemove, r.leaveBlocked])).toEqual([
      // The owner outranks an admin: read-only, not removable.
      ['a', null, false, null],
      // Yourself: role editable within your rank, never "remove", leaving is allowed.
      ['b', ['admin', 'manager', 'viewer'], false, null],
      ['c', ['admin', 'manager', 'viewer'], true, null],
    ]);
  });

  it('keeps the sole owner in place: role read-only and leaving blocked', () => {
    const rows = memberRows([member('a', 'owner', true), member('b', 'manager')], 'owner');
    expect(rows[0]).toMatchObject({ roleOptions: null, canRemove: false });
    expect(rows[0]?.leaveBlocked).toBe(SOLE_OWNER_MESSAGE);
    expect(rows[1]?.roleOptions).toEqual(['owner', 'admin', 'manager', 'viewer']);
  });

  it('lets one of several owners change roles and leave', () => {
    const rows = memberRows([member('a', 'owner', true), member('b', 'owner')], 'owner');
    expect(rows[0]).toMatchObject({ leaveBlocked: null, canRemove: false });
    expect(rows[0]?.roleOptions).not.toBeNull();
    expect(rows[1]).toMatchObject({ canRemove: true });
  });

  it('shows everything read-only to viewers', () => {
    const rows = memberRows([member('a', 'owner'), member('b', 'viewer', true)], 'viewer');
    expect(rows.every((r) => r.roleOptions === null && !r.canRemove)).toBe(true);
  });
});
