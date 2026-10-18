import { Component } from '@angular/core';

/**
 * Stayledger logo: three staggered stay bars on a ledger tile, plus the
 * name. Wrap it in a link with an accessible name such as "Stayledger home".
 */
@Component({
  selector: 'app-wordmark',
  host: { class: 'inline-flex items-center gap-2 text-ink' },
  template: `
    <svg class="size-7 shrink-0" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="#115e59" />
      <rect x="7" y="9" width="12" height="3.5" rx="1.75" fill="#f7f5f0" />
      <rect x="11" y="14.25" width="14" height="3.5" rx="1.75" fill="#7dc3b6" />
      <rect x="7" y="19.5" width="9" height="3.5" rx="1.75" fill="#f7f5f0" />
    </svg>
    <span class="text-[0.9375rem] font-semibold tracking-tight">Stayledger</span>
  `,
})
export class Wordmark {}
