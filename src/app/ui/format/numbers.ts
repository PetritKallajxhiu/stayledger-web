import { UI_LOCALE } from './locale';

const integer = new Intl.NumberFormat(UI_LOCALE, { maximumFractionDigits: 0 });
const plural = new Intl.PluralRules(UI_LOCALE);
const percent = new Intl.NumberFormat(UI_LOCALE, { style: 'percent', maximumFractionDigits: 0 });

/** "1,320" */
export function formatNumber(value: number): string {
  return integer.format(value);
}

/** "1 night", "3 nights", "0 nights" */
export function formatNights(nights: number): string {
  return `${formatNumber(nights)} ${plural.select(nights) === 'one' ? 'night' : 'nights'}`;
}

/** "62%" from a 0–1 ratio. */
export function formatPercent(ratio: number): string {
  return percent.format(ratio);
}

/** "€9", "€7.50": whole euros drop the decimals. */
export function formatEur(amount: number): string {
  return new Intl.NumberFormat(UI_LOCALE, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
