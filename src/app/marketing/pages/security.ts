import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { Button } from '../../ui/button';
import { Seo } from '../seo';
import type { Point } from './landing-content';

/** What the product does today. No certifications or hosting claims: only what is built. */
const MEASURES: readonly Point[] = [
  {
    icon: 'lucideKeyRound',
    title: 'Passwords and sessions',
    body: 'Passwords are hashed with Argon2id. Your session lives in an httpOnly, SameSite cookie that page scripts cannot read, and every change you make is protected against cross-site request forgery.',
  },
  {
    icon: 'lucideLock',
    title: 'Calendar links encrypted at rest',
    body: 'The export links you paste are encrypted with AES-256-GCM before they are stored. After you save one, we only ever show a shortened hint; the full link is never displayed again.',
  },
  {
    icon: 'lucideLink',
    title: 'Hub links are revocable secrets',
    body: 'Each hub link contains a long random token. Anyone with the link can read the dates, so treat it like a password: regenerate it at any time and the old link stops working.',
  },
  {
    icon: 'lucideServer',
    title: 'Careful fetching of calendar links',
    body: 'Before we fetch a calendar link we check where it points. Addresses on private or reserved networks are refused, redirects are checked again, and responses are limited in size and time.',
  },
  {
    icon: 'lucideEyeOff',
    title: 'Only the data we need',
    body: 'Calendars give us dates. We keep those, booking references when a platform includes them, and guest names only if you add them. Phone digits in Airbnb feeds are discarded and we never handle payment data.',
  },
  {
    icon: 'lucideUsers',
    title: 'Roles and workspace isolation',
    body: "Each workspace's data is kept separate on the server, and every request is checked against the member's role: owner, admin, manager or viewer. The interface hides what you can't do; the server enforces it.",
  },
  {
    icon: 'lucideHistory',
    title: 'Audit trail',
    body: 'Changes to properties, calendar connections, hub links, reservations, compliance settings and the team are recorded with who made them and when.',
  },
  {
    icon: 'lucideCookie',
    title: 'No trackers, two cookies',
    body: 'The site and app load no analytics, advertising or third-party scripts, and our fonts are served by Stayledger itself. The public pages set no cookies. The app sets two, both strictly necessary: one keeps you signed in and one protects your requests against forgery. It also remembers your last workspace in your browser.',
  },
];

/** Spans for the last cell so the hairline grid never ends in an empty gap. */
function lastCellSpan(count: number): string {
  const small = count % 2 === 1 ? 'sm:last:col-span-2' : '';
  const large = { 0: 'lg:last:col-span-1', 1: 'lg:last:col-span-3', 2: 'lg:last:col-span-2' }[
    count % 3
  ];
  return `${small} ${large}`.trim();
}

@Component({
  selector: 'app-security',
  imports: [Button, NgIcon, RouterLink],
  template: `
    <section class="mx-auto max-w-6xl px-4 pt-16 pb-12 sm:px-6 sm:pt-24 lg:px-8">
      <p class="ui-eyebrow">Security</p>
      <h1 class="ui-display mt-4 max-w-3xl text-5xl text-ink sm:text-6xl">
        How we look after your account and calendars.
      </h1>
      <p class="mt-5 max-w-2xl text-lg text-ink-muted">
        What Stayledger does today, in plain language. We would rather describe the measures we have
        built than display badges.
      </p>
    </section>

    <section aria-label="Security measures" class="border-y border-line bg-surface">
      <ul class="mx-auto grid max-w-6xl gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
        @for (measure of measures; track measure.title) {
          <li class="bg-surface px-4 py-8 sm:px-6 lg:px-8" [class]="lastSpan">
            <ng-icon
              [name]="measure.icon"
              size="1.25rem"
              class="text-brand-700"
              aria-hidden="true"
            />
            <h2 class="mt-4 text-base font-semibold text-ink">{{ measure.title }}</h2>
            <p class="mt-2 text-sm text-ink-muted">{{ measure.body }}</p>
          </li>
        }
      </ul>
    </section>

    <section class="px-4 py-20 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-3xl text-center">
        <h2 class="ui-display text-4xl text-ink">No passwords to hand over.</h2>
        <p class="mt-4 text-ink-muted">
          Stayledger never asks for your Airbnb, Booking.com or Vrbo login. It works with the
          calendar links those platforms already give you.
        </p>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <a appButton variant="primary" class="h-11 px-5 text-base" routerLink="/signup"
            >Start free</a
          >
          <a appButton class="h-11 px-5 text-base" routerLink="/integrations">See integrations</a>
        </div>
      </div>
    </section>
  `,
})
export class Security {
  protected readonly measures = MEASURES;
  protected readonly lastSpan = lastCellSpan(MEASURES.length);

  constructor() {
    inject(Seo).apply({
      title: 'Security · Stayledger',
      description:
        'How Stayledger protects your account and calendars: Argon2id passwords, httpOnly cookies with CSRF protection, encrypted calendar links, revocable hub links, role-based access and an audit trail.',
      path: '/security',
    });
  }
}
