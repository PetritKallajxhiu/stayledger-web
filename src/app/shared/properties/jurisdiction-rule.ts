import { booleanAttribute, Component, input } from '@angular/core';
import type { JurisdictionRule } from '@stayledger/contracts';
import { CalendarDatePipe } from '../../ui/format/pipes';

/** Shown wherever a rule is described: the rules are aids, not legal advice. */
export const LEGAL_DISCLAIMER_HEADING = 'Not legal advice — check your local rules';
export const LEGAL_DISCLAIMER =
  'These summaries help you keep count; they are not legal advice. Rules change and local details vary, so confirm them with your local authority and override the cap if yours differs.';

/**
 * What a night-cap rule says: cap, scope, registration, notes, sources and
 * when we last reviewed it.
 *
 * ```html
 * <app-jurisdiction-rule [rule]="rule" />
 * ```
 */
@Component({
  selector: 'app-jurisdiction-rule',
  imports: [CalendarDatePipe],
  host: { class: 'block text-sm' },
  template: `
    @let r = rule();
    <dl class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      <div>
        <dt class="text-caption text-ink-subtle">Night cap</dt>
        <dd class="mt-0.5 font-medium text-ink tabular-nums">
          {{ r.capNights === null ? 'No cap' : r.capNights + ' nights per calendar year' }}
        </dd>
      </div>
      <div>
        <dt class="text-caption text-ink-subtle">Registration</dt>
        <dd class="mt-0.5 text-ink">
          {{ r.registration.required ? r.registration.label + ' required' : 'Not required' }}
        </dd>
      </div>
      <div class="sm:col-span-2">
        <dt class="text-caption text-ink-subtle">Applies to</dt>
        <dd class="mt-0.5 text-ink">{{ r.appliesTo }}</dd>
      </div>
    </dl>
    @if (r.notes.length) {
      <ul class="mt-4 list-disc space-y-1 pl-4 text-ink-muted">
        @for (note of r.notes; track note) {
          <li>{{ note }}</li>
        }
      </ul>
    }
    @if (r.sources.length) {
      <p class="mt-4 text-caption font-medium text-ink-subtle">Sources</p>
      <ul class="mt-1 space-y-1">
        @for (source of r.sources; track source.url) {
          <li>
            <a [href]="source.url" target="_blank" rel="noopener noreferrer" class="ui-link"
              >{{ source.title }}<span class="sr-only"> (opens in a new tab)</span></a
            >
          </li>
        }
      </ul>
    }
    <p class="mt-4 text-caption text-ink-subtle">
      Last reviewed {{ r.lastReviewed | calendarDate }}.
      @if (showDisclaimer()) {
        {{ disclaimerHeading }}.
      }
    </p>
  `,
})
export class JurisdictionRuleSummary {
  readonly rule = input.required<JurisdictionRule>();
  readonly showDisclaimer = input(true, { transform: booleanAttribute });
  protected readonly disclaimerHeading = LEGAL_DISCLAIMER_HEADING;
}
