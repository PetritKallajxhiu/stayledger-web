import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type PlanTier, TRIAL_DAYS } from '@stayledger/contracts';
import { NgIcon } from '@ng-icons/core';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { Table, TableScroll } from '../../ui/table';
import { formatEur } from '../../ui/format/numbers';
import { FaqList } from '../faq-list';
import { Seo } from '../seo';
import { COMPARISON, PRICING_FAQ, PUBLIC_PLANS } from './pricing-content';

@Component({
  selector: 'app-pricing',
  imports: [Button, Callout, FaqList, NgIcon, RouterLink, Table, TableScroll],
  templateUrl: './pricing.html',
})
export class Pricing {
  protected readonly plans = PUBLIC_PLANS;
  protected readonly comparison = COMPARISON;
  protected readonly faq = PRICING_FAQ;
  protected readonly trialDays = TRIAL_DAYS;
  protected readonly price = formatEur;

  /**
   * Sign-up always starts a Pro trial, so paid plans say so instead of
   * implying a trial of that plan.
   */
  protected ctaLabel(tier: PlanTier): string {
    if (tier === 'free') return 'Start free';
    if (tier === 'pro') return `Start ${this.trialDays}-day Pro trial`;
    return 'Start with a Pro trial';
  }

  constructor() {
    inject(Seo).apply({
      title: 'Pricing · Stayledger',
      description: `Simple per-property pricing: Free for one home, Host and Pro for more. Pricing is provisional and billing is not live yet; every new workspace starts with a ${TRIAL_DAYS}-day Pro trial.`,
      path: '/pricing',
    });
  }
}
