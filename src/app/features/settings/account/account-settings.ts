import { Component, viewChild } from '@angular/core';
import { PasswordCard } from './password-card';
import { ProfileCard } from './profile-card';
import { SessionsCard } from './sessions-card';

/** `settings/account`: profile, password and signed-in sessions for the signed-in user. */
@Component({
  selector: 'app-account-settings',
  imports: [PasswordCard, ProfileCard, SessionsCard],
  template: `
    <div class="space-y-6">
      <app-profile-card />
      <app-password-card (changed)="sessionsCard().reload()" />
      <app-sessions-card />
    </div>
  `,
})
export class AccountSettings {
  protected readonly sessionsCard = viewChild.required(SessionsCard);
}
