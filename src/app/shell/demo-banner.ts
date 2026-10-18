import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { OrgContext } from '../core/org/org-context';
import { DemoDataActions } from '../shared/demo/demo-data-actions';
import { Button, IconButton } from '../ui/button';

const DISMISSED_KEY = 'stayledger:demo-banner-dismissed';

function readDismissed(): string[] {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(DISMISSED_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function writeDismissed(orgIds: readonly string[]): void {
  try {
    sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(orgIds));
  } catch {
    // Storage can be unavailable (private mode); the banner then returns on reload.
  }
}

/**
 * Slim notice while a workspace holds generated demo data. Dismissal lasts
 * for the browser session; members who can edit the workspace can remove
 * the demo data from here.
 */
@Component({
  selector: 'app-demo-banner',
  imports: [Button, IconButton, NgIcon],
  template: `
    @if (visible()) {
      <div
        class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-brand-200 bg-brand-50 px-4 py-2 text-sm text-brand-900 sm:px-6 lg:px-10"
        role="region"
        aria-label="Demo data"
      >
        <ng-icon name="lucideFlaskConical" class="shrink-0 text-brand-700" aria-hidden="true" />
        <p class="min-w-0 flex-1">
          <span class="font-medium">You are exploring demo data.</span>
          <span class="hidden text-brand-800 sm:inline">
            Sample homes, calendars and stays, so you can try everything safely.</span
          >
        </p>
        @if (canRemove()) {
          <button type="button" appButton size="sm" [loading]="removing()" (click)="remove()">
            Remove demo data
          </button>
        }
        <button
          type="button"
          appIconButton="Hide demo data notice"
          variant="ghost"
          size="sm"
          (click)="dismiss()"
        >
          <ng-icon name="lucideX" aria-hidden="true" />
        </button>
      </div>
    }
  `,
})
export class DemoBanner {
  private readonly org = inject(OrgContext);
  private readonly demo = inject(DemoDataActions);
  private readonly router = inject(Router);

  private readonly dismissed = signal(readDismissed());
  protected readonly removing = signal(false);

  protected readonly visible = computed(() => {
    const organization = this.org.organization();
    return !!organization?.hasDemoData && !this.dismissed().includes(organization.id);
  });
  protected readonly canRemove = computed(() => this.org.can('org:update'));

  protected dismiss(): void {
    const orgId = this.org.orgId();
    if (!orgId) return;
    this.dismissed.update((ids) => [...ids, orgId]);
    writeDismissed(this.dismissed());
  }

  protected async remove(): Promise<void> {
    if (this.removing() || !(await this.demo.confirmRemoval())) return;
    const orgId = this.org.requireOrgId();
    this.removing.set(true);
    try {
      // The page behind the notice may show sample homes that no longer exist.
      if (await this.demo.remove(orgId)) await this.router.navigate(['/app', orgId, 'dashboard']);
    } finally {
      this.removing.set(false);
    }
  }
}
