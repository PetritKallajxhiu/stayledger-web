import { Component, inject, input, signal } from '@angular/core';
import { toApiError } from '../../core/api/api';
import { AuthApi } from '../../core/data/auth-api';
import { Button } from '../../ui/button';
import { RATE_LIMITED_MESSAGE } from './auth-heading';

interface ResendStatus {
  tone: 'success' | 'error';
  text: string;
}

/**
 * "Send a new link" for an address that is not confirmed yet. The result is
 * announced through a polite live region that is always mounted. The API
 * answers the same way whether or not the address has an account.
 */
@Component({
  selector: 'app-resend-verification',
  imports: [Button],
  host: { class: 'flex flex-wrap items-center gap-x-3 gap-y-2' },
  template: `
    <button
      type="button"
      appButton
      [variant]="variant()"
      size="sm"
      [loading]="sending()"
      (click)="send()"
    >
      {{ label() }}
    </button>
    <p
      class="min-w-0 flex-1 text-caption"
      [class.text-success-700]="status()?.tone === 'success'"
      [class.text-danger-700]="status()?.tone === 'error'"
      aria-live="polite"
    >
      {{ status()?.text }}
    </p>
  `,
})
export class ResendVerification {
  private readonly authApi = inject(AuthApi);

  readonly email = input.required<string>();
  readonly label = input('Send a new link');
  readonly variant = input<'primary' | 'secondary'>('secondary');

  protected readonly sending = signal(false);
  protected readonly status = signal<ResendStatus | null>(null);

  protected async send(): Promise<void> {
    this.sending.set(true);
    this.status.set(null);
    try {
      await this.authApi.resendVerification({ email: this.email() });
      this.status.set({
        tone: 'success',
        text: `New link sent to ${this.email()}. It can take a minute to arrive.`,
      });
    } catch (error) {
      const apiError = toApiError(error);
      this.status.set({
        tone: 'error',
        text: apiError.code === 'rate_limited' ? RATE_LIMITED_MESSAGE : apiError.message,
      });
    } finally {
      this.sending.set(false);
    }
  }
}
