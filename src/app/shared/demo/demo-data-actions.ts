import { inject, Service } from '@angular/core';
import type { DemoDataResult } from '@stayledger/contracts';
import { toApiError } from '../../core/api/api';
import { OrganizationsApi } from '../../core/data/organizations-api';
import { OrgContext } from '../../core/org/org-context';
import { DialogService } from '../../ui/dialog';
import { ToastService } from '../../ui/toast';

/**
 * Loading and removing a workspace's demo data, with the same confirmation,
 * messages and workspace refresh wherever it is offered (dashboard, setup
 * guide, demo notice, workspace settings). Callers keep their own busy state
 * (set after the confirmation) and decide what to reload or where to go next.
 */
@Service()
export class DemoDataActions {
  private readonly orgsApi = inject(OrganizationsApi);
  private readonly org = inject(OrgContext);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);

  /** Adds the sample homes; resolves to what was created, or `null` when it failed (already reported). */
  async load(orgId: string): Promise<DemoDataResult | null> {
    try {
      const result = await this.orgsApi.loadDemoData(orgId);
      await this.org.reload();
      this.toasts.success('Demo data loaded', {
        message: `${result.properties} sample homes with ${result.reservations} stays. Remove them any time from the demo notice or in Settings.`,
      });
      return result;
    } catch (error) {
      this.toasts.error('Demo data could not be loaded', { message: toApiError(error).message });
      await this.org.reload().catch(() => undefined);
      return null;
    }
  }

  /** Explains what removal deletes; resolves to `true` when the member confirms. */
  confirmRemoval(): Promise<boolean> {
    return this.dialogs.confirm({
      heading: 'Remove demo data?',
      message:
        'This deletes the sample properties together with their calendars and reservations, and cannot be undone. Properties you created yourself are not affected.',
      confirmLabel: 'Remove demo data',
      tone: 'danger',
    });
  }

  /** Removes the demo data (ask with `confirmRemoval()` first); resolves to `true` once it is gone. */
  async remove(orgId: string): Promise<boolean> {
    try {
      await this.orgsApi.removeDemoData(orgId);
      await this.org.reload();
      this.toasts.success('Demo data removed');
      return true;
    } catch (error) {
      this.toasts.error('Demo data could not be removed', { message: toApiError(error).message });
      return false;
    }
  }
}
