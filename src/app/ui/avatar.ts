import { Component, computed, input } from '@angular/core';

/** "Ana de la Cruz" → "AC", "petrit" → "P". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  const first = words[0]!.charAt(0);
  const last = words.length > 1 ? words[words.length - 1]!.charAt(0) : '';
  return (first + last).toUpperCase();
}

/**
 * Identity colours only: none of them is a status hue, so an avatar next to
 * an alert never reads as "error" or "warning".
 */
const PALETTE = [
  'bg-avatar-teal text-avatar-teal-ink',
  'bg-avatar-stone text-avatar-stone-ink',
  'bg-avatar-plum text-avatar-plum-ink',
  'bg-avatar-slate text-avatar-slate-ink',
  'bg-avatar-sand text-avatar-sand-ink',
] as const;

/** Number of identity colours. */
export const AVATAR_PALETTE_SIZE = PALETTE.length;

/** Stable palette slot for a name, so a person keeps their colour everywhere. */
export function avatarPaletteIndex(name: string): number {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % PALETTE.length;
}

/**
 * Initials avatar. Decorative: always show the person's name as text next
 * to it (or give the surrounding control an accessible name).
 */
@Component({
  selector: 'app-avatar',
  host: {
    'aria-hidden': 'true',
    class:
      'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold',
    '[class]': 'classes()',
  },
  template: '{{ letters() }}',
})
export class Avatar {
  readonly name = input.required<string>();
  readonly size = input<'sm' | 'md'>('md');

  protected readonly letters = computed(() => initials(this.name()));
  protected readonly classes = computed(
    () =>
      `${PALETTE[avatarPaletteIndex(this.name())]} ${this.size() === 'sm' ? 'size-6 text-[0.625rem]' : 'size-8 text-xs'}`,
  );
}
