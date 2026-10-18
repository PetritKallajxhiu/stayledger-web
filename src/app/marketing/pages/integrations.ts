import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Table, TableScroll } from '../../ui/table';
import { Seo } from '../seo';
import { API_LABELS, CHANNELS, channelExceptions, PROVIDER_GROUPS } from './integrations-content';

@Component({
  selector: 'app-integrations',
  imports: [Badge, Button, NgIcon, RouterLink, Table, TableScroll],
  templateUrl: './integrations.html',
})
export class Integrations {
  protected readonly channels = CHANNELS;
  protected readonly groups = PROVIDER_GROUPS;
  protected readonly apiLabels = API_LABELS;
  protected readonly exceptions = channelExceptions;

  constructor() {
    inject(Seo).apply({
      title: 'Integrations: Airbnb, Booking.com, Vrbo and iCal · Stayledger',
      description:
        'How Stayledger connects to Airbnb, Booking.com, Vrbo, Agoda and other platforms with iCal calendar links: refresh times, eligibility limits, where to find each link, and which APIs are and are not available.',
      path: '/integrations',
    });
  }
}
