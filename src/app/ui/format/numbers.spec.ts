import { formatEur, formatNights, formatNumber, formatPercent } from './numbers';

describe('number formatting', () => {
  it('pluralises nights', () => {
    expect(formatNights(1)).toBe('1 night');
    expect(formatNights(0)).toBe('0 nights');
    expect(formatNights(3)).toBe('3 nights');
    expect(formatNights(1200)).toBe('1,200 nights');
  });

  it('groups thousands', () => {
    expect(formatNumber(1320)).toBe('1,320');
  });

  it('formats ratios as whole percentages', () => {
    expect(formatPercent(0.624)).toBe('62%');
  });

  it('drops decimals for whole euro amounts only', () => {
    expect(formatEur(9)).toBe('€9');
    expect(formatEur(7.5)).toBe('€7.50');
    expect(formatEur(0)).toBe('€0');
  });
});
