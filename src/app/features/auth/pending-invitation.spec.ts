import { rememberPendingInvitation, takePendingInvitation } from './pending-invitation';

const DAY = 86_400_000;

describe('pending invitation', () => {
  afterEach(() => localStorage.clear());

  it('returns the remembered token once', () => {
    rememberPendingInvitation('token-abc', 1_000);
    expect(takePendingInvitation(2_000)).toBe('token-abc');
    expect(takePendingInvitation(3_000)).toBeNull();
  });

  it('forgets tokens older than an invitation can live', () => {
    rememberPendingInvitation('token-abc', 0);
    expect(takePendingInvitation(8 * DAY)).toBeNull();
  });

  it('ignores malformed storage', () => {
    localStorage.setItem('stayledger:pending-invitation', '{"token":42}');
    expect(takePendingInvitation()).toBeNull();
  });
});
