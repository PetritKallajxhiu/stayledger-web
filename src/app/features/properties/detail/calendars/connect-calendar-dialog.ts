import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormGroupDirective,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  CHANNEL_CATALOG,
  type ChannelConnection,
  type ChannelKey,
  type Property,
} from '@stayledger/contracts';
import { NgIcon } from '@ng-icons/core';
import { toApiError } from '../../../../core/api/api';
import { ConnectionsApi } from '../../../../core/data/channels-api';
import { Button } from '../../../../ui/button';
import { Callout } from '../../../../ui/callout';
import { DialogLayout } from '../../../../ui/dialog-layout';
import { Field } from '../../../../ui/field';
import { Fieldset } from '../../../../ui/fieldset';
import { TextInput } from '../../../../ui/form-controls';
import { applyServerErrors, focusFirstInvalid } from '../../../../ui/validation';
import {
  canAdvance,
  CONNECT_STEP_LABELS,
  CONNECT_STEPS,
  CONNECTION_LABEL_MAX_LENGTH,
  type ConnectStep,
  feedUrlValidator,
  type FeedTestState,
  nextStep,
  previousStep,
  testForUrl,
  testResultSummary,
} from './connect-flow';
import { FeedTestResult } from './feed-test-result';

export interface ConnectCalendarData {
  orgId: string;
  property: Pick<Property, 'id' | 'name'>;
  /** Platforms this property already reads, to point out duplicates. */
  connectedChannels: readonly ChannelKey[];
}

const PLATFORMS = Object.values(CHANNEL_CATALOG).filter(
  (channel) => channel.ical.importFromChannel,
);

/**
 * Connects a platform calendar in three steps: pick the platform, paste and
 * test its export link, then save. The link is only held in this dialog
 * until it is saved; afterwards the app only ever shows a short hint of it.
 */
@Component({
  selector: 'app-connect-calendar-dialog',
  imports: [
    Button,
    Callout,
    DialogLayout,
    FeedTestResult,
    Field,
    Fieldset,
    NgIcon,
    ReactiveFormsModule,
    TextInput,
  ],
  templateUrl: './connect-calendar-dialog.html',
})
export class ConnectCalendarDialog {
  protected readonly ref = inject<DialogRef<ChannelConnection>>(DialogRef);
  protected readonly data = inject<ConnectCalendarData>(DIALOG_DATA);
  private readonly api = inject(ConnectionsApi);
  private readonly injector = inject(Injector);
  private readonly fb = inject(NonNullableFormBuilder);

  private readonly stepHeading = viewChild<ElementRef<HTMLElement>>('stepHeading');
  private readonly formEl = viewChild.required<ElementRef<HTMLFormElement>>('formEl');
  private readonly formDirective = viewChild(FormGroupDirective);

  protected readonly steps = CONNECT_STEPS;
  protected readonly stepLabels = CONNECT_STEP_LABELS;
  protected readonly platforms = PLATFORMS;
  protected readonly labelMax = CONNECTION_LABEL_MAX_LENGTH;

  protected readonly form = this.fb.group({
    channel: this.fb.control<ChannelKey | null>(null, Validators.required),
    url: this.fb.control('', [Validators.required, feedUrlValidator]),
    label: this.fb.control('', Validators.maxLength(CONNECTION_LABEL_MAX_LENGTH)),
  });

