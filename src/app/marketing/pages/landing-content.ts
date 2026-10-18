import { CHANNEL_CATALOG, JURISDICTIONS, PLANS, TRIAL_DAYS } from '@stayledger/contracts';
import type { AppIcon } from '../../ui/icons';
import type { FaqItem } from '../faq-list';

/**
 * Landing page copy. Every claim here must hold for the product as built:
 * we detect and alert, we never prevent; we use calendar links, not APIs.
 */

export interface Entry {
  title: string;
  body: string;
}

export interface Point extends Entry {
  icon: AppIcon;
}

const airbnbRefresh = 'about every 3 hours';

/** "every 10–30 minutes, depending on plan", from the plan entitlements. */
const syncWindow = `every ${PLANS.pro.entitlements.minSyncIntervalMinutes}–${PLANS.free.entitlements.minSyncIntervalMinutes} minutes, depending on plan`;

export const PROBLEMS: readonly Point[] = [
  {
    icon: 'lucideCalendarRange',
    title: 'Each platform keeps its own calendar',
    body: 'Airbnb, Booking.com and Vrbo each hold a separate copy of your availability. None of them shows you the whole picture.',
  },
  {
    icon: 'lucideClock',
    title: 'Calendar sync runs hours behind',
    body: `Platforms read each other's calendar links on their own schedule, Airbnb ${airbnbRefresh}. A booking made inside that window can land on nights that are already taken.`,
  },
  {
    icon: 'lucideCalendarX',
    title: 'Links break without a warning',
    body: 'When a platform resets an export link or a listing goes offline, the feed simply stops updating. You may only find out when two guests arrive.',
  },
  {
    icon: 'lucideGauge',
    title: 'Caps are counted per platform, enforced per home',
    body: `London allows ${JURISDICTIONS['GB-LND'].capNights} nights a year and Amsterdam ${JURISDICTIONS['NL-AMS'].capNights}. Platforms only count their own bookings; the legal limit applies to the home across all of them.`,
  },
];

export const FEATURES: readonly Entry[] = [
  {
    title: 'One timeline for every home',
    body: 'Every property, every platform and your direct stays on one multi-property calendar, colour-coded by channel.',
  },
  {
    title: 'Double-booking and overlap alerts',
    body: `Overlapping stays across platforms are flagged the next time we read your calendars (${syncWindow}), with the nights involved and where each booking came from.`,
  },
  {
    title: 'Feed health and sync history',
    body: 'See when each calendar was last read and what changed. When a sync fails, you get the reason in plain language and how to fix it.',
  },
  {
    title: 'Hub export feeds without echoes',
    body: 'One calendar link per platform that blocks the dates booked everywhere else. Stays from that platform are left out, so nothing echoes back.',
  },
  {
    title: 'Night caps and registration numbers',
    body: 'One running count of nights per home across every channel, against the local limit, with warnings as you approach it and, on Pro, an optional block in your export feeds once it is reached.',
  },
  {
    title: 'Roles for the people you work with',
    body: 'Invite co-hosts, owners and accountants as owner, admin, manager or read-only viewer, each seeing only what their role allows.',
  },
];

export const STEPS: readonly Entry[] = [
  {
    title: 'Add your homes',
    body: 'Name each property and, if it is in a regulated city, pick its local rule or set your own limit.',
  },
  {
    title: "Paste each platform's export link",
    body: 'Copy the calendar link from Airbnb, Booking.com, Vrbo or any iCal source. We show where each platform keeps it.',
  },
  {
    title: 'Put your hub links back into each platform',
    body: 'Each platform imports one Stayledger link, so dates booked anywhere else are blocked there too, once that platform next reads the link.',
  },
];

export const AUDIENCES: readonly Entry[] = [
  {
    title: 'Independent hosts with several homes',
    body: 'You list a few homes, or a few dozen, on more than one platform and keep their calendars in step yourself.',
  },
  {
    title: 'Co-hosts and small managers',
    body: 'You look after homes for owners and need one view, early alerts, and access for the people you work with.',
  },
  {
    title: 'Hosts in regulated cities',
    body: 'London, Paris, Amsterdam and other cities cap the nights a home can be let. You need one count across every platform.',
  },
];

/** Platforms shown as chips; "other" is described as "any iCal calendar". */
export const PLATFORMS = Object.values(CHANNEL_CATALOG).filter(
  (channel) => channel.key !== 'other',
);

const syncIntervals = `every ${PLANS.pro.entitlements.minSyncIntervalMinutes} minutes on Pro, ${PLANS.host.entitlements.minSyncIntervalMinutes} on Host and ${PLANS.free.entitlements.minSyncIntervalMinutes} on Free`;

export const LANDING_FAQ: readonly FaqItem[] = [
  {
    question: 'Does Stayledger prevent double bookings?',
    answer: `No tool that works through calendar links can guarantee that. We read your calendars often (${syncWindow}), spot overlapping stays across platforms, and alert you. Platforms read the hub links we publish on their own schedule (Airbnb ${airbnbRefresh}), so a booking can still slip through in between. When it does, we flag it as soon as we see it, so you can sort it out early rather than at check-in.`,
  },
  {
    question: 'Do you need my platform passwords?',
    answer:
      'No. You paste the calendar export link that each platform gives you. We never ask for platform passwords, never log in on your behalf and never scrape platform websites.',
  },
  {
    question: 'Which platforms are supported?',
    answer: `${PLATFORMS.map((p) => p.name).join(', ')}, and any other service that publishes an iCal (.ics) link. Booking.com and Vrbo only offer calendar links for some listings; the integrations page explains the limits for each platform.`,
  },
  {
    question: 'How often do you sync, and how often do platforms read our links?',
    answer: `We read each connected calendar as often as ${syncIntervals}. Platforms read your hub links on their own schedule: Airbnb ${airbnbRefresh}, Vrbo about every 30 minutes, and Booking.com says its sync is not real time. Stayledger shortens the gap; it cannot remove it.`,
  },
  {
    question: 'Is Stayledger a channel manager?',
    answer:
      'No. A channel manager pushes rates and availability through platform APIs and usually replaces your calendar links. Stayledger sits beside the platforms, uses the links you already have, and focuses on visibility, alerts and night counts. We do not change prices, listings or guest messages.',
  },
  {
    question: 'How are night caps counted?',
    answer:
      'For each home we add up the nights of confirmed stays in the calendar year across every platform, your direct bookings and manual entries, plus any nights you let before you started using Stayledger. The check-out day is not a night. Booking.com, Agoda and some other platforms share only unavailable dates, not bookings, so dates you close on those platforms are counted as nights too: for homes on those platforms the count can be higher than the nights actually let. You pick the local rule, such as London 90, Paris 90 or Amsterdam 30, or set your own. Rules are guidance, not legal advice.',
  },
  {
    question: 'What data do you store?',
    answer:
      "Dates of stays and blocks, booking references when a platform includes them, and guest names only if you add them yourself. We never handle payment data. Airbnb's calendar includes the last four digits of the guest's phone number; we discard them. Calendar links are encrypted at rest.",
  },
  {
    question: 'Can I try it without connecting real calendars?',
    answer: `Yes. Load demo data into a new workspace to explore sample homes, calendars, conflicts and night counts, then remove it when you are ready. Every new workspace also starts with a ${TRIAL_DAYS}-day trial of Pro.`,
  },
];
