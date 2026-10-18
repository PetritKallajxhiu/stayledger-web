import type { AlertSeverity } from '@stayledger/contracts';
import type { Tone } from '../../ui/badge';
import type { AppIcon } from '../../ui/icons';

export interface SeverityMeta {
  label: string;
  tone: Tone;
  icon: AppIcon;
  iconClass: string;
}

/**
 * How a severity reads everywhere (alerts, conflicts, the dashboard): one
 * label, badge tone and icon per level. Conflicts use the same scale
 * (double bookings are critical, overlaps with a block a warning).
 */
export const SEVERITY_META: Readonly<Record<AlertSeverity, SeverityMeta>> = {
  critical: {
    label: 'Critical',
    tone: 'danger',
    icon: 'lucideOctagonAlert',
    iconClass: 'text-danger-700',
  },
  warning: {
    label: 'Warning',
    tone: 'warning',
    icon: 'lucideTriangleAlert',
    iconClass: 'text-warning-700',
  },
  info: { label: 'Info', tone: 'info', icon: 'lucideInfo', iconClass: 'text-info-700' },
};