  protected readonly step = signal<ConnectStep>('platform');
  protected readonly channel = signal<ChannelKey | null>(null);
  private readonly url = signal('');
  private readonly urlValid = signal(false);
  private readonly lastTest = signal<FeedTestState>({ status: 'idle' });
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);

  protected readonly stepIndex = computed(() => CONNECT_STEPS.indexOf(this.step()));
  protected readonly platform = computed(() => {
    const key = this.channel();
    return key ? CHANNEL_CATALOG[key] : null;
  });
  /** The test outcome for the link currently in the field. */
  protected readonly test = computed(() => testForUrl(this.lastTest(), this.url()));
  protected readonly testSummary = computed(() => {
    const test = this.test();
    return test.status === 'done' && test.result.ok ? testResultSummary(test.result) : null;
  });
  protected readonly testedWithProblem = computed(() => {
    const test = this.test();
    return test.status === 'done' && !test.result.ok;
  });
  protected readonly primaryLabel = computed(() => {
    switch (this.step()) {
      case 'platform':
        return 'Continue';
      case 'link':
        return this.test().status === 'done' ? 'Continue' : 'Test link';
      case 'save':
        return 'Save calendar';
    }
  });

  constructor() {
    const { channel, url } = this.form.controls;
    channel.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => this.channel.set(value));
    url.statusChanges.pipe(takeUntilDestroyed()).subscribe(() => this.syncUrl());
    url.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.syncUrl());
  }

  protected isConnected(key: ChannelKey): boolean {
    return this.data.connectedChannels.includes(key);
  }

  /** The dialog's primary action: continue, test the link, or save. */
  protected async primary(): Promise<void> {
    const step = this.step();
    if (step === 'save') return this.save();
    if (step === 'platform' && this.form.controls.channel.invalid) {
      this.form.controls.channel.markAsTouched();
      return;
    }
    if (step === 'link' && (this.form.controls.url.invalid || this.test().status !== 'done'))
      return this.runTest();
    const next = nextStep(step);
    if (next && canAdvance(this.flowState())) this.goTo(next);
  }

  protected back(): void {
    const previous = previousStep(this.step());
    if (previous) this.goTo(previous);
  }

  protected async runTest(): Promise<void> {
    const channel = this.channel();
    const control = this.form.controls.url;
    if (!channel || this.test().status === 'testing') return;
    if (control.invalid) {
      control.markAsTouched();
      focusFirstInvalid(this.formEl().nativeElement, this.injector);
      return;
    }
    const url = control.value.trim();
    this.lastTest.set({ status: 'testing', url });
    try {
      const result = await this.api.test(this.data.orgId, { url, channel });
      this.lastTest.set({ status: 'done', url, result });
    } catch (error) {
      const apiError = toApiError(error);
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (apiError.fieldErrors.length && !unmatched.length) {
        this.lastTest.set({ status: 'idle' });
        focusFirstInvalid(this.formEl().nativeElement, this.injector);
        return;
      }
      this.lastTest.set({
        status: 'failed',
        url,
        message:
          apiError.code === 'rate_limited'
            ? 'Too many links were tested in the last minute. Wait a moment, then test again.'
            : apiError.message,
      });
    }
  }

  private async save(): Promise<void> {
    const channel = this.channel();
    if (this.saving() || !channel || !canAdvance(this.flowState())) return;
    this.saveError.set(null);
    if (this.form.controls.label.invalid) {
      this.form.controls.label.markAsTouched();
      focusFirstInvalid(this.formEl().nativeElement, this.injector);
      return;
    }
    this.saving.set(true);
    this.ref.disableClose = true;
    try {
      const label = this.form.controls.label.value.trim();
      const connection = await this.api.create(this.data.orgId, {
        propertyId: this.data.property.id,
        channel,
        url: this.form.controls.url.value.trim(),
        ...(label ? { label } : {}),
      });
      // The link is a secret: drop it before the dialog goes away.
      this.form.reset();
      this.ref.close(connection);
    } catch (error) {
      const apiError = toApiError(error);
      const urlError = apiError.fieldError('url');
      if (urlError) {
        applyServerErrors(this.form, apiError.fieldErrors);
        this.goTo('link');
        return;
      }
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      this.saveError.set(unmatched.length ? unmatched.join(' ') : apiError.message);
    } finally {
      this.saving.set(false);
      this.ref.disableClose = false;
    }
  }

  private flowState() {
    return {
      step: this.step(),
      hasChannel: this.channel() !== null,
      urlValid: this.urlValid(),
      test: this.test(),
    };
  }

  private syncUrl(): void {
    const control = this.form.controls.url;
    this.url.set(control.value.trim());
    this.urlValid.set(control.valid);
  }

  private goTo(step: ConnectStep): void {
    if (step !== 'platform' && !this.channel()) return;
    // Each step submits the same form; clear the submitted state (keeping the
    // values) so the next step's fields do not open with "required" errors.
    this.formDirective()?.resetForm(this.form.getRawValue());
    this.step.set(step);
    afterNextRender(
      { write: () => this.stepHeading()?.nativeElement.focus() },
      { injector: this.injector },
    );
  }
}
