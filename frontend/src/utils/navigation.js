import {
  Bell,
  BookOpen,
  CheckSquare,
  LayoutDashboard,
  Mic,
  Settings,
} from 'lucide-react';

export const PRIMARY_NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    to: '/app',
    end: true,
    icon: LayoutDashboard,
    badge: null,
  },
  {
    id: 'tasks',
    label: 'Tasks',
    to: '/app/tasks',
    icon: CheckSquare,
    badge: 'P4',
  },
  {
    id: 'journal',
    label: 'Journal',
    to: '/app/journal',
    icon: BookOpen,
    badge: 'P4',
  },
  {
    id: 'reminders',
    label: 'Reminders',
    to: '/app/reminders',
    icon: Bell,
    badge: 'P4',
  },
  {
    id: 'voice',
    label: 'Voice Assistant',
    to: '/app/voice',
    icon: Mic,
    badge: 'P5',
  },
];

export const SECONDARY_NAV_ITEMS = [
  {
    id: 'settings',
    label: 'Settings',
    to: '/app/settings',
    icon: Settings,
    badge: null,
  },
];

export const ALL_NAV_ITEMS = [...PRIMARY_NAV_ITEMS, ...SECONDARY_NAV_ITEMS];

export const getPageTitle = (pathname) => {
  const exact = ALL_NAV_ITEMS.find((item) => item.to === pathname);
  if (exact) return exact.label;
  return 'Dashboard';
};
