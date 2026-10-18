import { avatarPaletteIndex, initials } from './avatar';

describe('initials', () => {
  it('uses the first and last word', () => {
    expect(initials('Ana de la Cruz')).toBe('AC');
    expect(initials('  maria   lopez ')).toBe('ML');
  });

  it('handles single words and empty names', () => {
    expect(initials('Petrit')).toBe('P');
    expect(initials('   ')).toBe('?');
  });

  it('picks a stable palette slot', () => {
    expect(avatarPaletteIndex('Ana de la Cruz')).toBe(avatarPaletteIndex('Ana de la Cruz'));
    expect(avatarPaletteIndex('Ana de la Cruz')).toBeGreaterThanOrEqual(0);
  });
});
