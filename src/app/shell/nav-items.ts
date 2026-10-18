import type { AppIcon } from '../ui/icons';

export interface NavItem {
  label: string;
  /** Path segment under /app/:orgId. */
  path: string;
  icon: AppIcon;
}

export const PRIMARY_NAV: readonly NavItem[] = [
  { label: 'Dashboard', path: 'dashboard', icon: 'lucideLayoutDashboard' },
  { label: 'Calendar', path: 'calendar', icon: 'lucideCalendarDays' },
  { label: 'Reservations', path: 'reservations', icon: 'lucideList' },
  { label: 'Properties', path: 'properties', icon: 'lucideHouse' },
  { label: 'Integrations', path: 'integrations', icon: 'lucidePlug' },
  { label: 'Compliance', path: 'compliance', icon: 'lucideShieldCheck' },
  { label: 'Alerts', path: 'alerts', icon: 'lucideBell' },
];

export const SECONDARY_NAV: readonly NavItem[] = [
  { label: 'Setup guide', path: 'setup', icon: 'lucideCompass' },
  { label: 'Settings', path: 'settings', icon: 'lucideSettings' },
];
