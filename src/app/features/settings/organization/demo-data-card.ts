import { Component, inject, input, signal } from '@angular/core';
import { OrgContext } from '../../../core/org/org-context';
import { DemoDataActions } from '../../../shared/demo/demo-data-actions';
import { Button } from '../../../ui/button';
import { Card } from '../../../ui/card';

/** Shown while the workspace holds demo data: what removing it deletes, and the action. */
@Component({
  selector: 'app-demo-data-card',
  imports: [Button, Card],
  template: `
    <app-card heading="Demo data" description="Sample homes, calendars and stays for exploring.">
      <p class="max-w-reading text-sm text-ink-muted">
        This workspace includes demo data. Removing it deletes the sample properties together with
        their calendars and reservations. Properties you added yourself are not affected.
      </p>
      @if (canRemove()) {
        <button
          type="button"
          appButton
          variant="danger"
          class="mt-4"
          [loading]="removing()"
          (click)="remove()"
        >
          Remove demo data
        </button>
      } @else {
        <p class="mt-4 text-caption text-ink-subtle">Only owners and admins can remove it.</p>
      }
    </app-card>
  `,
})
export class DemoDataCard {
  private readonly org = inject(OrgContext);
  private readonly demo = inject(DemoDataActions);

  readonly canRemove = input(false);

  protected readonly removing = signal(false);

  protected async remove(): Promise<void> {
    if (this.removing() || !(await this.demo.confirmRemoval())) return;
    this.removing.set(true);
    try {
      await this.demo.remove(this.org.requireOrgId());
    } finally {
      this.removing.set(false);
    }
  }
}
