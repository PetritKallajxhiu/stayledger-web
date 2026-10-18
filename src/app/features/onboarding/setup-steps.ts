import {
  ONBOARDING_STEPS,
  type OnboardingStatus,
  type OnboardingStepKey,
  type Permission,
} from '@stayledger/contracts';

export interface SetupAction {
  label: string;
  /** Absolute router commands. */
  commands: readonly string[];
  queryParams?: Readonly<Record<string, string>>;
}

export interface SetupStep {
  key: OnboardingStepKey;
  title: string;
  /** What the step is and why it matters, in plain language. */
  description: string;
  optional: boolean;
  done: boolean;
  /** Needed to complete the step; finished steps stay viewable for everyone. */
  permission: Permission;
  /** Shown instead of the action to members who cannot complete the step. */
  whoCanDoIt: string;
  action: SetupAction;
}

interface StepCopy {
  title: string;
  description: string;
  optional: boolean;
  permission: Permission;
  whoCanDoIt: string;
}

const OPERATIONS = 'A manager, admin or owner can complete this step.';

const COPY: Readonly<Record<OnboardingStepKey, StepCopy>> = {
  property: {
    title: 'Add your first property',
    description:
      'Name the home and set its time zone. Stays are counted in local nights, so check-in and check-out dates line up across every platform.',
    optional: false,
    permission: 'properties:write',
    whoCanDoIt: OPERATIONS,
  },
  channel: {
    title: 'Connect each platform’s calendar',
    description:
      'Paste the calendar (iCal) export link from Airbnb, Booking.com, Vrbo or another platform. We read it regularly and alert you to overlapping stays and broken links.',
    optional: false,
    permission: 'channels:write',
    whoCanDoIt: OPERATIONS,
  },
  export: {
    title: 'Add your Stayledger link to each platform',
    description:
      'Each platform gets its own link with the stays and blocks from every other source. Import it in the platform’s calendar settings so booked nights close there too.',
    optional: false,
    permission: 'channels:write',
    whoCanDoIt: OPERATIONS,
  },
  compliance: {
    title: 'Track local night limits',
    description:
      'Choose the local rule, such as London’s 90-night cap, to count nights across every platform and your direct stays, with a warning before you reach it.',
    optional: true,
    permission: 'compliance:write',
    whoCanDoIt: OPERATIONS,
  },
  team: {
    title: 'Invite your team',
    description:
      'Give co-hosts, property owners or your accountant their own sign-in with a role that fits what they do.',
    optional: true,
    permission: 'members:manage',
    whoCanDoIt: 'An owner or admin can invite people.',
  },
};

function actionFor(
  key: OnboardingStepKey,
  done: boolean,
  orgId: string,
  firstPropertyId: string | null,
): SetupAction {
  const base = ['/app', orgId];
  const property = firstPropertyId ? [...base, 'properties', firstPropertyId] : null;
  switch (key) {
    case 'property':
      return done
        ? { label: 'View properties', commands: [...base, 'properties'] }
        : { label: 'Add property', commands: [...base, 'properties', 'new'] };
    case 'channel':
      if (!property) return { label: 'Connect a calendar', commands: [...base, 'properties'] };
      return done
        ? { label: 'Manage calendars', commands: [...property, 'calendars'] }
        : {
            label: 'Connect a calendar',
            commands: [...property, 'calendars'],
            queryParams: { connect: '1' },
          };
    case 'export':
      return {
        label: done ? 'View export links' : 'Get export links',
        commands: property ? [...property, 'calendars'] : [...base, 'properties'],
      };
    case 'compliance':
      return {
        label: done ? 'Review night limits' : 'Set up night limits',
        commands: property ? [...property, 'compliance'] : [...base, 'properties'],
      };
    case 'team':
      return {
        label: done ? 'Manage team' : 'Invite a teammate',
        commands: [...base, 'settings', 'members'],
      };
  }
}

/**
 * The setup checklist in a fixed order, from the API's progress and the
 * workspace's first property (calendar and compliance steps link into it;
 * without one they link to the property list). Steps the API does not
 * report count as not done.
 */
export function buildSetupSteps(
  status: OnboardingStatus,
  orgId: string,
  firstPropertyId: string | null,
): SetupStep[] {
  const done = new Map(status.steps.map((step) => [step.key, step.done]));
  return ONBOARDING_STEPS.map((key) => {
    const isDone = done.get(key) ?? false;
    return {
      key,
      ...COPY[key],
      done: isDone,
      action: actionFor(key, isDone, orgId, firstPropertyId),
    };
  });
}

/** "2 of 3 essentials": progress over the non-optional steps. */
export function essentialsProgress(steps: readonly SetupStep[]): { done: number; total: number } {
  const essentials = steps.filter((step) => !step.optional);
  return { done: essentials.filter((step) => step.done).length, total: essentials.length };
}

/** The first essential step still to do, which gets the page's primary button. */
export function nextStep(steps: readonly SetupStep[]): SetupStep | null {
  return steps.find((step) => !step.optional && !step.done) ?? null;
}
