import { Component } from '@angular/core';
import { type BookingChannel, CHANNEL_CATALOG, DIRECT_CHANNEL } from '@stayledger/contracts';
import { channelColor } from '../../ui/channel-badge';

interface PreviewStay {
  /** `null` = owner block. */
  channel: BookingChannel | null;
  /** Day index of the first night and of the check-out day (exclusive), 0 = 6 Jul. */
  start: number;
  end: number;
  lane: 1 | 2;
  label: string;
}

interface PreviewRow {
  name: string;
  city: string;
  lanes: 1 | 2;
  stays: PreviewStay[];
  conflict?: { start: number; end: number };
}

interface PreviewFeed {
  channel: BookingChannel;
  property: string;
  status: string;
  tone: 'success' | 'danger';
}

const DAYS = Array.from({ length: 14 }, (_, i) => ({
  day: 6 + i,
  weekday: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i % 7]!,
  weekend: i % 7 >= 5,
}));

const ROWS: readonly PreviewRow[] = [
  {
    name: 'Canal 2B',
    city: 'Amsterdam',
    lanes: 2,
    stays: [
      { channel: 'airbnb', start: 0, end: 4, lane: 1, label: 'Airbnb' },
      { channel: 'booking_com', start: 3, end: 6, lane: 2, label: 'Booking.com' },
      { channel: 'direct', start: 8, end: 12, lane: 1, label: 'Direct' },
    ],
    conflict: { start: 3, end: 4 },
  },
  {
    name: 'Rue Oberkampf',
    city: 'Paris',
    lanes: 1,
    stays: [
      { channel: 'vrbo', start: 1, end: 5, lane: 1, label: 'Vrbo' },
      { channel: 'airbnb', start: 6, end: 11, lane: 1, label: 'Airbnb' },
      { channel: null, start: 12, end: 14, lane: 1, label: 'Owner' },
    ],
  },
  {
    name: 'Shoreditch Loft',
    city: 'London',
    lanes: 1,
    stays: [
      { channel: 'booking_com', start: 0, end: 2, lane: 1, label: 'Booking.com' },
      { channel: 'airbnb', start: 3, end: 9, lane: 1, label: 'Airbnb' },
      { channel: 'airbnb', start: 10, end: 14, lane: 1, label: 'Airbnb' },
    ],
  },
  {
    name: 'Vondel Studio',
    city: 'Amsterdam',
    lanes: 1,
    stays: [
      { channel: 'holidu', start: 2, end: 5, lane: 1, label: 'Holidu' },
      { channel: 'airbnb', start: 7, end: 10, lane: 1, label: 'Airbnb' },
      { channel: 'agoda', start: 11, end: 14, lane: 1, label: 'Agoda' },
    ],
  },
  {
    name: 'Alfama Loft',
    city: 'Lisbon',
    lanes: 1,
    stays: [
      { channel: 'airbnb', start: 0, end: 3, lane: 1, label: 'Airbnb' },
      { channel: 'booking_com', start: 5, end: 9, lane: 1, label: 'Booking.com' },
      { channel: 'direct', start: 10, end: 13, lane: 1, label: 'Direct' },
    ],
  },
];

const FEEDS: readonly PreviewFeed[] = [
  { channel: 'airbnb', property: 'Canal 2B', status: 'Synced 4 min ago', tone: 'success' },
  { channel: 'booking_com', property: 'Rue Oberkampf', status: 'Link returns 404', tone: 'danger' },
  { channel: 'vrbo', property: 'Rue Oberkampf', status: 'Synced 12 min ago', tone: 'success' },
];

const LEGEND = [
  ...(['airbnb', 'booking_com', 'vrbo', 'agoda', 'holidu'] as const).map(
    (key) => CHANNEL_CATALOG[key],
  ),
  DIRECT_CHANNEL,
].map(({ name, color }) => ({ name, color }));

/**
 * Hero illustration of the product, built in HTML/CSS with sample data.
 * Hidden from assistive technology; a text description is provided instead.
 */
@Component({
  selector: 'app-product-preview',
  templateUrl: './product-preview.html',
  styleUrl: './product-preview.css',
  host: { class: 'block' },
})
export class ProductPreview {
  protected readonly days = DAYS;
  protected readonly rows = ROWS;
  protected readonly feeds = FEEDS;
  protected readonly legend = LEGEND;

  /** Grid column for day index `day` (column 1 holds the property names). */
  protected column(start: number, end: number): string {
    return `${start + 2} / ${end + 2}`;
  }

  protected color(channel: BookingChannel | null): string {
    return channelColor(channel) ?? '#8a847b';
  }
}
