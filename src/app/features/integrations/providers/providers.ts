import { Component } from '@angular/core';
import { CHANNEL_CATALOG } from '@stayledger/contracts';
import { NgIcon } from '@ng-icons/core';
import { Badge } from '../../../ui/badge';
import { Callout } from '../../../ui/callout';
import { SectionHeading } from '../../../ui/section-heading';
import { AVAILABILITY_META, groupProviders } from './provider-groups';

/**
 * Which integrations exist, which are planned and which depend on someone
 * else's approval, plus what each platform's calendar link can and cannot do.
 */
@Component({
  selector: 'app-providers',
  imports: [Badge, Callout, NgIcon, SectionHeading],
  template: `
    <div class="space-y-10">
      <app-callout tone="info" heading="Why there is no direct Airbnb or Booking.com connection">
        <p>
          Airbnb’s API is limited to invited software partners, Booking.com has paused onboarding of
          new connectivity providers, and Vrbo works only with approved partners. So Stayledger uses
          what every host already has: each platform’s calendar link (iCal), plus your manual
          entries.
        </p>
        <p class="mt-2">
          Calendar links carry dates, not guest messages or prices, and each platform reads them on
          its own schedule. That is why we detect and alert on double bookings and broken links
          quickly, but cannot stop a platform from accepting a booking in between.
        </p>
      </app-callout>

      @for (group of groups; track group.status) {
        <section>
          <app-section-heading
            [heading]="meta[group.status].label"
            [description]="meta[group.status].intro"
          />
          <ul class="grid gap-4 md:grid-cols-2">
            @for (provider of group.providers; track provider.key) {
              <li class="ui-card p-5">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <h3 class="text-sm font-semibold text-ink">{{ provider.name }}</h3>
                  <app-badge [tone]="meta[provider.status].tone">{{
                    meta[provider.status].label
                  }}</app-badge>
                </div>
                <p class="mt-1 text-sm text-ink-muted">{{ provider.summary }}</p>
                @if (provider.capabilities.length) {
                  <h4 class="mt-4 text-caption font-medium text-ink-subtle">
                    {{ group.status === 'available' ? 'What it does' : 'What it would add' }}
                  </h4>
                  <ul class="mt-1 space-y-1 text-sm">
                    @for (item of provider.capabilities; track item) {
                      <li class="flex gap-2">
                        <ng-icon
                          name="lucideCheck"
                          class="mt-0.5 shrink-0 text-success-700"
                          aria-hidden="true"
                        />
                        {{ item }}
                      </li>
                    }
                  </ul>
                }
                @if (provider.limitations.length) {
                  <h4 class="mt-4 text-caption font-medium text-ink-subtle">Limitations</h4>
                  <ul class="mt-1 space-y-1 text-sm text-ink-muted">
                    @for (item of provider.limitations; track item) {
                      <li class="flex gap-2">
                        <ng-icon
                          name="lucideInfo"
                          class="mt-0.5 shrink-0 text-ink-subtle"
                          aria-hidden="true"
                        />
                        {{ item }}
                      </li>
                    }
                  </ul>
                }
              </li>
            }
          </ul>
        </section>
      }

      <section>
        <app-section-heading
          heading="Calendar links, platform by platform"
          description="Where to find each link, what it contains and how often the platform reads ours, as far as we have verified."
        />
        <div class="ui-card divide-y divide-line">
          @for (platform of platforms; track platform.key) {
            <details class="group px-5 py-3">
              <summary
                class="flex cursor-pointer list-none items-center justify-between gap-3 rounded-control py-1 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden"
              >
                <span class="flex items-center gap-2">
                  <span
                    class="size-2.5 rounded-[2px]"
                    [style.background-color]="platform.color"
                    aria-hidden="true"
                  ></span>
                  {{ platform.name }}
                </span>
                <ng-icon
                  name="lucideChevronRight"
                  class="text-ink-subtle transition-transform group-open:rotate-90"
                  aria-hidden="true"
                />
              </summary>
              <dl class="grid gap-x-6 gap-y-3 pt-2 pb-2 text-sm sm:grid-cols-2">
                <div>
                  <dt class="text-caption text-ink-subtle">Export link (we read it)</dt>
                  <dd class="mt-0.5">{{ platform.ical.exportLinkLocation }}</dd>
                </div>
                <div>
                  <dt class="text-caption text-ink-subtle">Import (paste your hub link)</dt>
                  <dd class="mt-0.5">
                    {{ platform.ical.importLocation ?? 'Not supported by this platform.' }}
                  </dd>
                </div>
                <div>
                  <dt class="text-caption text-ink-subtle">What the feed contains</dt>
                  <dd class="mt-0.5">{{ platform.ical.feedContents }}</dd>
                </div>
                <div>
                  <dt class="text-caption text-ink-subtle">How often it refreshes</dt>
                  <dd class="mt-0.5">{{ platform.ical.refreshNote }}</dd>
                </div>
                @if (platform.ical.caveats.length) {
                  <div class="sm:col-span-2">
                    <dt class="text-caption text-ink-subtle">Watch out for</dt>
                    <dd class="mt-0.5">
                      <ul class="list-disc space-y-0.5 pl-4">
                        @for (caveat of platform.ical.caveats; track caveat) {
                          <li>{{ caveat }}</li>
                        }
                      </ul>
                    </dd>
                  </div>
                }
                <div class="sm:col-span-2">
                  <dt class="text-caption text-ink-subtle">Direct API</dt>
                  <dd class="mt-0.5">{{ platform.api.note }}</dd>
                </div>
              </dl>
            </details>
          }
        </div>
      </section>
    </div>
  `,
})
export class Providers {
  protected readonly groups = groupProviders();
  protected readonly meta = AVAILABILITY_META;
  protected readonly platforms = Object.values(CHANNEL_CATALOG);
}
