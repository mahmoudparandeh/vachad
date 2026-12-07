import { IconName } from '../../ui/icon/icon.types';

export interface NavItem {
  label: string;
  icon: IconName;
  iconSelected: IconName;
  route: string;
  permission: string;
  permissions?: readonly string[];
  exact?: boolean;
}

export const sidebarMenuItems: NavItem[] = [
  { label: 'داشبورد', icon: 'dashboard', iconSelected: 'dashboard-selected', route: '/', permission: '', exact: true },
  { label: 'کاربران و پرسنل', icon: 'personnel', iconSelected: 'personnel-selected', route: '/user', permission: '', permissions: ['users.read', 'personnel.read'] },
  { label: 'پیکربندی', icon: 'settings', iconSelected: 'settings-selected', route: '/configuration', permission: '', permissions: ['companies.read', 'cities.read', 'units.read', 'positions.read', 'fields.read', 'roles.read'] },
];

export function isNavVisible(item: NavItem, allowed: (permission: string) => boolean): boolean {
  return item.permissions ? item.permissions.some(allowed) : !item.permission || allowed(item.permission);
}

export function isRouteActive(url: string, { route, exact }: NavItem): boolean {
  const path = url.split(/[?#]/)[0];
  return path === route || (!exact && path.startsWith(route + '/'));
}
