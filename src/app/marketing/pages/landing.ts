import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TRIAL_DAYS } from '@stayledger/contracts';
import { NgIcon } from '@ng-icons/core';
import { Button } from '../../ui/button';
import { FaqList } from '../faq-list';
import { DEFAULT_DESCRIPTION, Seo, SITE_URL } from '../seo';
import { AUDIENCES, FEATURES, LANDING_FAQ, PLATFORMS, PROBLEMS, STEPS } from './landing-content';
import { ProductPreview } from './product-preview';

/** Who publishes the site and what the product is: facts only, no ratings or offers. */
const LANDING_STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'Stayledger',
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/favicon.svg`,
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'Stayledger',
      url: `${SITE_URL}/`,
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Stayledger',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web browser',
      url: `${SITE_URL}/`,
      description: DEFAULT_DESCRIPTION,
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
  ],
} as const;

@Component({
  selector: 'app-landing',
  imports: [Button, FaqList, NgIcon, ProductPreview, RouterLink],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
})
export class Landing {
  protected readonly problems = PROBLEMS;
  protected readonly features = FEATURES;
  protected readonly steps = STEPS;
  protected readonly audiences = AUDIENCES;
  protected readonly platforms = PLATFORMS;
  protected readonly faq = LANDING_FAQ;
  protected readonly trialDays = TRIAL_DAYS;

  /** "01", "02" … for the ledger-style lists. */
  protected ledgerIndex(index: number): string {
    return String(index + 1).padStart(2, '0');
  }

  constructor() {
    inject(Seo).apply({
      title: 'Stayledger: one calm ledger for every stay, on every platform',
      description: DEFAULT_DESCRIPTION,
      path: '/',
      structuredData: LANDING_STRUCTURED_DATA,
    });
  }
}
