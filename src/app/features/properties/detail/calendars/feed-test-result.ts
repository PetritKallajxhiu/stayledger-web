import { Component, computed, input } from '@angular/core';
import { CHANNEL_CATALOG, type ChannelKey, SYNC_ERROR_HELP } from '@stayledger/contracts';
import { Callout } from '../../../../ui/callout';
import { Spinner } from '../../../../ui/spinner';
import { type FeedTestState, testResultSummary } from './connect-flow';

/**
 * What testing a calendar link found: a preview of its contents, or the
 * problem and what to do about it. Place it inside a polite live region
 * that is already on the page, so the outcome is announced.
 */
@Component({
  selector: 'app-feed-test-result',
  imports: [Callout, Spinner],
  host: { class: 'block' },
  template: `
    @switch (state().status) {
      @case ('testing') {
        <p class="flex items-center gap-2 text-sm text-ink-muted">
          <app-spinner size="sm" />
          Reading the calendar from {{ platform().name }}…
        </p>
      }
      @case ('done') {
        @if (result(); as result) {
          @if (result.ok) {
            <app-callout tone="success" heading="The link works">
              {{ summary() }}
            </app-callout>
          } @else {
            <app-callout tone="danger" [heading]="failureHeading()">
              <p>{{ help() }}</p>
              <p class="mt-2">
                <span class="font-medium text-ink">Where to find the right link:</span>
                {{ platform().ical.exportLinkLocation }}
              </p>
            </app-callout>
          }
        }
      }
      @case ('failed') {
        <app-callout tone="danger" heading="The link could not be tested">
          {{ failureMessage() }}
        </app-callout>
      }
    }
  `,
})
export class FeedTestResult {
  readonly state = input.required<FeedTestState>();
  readonly channel = input.required<ChannelKey>();

  protected readonly platform = computed(() => CHANNEL_CATALOG[this.channel()]);
  protected readonly result = computed(() => {
    const state = this.state();
    return state.status === 'done' ? state.result : null;
  });
  protected readonly summary = computed(() => {
    const result = this.result();
    return result ? testResultSummary(result) : '';
  });
  protected readonly help = computed(() => {
    const error = this.result()?.error;
    return error
      ? SYNC_ERROR_HELP[error.code]
      : 'The platform did not return a calendar. Copy the export link again.';
  });
  protected readonly failureHeading = computed(() => {
    const status = this.result()?.error?.httpStatus;
    return status
      ? `We could not read this calendar (HTTP ${status})`
      : 'We could not read this calendar';
  });
  protected readonly failureMessage = computed(() => {
    const state = this.state();
    return state.status === 'failed' ? state.message : '';
  });
}
