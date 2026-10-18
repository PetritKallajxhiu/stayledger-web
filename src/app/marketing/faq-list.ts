import { Component, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

export interface FaqItem {
  question: string;
  answer: string;
}

/** Questions as native disclosure widgets: keyboard accessible and fully present in prerendered HTML. */
@Component({
  selector: 'app-faq-list',
  imports: [NgIcon],
  host: { class: 'block' },
  template: `
    <div class="divide-y divide-line border-y border-line">
      @for (item of items(); track item.question) {
        <details class="group">
          <summary
            class="flex cursor-pointer list-none items-center justify-between gap-6 rounded-control py-5 text-left [&::-webkit-details-marker]:hidden"
          >
            <h3 class="text-base font-medium text-ink">{{ item.question }}</h3>
            <ng-icon
              name="lucidePlus"
              size="1.125rem"
              class="shrink-0 text-ink-subtle transition-transform duration-200 group-open:rotate-45"
              aria-hidden="true"
            />
          </summary>
          <p class="max-w-reading pr-10 pb-6 text-ink-muted">{{ item.answer }}</p>
        </details>
      }
    </div>
  `,
})
export class FaqList {
  readonly items = input.required<readonly FaqItem[]>();
}
