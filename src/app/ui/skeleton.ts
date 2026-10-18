import { Component } from '@angular/core';

/**
 * Placeholder block while data loads; size it with utilities:
 * `<app-skeleton class="h-4 w-40" />`. Mark the loading region with
 * `aria-busy="true"` and include visually hidden "Loading …" text.
 */
@Component({
  selector: 'app-skeleton',
  host: { class: 'ui-skeleton', 'aria-hidden': 'true' },
  template: '',
})
export class Skeleton {}
