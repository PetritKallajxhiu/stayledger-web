import type { OnboardingStatus, OnboardingStepKey } from '@stayledger/contracts';
import { buildSetupSteps, essentialsProgress, nextStep } from './setup-steps';

const ORG = 'org1';
const PROPERTY = 'prop1';

function status(done: OnboardingStepKey[]): OnboardingStatus {
  const keys: OnboardingStepKey[] = ['property', 'channel', 'export', 'compliance', 'team'];
  return {
    steps: keys.map((key) => ({ key, done: done.includes(key) })),
    essentialsComplete: ['property', 'channel', 'export'].every((k) =>
      done.includes(k as OnboardingStepKey),
    ),
  };
}

describe('setup steps', () => {
  it('lists every step in order and marks compliance and team optional', () => {
    const steps = buildSetupSteps(status([]), ORG, null);
    expect(steps.map((s) => [s.key, s.optional])).toEqual([
      ['property', false],
      ['channel', false],
      ['export', false],
      ['compliance', true],
      ['team', true],
    ]);
  });

  it('links to creating a property, and to the property list for later steps, when there is none', () => {
    const steps = buildSetupSteps(status([]), ORG, null);
    const links = Object.fromEntries(steps.map((s) => [s.key, s.action]));
    expect(links['property']).toEqual({
      label: 'Add property',
      commands: ['/app', ORG, 'properties', 'new'],
    });
    expect(links['channel']?.commands).toEqual(['/app', ORG, 'properties']);
    expect(links['channel']?.queryParams).toBeUndefined();
    expect(links['export']?.commands).toEqual(['/app', ORG, 'properties']);
    expect(links['compliance']?.commands).toEqual(['/app', ORG, 'properties']);
    expect(links['team']?.commands).toEqual(['/app', ORG, 'settings', 'members']);
  });

  it('links calendar and compliance steps into the first property', () => {
    const steps = buildSetupSteps(status(['property']), ORG, PROPERTY);
    const byKey = Object.fromEntries(steps.map((s) => [s.key, s]));
    expect(byKey['property']?.action).toEqual({
      label: 'View properties',
      commands: ['/app', ORG, 'properties'],
    });
    expect(byKey['channel']?.action).toEqual({
      label: 'Connect a calendar',
      commands: ['/app', ORG, 'properties', PROPERTY, 'calendars'],
      queryParams: { connect: '1' },
    });
    expect(byKey['export']?.action.commands).toEqual([
      '/app',
      ORG,
      'properties',
      PROPERTY,
      'calendars',
    ]);
    expect(byKey['compliance']?.action.commands).toEqual([
      '/app',
      ORG,
      'properties',
      PROPERTY,
      'compliance',
    ]);
  });

  it('stops opening the connect dialog once a calendar is connected', () => {
    const channel = buildSetupSteps(status(['property', 'channel']), ORG, PROPERTY)[1];
    expect(channel?.action.label).toBe('Manage calendars');
    expect(channel?.action.queryParams).toBeUndefined();
  });

  it('counts essentials and picks the next essential step', () => {
    const steps = buildSetupSteps(status(['property', 'team']), ORG, PROPERTY);
    expect(essentialsProgress(steps)).toEqual({ done: 1, total: 3 });
    expect(nextStep(steps)?.key).toBe('channel');

    const finished = buildSetupSteps(status(['property', 'channel', 'export']), ORG, PROPERTY);
    expect(essentialsProgress(finished)).toEqual({ done: 3, total: 3 });
    expect(nextStep(finished)).toBeNull();
  });

  it('treats steps missing from the API response as not done', () => {
    const steps = buildSetupSteps(
      { steps: [{ key: 'property', done: true }], essentialsComplete: false },
      ORG,
      PROPERTY,
    );
    expect(steps.filter((s) => s.done).map((s) => s.key)).toEqual(['property']);
  });

  it('names the permission each step needs', () => {
    const steps = buildSetupSteps(status([]), ORG, null);
    expect(steps.map((s) => s.permission)).toEqual([
      'properties:write',
      'channels:write',
      'channels:write',
      'compliance:write',
      'members:manage',
    ]);
  });
});
