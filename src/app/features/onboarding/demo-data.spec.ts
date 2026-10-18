import { demoWorkspaceName } from './demo-data';

describe('demo data', () => {
  it('names demo workspaces after the first name', () => {
    expect(demoWorkspaceName('Maria Lopez')).toBe("Maria's demo");
    expect(demoWorkspaceName('  ')).toBe('Demo workspace');
    expect(demoWorkspaceName(null)).toBe('Demo workspace');
    expect(demoWorkspaceName('x'.repeat(100)).length).toBe(80);
  });
});
