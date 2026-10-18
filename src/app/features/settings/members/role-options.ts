import {
  canAssignRole,
  hasPermission,
  type Member,
  ROLE_RANK,
  ROLES,
  type Role,
} from '@stayledger/contracts';

/**
 * Who may change whom, mirroring the API: members with `members:manage`
 * can grant roles up to their own rank and cannot change anyone ranked above
 * them; a workspace always keeps at least one owner.
 */

export function isRole(value: unknown): value is Role {
  return (ROLES as readonly unknown[]).includes(value);
}

/** Roles `actor` may grant, highest first. */
export function assignableRoles(actor: Role): Role[] {
  return ROLES.filter((role) => canAssignRole(actor, role));
}

/** The role preselected when inviting: Manager when allowed, else the highest grantable role. */
export function defaultInviteRole(actor: Role): Role {
  const roles = assignableRoles(actor);
  return roles.includes('manager') ? 'manager' : (roles[0] ?? 'viewer');
}

/** True when `actor` may change `target`'s role or remove them. */
export function canManageMember(actor: Role | null, target: Pick<Member, 'role'>): boolean {
  return (
    actor !== null &&
    hasPermission(actor, 'members:manage') &&
    ROLE_RANK[target.role] <= ROLE_RANK[actor]
  );
}

/** True when moving from `from` to `to` lowers the rank. */
export function isDemotion(from: Role, to: Role): boolean {
  return ROLE_RANK[to] < ROLE_RANK[from];
}

export const SOLE_OWNER_MESSAGE =
  'Every workspace needs an owner. Make someone else an owner first.';

export interface MemberRow {
  member: Member;
  /** Roles the signed-in member may choose for this person; `null` shows the role read-only. */
  roleOptions: readonly Role[] | null;
  canRemove: boolean;
  /** Why the signed-in member cannot leave yet, or `null` when they can. */
  leaveBlocked: string | null;
}

/** What the signed-in member (`actor`) may do with each member of the team. */
export function memberRows(members: readonly Member[], actor: Role | null): MemberRow[] {
  const owners = members.filter((member) => member.role === 'owner').length;
  return members.map((member) => {
    const soleOwner = member.role === 'owner' && owners <= 1;
    const manageable = canManageMember(actor, member) && !soleOwner;
    return {
      member,
      roleOptions: manageable && actor ? assignableRoles(actor) : null,
      canRemove: manageable && !member.isCurrentUser,
      leaveBlocked: member.isCurrentUser && soleOwner ? SOLE_OWNER_MESSAGE : null,
    };
  });
}
