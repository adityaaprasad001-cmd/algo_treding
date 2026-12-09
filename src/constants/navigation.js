import {
  LayoutDashboard,
  Cpu,
  Briefcase,
  History,
  TrendingUp,
  ShieldAlert,
  ScrollText,
  UserCheck,
  Lock,
} from 'lucide-react';

export const PRIMARY_NAVIGATION = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
  },
  {
    id: 'strategies',
    label: 'Strategies',
    shortLabel: 'Strategies',
    path: '/strategies',
    icon: Cpu,
  },
  {
    id: 'positions-orders',
    label: 'Positions & Orders',
    shortLabel: 'Positions',
    path: '/positions-orders',
    icon: Briefcase,
  },
  {
    id: 'trade-log',
    label: 'Trade Log',
    shortLabel: 'Trade Log',
    path: '/trade-log',
    icon: History,
  },
  {
    id: 'performance',
    label: 'Performance',
    shortLabel: 'Perf',
    path: '/performance',
    icon: TrendingUp,
  },
  {
    id: 'risk',
    label: 'Risk',
    shortLabel: 'Risk',
    path: '/risk',
    icon: ShieldAlert,
  },
  {
    id: 'logs',
    label: 'Logs',
    shortLabel: 'Logs',
    path: '/logs',
    icon: ScrollText,
  },
];

/**
 * Account navigation (AUTH-001). Rendered by the Sidebar as a separate "Account" section
 * and by MobileNav inside the "More" sheet. Kept separate from PRIMARY_NAVIGATION so the
 * trading navigation (and its order-dependent slicing) is unchanged.
 */
export const ACCOUNT_NAVIGATION = [
  {
    id: 'kyc',
    label: 'KYC Verification',
    shortLabel: 'KYC',
    path: '/kyc',
    icon: UserCheck,
  },
  {
    id: 'security',
    label: 'Security',
    shortLabel: 'Security',
    path: '/settings/security',
    icon: Lock,
  },
];
