import { NzTreeNodeOptions } from 'ng-zorro-antd/tree';
import { PermissionDto } from '../../feature/configuration/model/role.model';

export type ActionKind = 'create' | 'read' | 'update' | 'delete' | 'custom';

/** Action suffix of the permission name -> Persian label, color kind and display order. */
export const ACTIONS: Record<string, { title: string; kind: ActionKind; order: number }> = {
  read: { title: 'خواندن', kind: 'read', order: 2 },
  assign: { title: 'تخصیص', kind: 'custom', order: 5 },
  cancel: { title: 'لغو', kind: 'custom', order: 0 },
  create: { title: 'ایجاد', kind: 'create', order: 1 },
  view: { title: 'خواندن', kind: 'read', order: 2 },
  update: { title: 'ویرایش', kind: 'update', order: 3 },
  delete: { title: 'حذف', kind: 'delete', order: 4 },
};

export interface GroupDef {
  id: string;
  title: string;
  /** resource prefix of the permission name -> Persian label (insertion order = display order) */
  resources: Record<string, string>;
}

export const PERMISSION_GROUPS: GroupDef[] = [
  {
    id: 'base',
    title: 'اطلاعات پایه',
    resources: {
      cities: 'شهرها',
      companies: 'شرکت‌ها',
      units: 'واحدها',
      positions: 'سمت‌ها',
    },
  },
  {
    id: 'hr',
    title: 'منابع انسانی',
    resources: {
      employees: 'کارکنان',
      employee_relatives: 'وابستگان کارکنان',
    },
  },
  {
    id: 'access',
    title: 'کاربران و دسترسی‌ها',
    resources: {
      users: 'کاربران',
      roles: 'نقش‌ها',
      permissions: 'مجوزها',
    },
  },
  {
    id: 'pool',
    title: 'استخر',
    resources: {
      pools: 'استخرها',
      pool_programs: 'برنامه‌های استخر',
      pool_reservations: 'رزروهای استخر',
      pool_checkins: 'ورود و خروج استخر',
      pool_reviews: 'نظرات استخر',
      pool_suspensions: 'تعلیق‌های استخر',
    },
  },
  {
    id: 'gym',
    title: 'باشگاه',
    resources: {
      gyms: 'باشگاه‌ها',
      gym_programs: 'برنامه‌های باشگاه',
      gym_reservations: 'رزروهای باشگاه',
      gym_checkins: 'ورود و خروج باشگاه',
      gym_reviews: 'نظرات باشگاه',
      gym_suspensions: 'تعلیق‌های باشگاه',
    },
  },
  {
    id: 'recreational',
    title: 'مجموعه‌های تفریحی',
    resources: {
      recreationals: 'مجموعه‌های تفریحی',
      recreational_programs: 'برنامه‌های تفریحی',
      recreational_reservations: 'رزروهای تفریحی',
      recreational_checkins: 'ورود و خروج تفریحی',
      recreational_reviews: 'نظرات تفریحی',
      recreational_suspensions: 'تعلیق‌های تفریحی',
    },
  },
  {
    id: 'tour',
    title: 'تور',
    resources: {
      tours: 'تورها',
      tour_programs: 'برنامه‌های تور',
      tour_reservations: 'رزروهای تور',
      tour_checkins: 'ورود و خروج تور',
      tour_reviews: 'نظرات تور',
      tour_suspensions: 'تعلیق‌های تور',
    },
  },
  {
    id: 'sport',
    title: 'کلاس‌ها و رشتته‌ها',
    resources: {
      sport_classes: 'کلاس‌های ورزشی',
      sport_class_registrations: 'ثبت‌نام کلاس‌های ورزشی',
      fields: 'رشته‌ها',
    },
  },
  {
    id: 'support',
    title: 'پشتیبانی و ارتباطات',
    resources: {
      tickets: 'تیکت‌ها',
      faqs: 'سوالات متداول',
      notifications: 'اعلان‌ها',
      sms: 'پیامک',
      media: 'رسانه‌ها',
    },
  },
  {
    id: 'system',
    title: 'سیستم',
    resources: {
      reports: 'گزارش‌ها',
      logs: 'لاگ‌ها',
      settings: 'تنظیمات',
      whitelists: 'لیست سفید',
    },
  },
];

export const OTHER_GROUP_TITLE = 'سایر';

export interface ActionItem {
  action: string;
  id: string | number;
}

/** Builds group -> resource -> actions from the flat API list. */
export function buildTree(permissions: PermissionDto[]): NzTreeNodeOptions[] {
  // resource -> its actions (with permission ids)
  const byResource = new Map<string, ActionItem[]>();
  for (const p of permissions) {
    const [resource, action] = p.name.split('.');
    if (!resource || !action) continue;
    const list = byResource.get(resource) ?? [];
    list.push({ action, id: p.id });
    byResource.set(resource, list);
  }

  const resourceNode = (resource: string, title: string): NzTreeNodeOptions => {
    const children: NzTreeNodeOptions[] = (byResource.get(resource) ?? [])
      .map((item) => ({
        item,
        def: ACTIONS[item.action] ?? { title: item.action, kind: 'custom', order: 99 },
      }))
      .sort((a, b) => a.def.order - b.def.order)
      .map(({ item, def }) => ({
        title: def.title,
        key: String(item.id),
        kind: def.kind,
        isLeaf: true,
      }));

    return { title, key: `resource:${resource}`, kind: 'group', children };
  };

  const used = new Set<string>();
  const groups: NzTreeNodeOptions[] = [];

  for (const group of PERMISSION_GROUPS) {
    const children: NzTreeNodeOptions[] = [];
    for (const [resource, title] of Object.entries(group.resources)) {
      if (!byResource.has(resource)) continue;
      used.add(resource);
      children.push(resourceNode(resource, title));
    }
    if (children.length) {
      groups.push({ title: group.title, key: `group:${group.id}`, kind: 'group', children });
    }
  }

  // Resources the backend added that aren't in the config yet: still show them.
  const leftovers = [...byResource.keys()].filter((r) => !used.has(r));
  if (leftovers.length) {
    groups.push({
      title: OTHER_GROUP_TITLE,
      key: 'group:other',
      kind: 'group',
      children: leftovers.map((r) => resourceNode(r, r)),
    });
  }

  return groups;
}

export const permissions: PermissionDto[] = [
  { id: 1, name: 'companies.view', description: 'Allows companies.view' },
  { id: 2, name: 'companies.create', description: 'Allows companies.create' },
  { id: 3, name: 'companies.update', description: 'Allows companies.update' },
  { id: 4, name: 'companies.delete', description: 'Allows companies.delete' },
  { id: 5, name: 'units.view', description: 'Allows units.view' },
  { id: 6, name: 'units.create', description: 'Allows units.create' },
  { id: 7, name: 'units.update', description: 'Allows units.update' },
  { id: 8, name: 'units.delete', description: 'Allows units.delete' },
  { id: 9, name: 'positions.view', description: 'Allows positions.view' },
  { id: 10, name: 'positions.create', description: 'Allows positions.create' },
  { id: 11, name: 'positions.update', description: 'Allows positions.update' },
  { id: 12, name: 'positions.delete', description: 'Allows positions.delete' },
  { id: 13, name: 'employees.view', description: 'Allows employees.view' },
  { id: 14, name: 'employees.create', description: 'Allows employees.create' },
  { id: 15, name: 'employees.update', description: 'Allows employees.update' },
  { id: 16, name: 'employees.delete', description: 'Allows employees.delete' },
  { id: 17, name: 'employee_relatives.view', description: 'Allows employee_relatives.view' },
  { id: 18, name: 'employee_relatives.create', description: 'Allows employee_relatives.create' },
  { id: 19, name: 'employee_relatives.update', description: 'Allows employee_relatives.update' },
  { id: 20, name: 'employee_relatives.delete', description: 'Allows employee_relatives.delete' },
  { id: 21, name: 'users.view', description: 'Allows users.view' },
  { id: 22, name: 'users.create', description: 'Allows users.create' },
  { id: 23, name: 'users.update', description: 'Allows users.update' },
  { id: 24, name: 'users.delete', description: 'Allows users.delete' },
  { id: 25, name: 'roles.view', description: 'Allows roles.view' },
  { id: 26, name: 'roles.create', description: 'Allows roles.create' },
  { id: 27, name: 'roles.update', description: 'Allows roles.update' },
  { id: 28, name: 'roles.delete', description: 'Allows roles.delete' },
  { id: 29, name: 'permissions.view', description: 'Allows permissions.view' },
  { id: 30, name: 'permissions.create', description: 'Allows permissions.create' },
  { id: 31, name: 'permissions.update', description: 'Allows permissions.update' },
  { id: 32, name: 'permissions.delete', description: 'Allows permissions.delete' },
  { id: 33, name: 'cities.view', description: 'Allows cities.view' },
  { id: 34, name: 'cities.create', description: 'Allows cities.create' },
  { id: 35, name: 'cities.update', description: 'Allows cities.update' },
  { id: 36, name: 'cities.delete', description: 'Allows cities.delete' },
  { id: 37, name: 'fields.view', description: 'Allows fields.view' },
  { id: 38, name: 'fields.create', description: 'Allows fields.create' },
  { id: 39, name: 'fields.update', description: 'Allows fields.update' },
  { id: 40, name: 'fields.delete', description: 'Allows fields.delete' },
  { id: 41, name: 'faqs.view', description: 'Allows faqs.view' },
  { id: 42, name: 'faqs.create', description: 'Allows faqs.create' },
  { id: 43, name: 'faqs.update', description: 'Allows faqs.update' },
  { id: 44, name: 'faqs.delete', description: 'Allows faqs.delete' },
  { id: 45, name: 'media.view', description: 'Allows media.view' },
  { id: 46, name: 'media.create', description: 'Allows media.create' },
  { id: 47, name: 'media.update', description: 'Allows media.update' },
  { id: 48, name: 'media.delete', description: 'Allows media.delete' },
  { id: 49, name: 'gyms.view', description: 'Allows gyms.view' },
  { id: 50, name: 'gyms.create', description: 'Allows gyms.create' },
  { id: 51, name: 'gyms.update', description: 'Allows gyms.update' },
  { id: 52, name: 'gyms.delete', description: 'Allows gyms.delete' },
  { id: 53, name: 'gym_programs.view', description: 'Allows gym_programs.view' },
  { id: 54, name: 'gym_programs.create', description: 'Allows gym_programs.create' },
  { id: 55, name: 'gym_programs.update', description: 'Allows gym_programs.update' },
  { id: 56, name: 'gym_programs.delete', description: 'Allows gym_programs.delete' },
  { id: 57, name: 'gym_reservations.view', description: 'Allows gym_reservations.view' },
  { id: 58, name: 'gym_reservations.create', description: 'Allows gym_reservations.create' },
  { id: 59, name: 'gym_reservations.update', description: 'Allows gym_reservations.update' },
  { id: 60, name: 'gym_reservations.delete', description: 'Allows gym_reservations.delete' },
  { id: 61, name: 'gym_reservations.cancel', description: 'Allows gym_reservations.cancel' },
  { id: 62, name: 'gym_checkins.view', description: 'Allows gym_checkins.view' },
  { id: 63, name: 'gym_checkins.create', description: 'Allows gym_checkins.create' },
  { id: 64, name: 'gym_checkins.update', description: 'Allows gym_checkins.update' },
  { id: 65, name: 'gym_checkins.delete', description: 'Allows gym_checkins.delete' },
  { id: 66, name: 'gym_reviews.view', description: 'Allows gym_reviews.view' },
  { id: 67, name: 'gym_reviews.create', description: 'Allows gym_reviews.create' },
  { id: 68, name: 'gym_reviews.update', description: 'Allows gym_reviews.update' },
  { id: 69, name: 'gym_reviews.delete', description: 'Allows gym_reviews.delete' },
  { id: 70, name: 'gym_suspensions.view', description: 'Allows gym_suspensions.view' },
  { id: 71, name: 'gym_suspensions.create', description: 'Allows gym_suspensions.create' },
  { id: 72, name: 'gym_suspensions.update', description: 'Allows gym_suspensions.update' },
  { id: 73, name: 'gym_suspensions.delete', description: 'Allows gym_suspensions.delete' },
  { id: 74, name: 'pools.view', description: 'Allows pools.view' },
  { id: 75, name: 'pools.create', description: 'Allows pools.create' },
  { id: 76, name: 'pools.update', description: 'Allows pools.update' },
  { id: 77, name: 'pools.delete', description: 'Allows pools.delete' },
  { id: 78, name: 'pool_programs.view', description: 'Allows pool_programs.view' },
  { id: 79, name: 'pool_programs.create', description: 'Allows pool_programs.create' },
  { id: 80, name: 'pool_programs.update', description: 'Allows pool_programs.update' },
  { id: 81, name: 'pool_programs.delete', description: 'Allows pool_programs.delete' },
  { id: 82, name: 'pool_reservations.view', description: 'Allows pool_reservations.view' },
  { id: 83, name: 'pool_reservations.create', description: 'Allows pool_reservations.create' },
  { id: 84, name: 'pool_reservations.update', description: 'Allows pool_reservations.update' },
  { id: 85, name: 'pool_reservations.delete', description: 'Allows pool_reservations.delete' },
  { id: 86, name: 'pool_reservations.cancel', description: 'Allows pool_reservations.cancel' },
  { id: 87, name: 'pool_checkins.view', description: 'Allows pool_checkins.view' },
  { id: 88, name: 'pool_checkins.create', description: 'Allows pool_checkins.create' },
  { id: 89, name: 'pool_checkins.update', description: 'Allows pool_checkins.update' },
  { id: 90, name: 'pool_checkins.delete', description: 'Allows pool_checkins.delete' },
  { id: 91, name: 'pool_reviews.view', description: 'Allows pool_reviews.view' },
  { id: 92, name: 'pool_reviews.create', description: 'Allows pool_reviews.create' },
  { id: 93, name: 'pool_reviews.update', description: 'Allows pool_reviews.update' },
  { id: 94, name: 'pool_reviews.delete', description: 'Allows pool_reviews.delete' },
  { id: 95, name: 'pool_suspensions.view', description: 'Allows pool_suspensions.view' },
  { id: 96, name: 'pool_suspensions.create', description: 'Allows pool_suspensions.create' },
  { id: 97, name: 'pool_suspensions.update', description: 'Allows pool_suspensions.update' },
  { id: 98, name: 'pool_suspensions.delete', description: 'Allows pool_suspensions.delete' },
  { id: 99, name: 'recreationals.view', description: 'Allows recreationals.view' },
  { id: 100, name: 'recreationals.create', description: 'Allows recreationals.create' },
  { id: 101, name: 'recreationals.update', description: 'Allows recreationals.update' },
  { id: 102, name: 'recreationals.delete', description: 'Allows recreationals.delete' },
  { id: 103, name: 'recreational_programs.view', description: 'Allows recreational_programs.view' },
  {
    id: 104,
    name: 'recreational_programs.create',
    description: 'Allows recreational_programs.create',
  },
  {
    id: 105,
    name: 'recreational_programs.update',
    description: 'Allows recreational_programs.update',
  },
  {
    id: 106,
    name: 'recreational_programs.delete',
    description: 'Allows recreational_programs.delete',
  },
  {
    id: 107,
    name: 'recreational_reservations.view',
    description: 'Allows recreational_reservations.view',
  },
  {
    id: 108,
    name: 'recreational_reservations.create',
    description: 'Allows recreational_reservations.create',
  },
  {
    id: 109,
    name: 'recreational_reservations.update',
    description: 'Allows recreational_reservations.update',
  },
  {
    id: 110,
    name: 'recreational_reservations.delete',
    description: 'Allows recreational_reservations.delete',
  },
  {
    id: 111,
    name: 'recreational_reservations.cancel',
    description: 'Allows recreational_reservations.cancel',
  },
  { id: 112, name: 'recreational_checkins.view', description: 'Allows recreational_checkins.view' },
  {
    id: 113,
    name: 'recreational_checkins.create',
    description: 'Allows recreational_checkins.create',
  },
  {
    id: 114,
    name: 'recreational_checkins.update',
    description: 'Allows recreational_checkins.update',
  },
  {
    id: 115,
    name: 'recreational_checkins.delete',
    description: 'Allows recreational_checkins.delete',
  },
  { id: 116, name: 'recreational_reviews.view', description: 'Allows recreational_reviews.view' },
  {
    id: 117,
    name: 'recreational_reviews.create',
    description: 'Allows recreational_reviews.create',
  },
  {
    id: 118,
    name: 'recreational_reviews.update',
    description: 'Allows recreational_reviews.update',
  },
  {
    id: 119,
    name: 'recreational_reviews.delete',
    description: 'Allows recreational_reviews.delete',
  },
  {
    id: 120,
    name: 'recreational_suspensions.view',
    description: 'Allows recreational_suspensions.view',
  },
  {
    id: 121,
    name: 'recreational_suspensions.create',
    description: 'Allows recreational_suspensions.create',
  },
  {
    id: 122,
    name: 'recreational_suspensions.update',
    description: 'Allows recreational_suspensions.update',
  },
  {
    id: 123,
    name: 'recreational_suspensions.delete',
    description: 'Allows recreational_suspensions.delete',
  },
  { id: 124, name: 'tours.view', description: 'Allows tours.view' },
  { id: 125, name: 'tours.create', description: 'Allows tours.create' },
  { id: 126, name: 'tours.update', description: 'Allows tours.update' },
  { id: 127, name: 'tours.delete', description: 'Allows tours.delete' },
  { id: 128, name: 'tour_programs.view', description: 'Allows tour_programs.view' },
  { id: 129, name: 'tour_programs.create', description: 'Allows tour_programs.create' },
  { id: 130, name: 'tour_programs.update', description: 'Allows tour_programs.update' },
  { id: 131, name: 'tour_programs.delete', description: 'Allows tour_programs.delete' },
  { id: 132, name: 'tour_reservations.view', description: 'Allows tour_reservations.view' },
  { id: 133, name: 'tour_reservations.create', description: 'Allows tour_reservations.create' },
  { id: 134, name: 'tour_reservations.update', description: 'Allows tour_reservations.update' },
  { id: 135, name: 'tour_reservations.delete', description: 'Allows tour_reservations.delete' },
  { id: 136, name: 'tour_reservations.cancel', description: 'Allows tour_reservations.cancel' },
  { id: 137, name: 'tour_checkins.view', description: 'Allows tour_checkins.view' },
  { id: 138, name: 'tour_checkins.create', description: 'Allows tour_checkins.create' },
  { id: 139, name: 'tour_checkins.update', description: 'Allows tour_checkins.update' },
  { id: 140, name: 'tour_checkins.delete', description: 'Allows tour_checkins.delete' },
  { id: 141, name: 'tour_reviews.view', description: 'Allows tour_reviews.view' },
  { id: 142, name: 'tour_reviews.create', description: 'Allows tour_reviews.create' },
  { id: 143, name: 'tour_reviews.update', description: 'Allows tour_reviews.update' },
  { id: 144, name: 'tour_reviews.delete', description: 'Allows tour_reviews.delete' },
  { id: 145, name: 'tour_suspensions.view', description: 'Allows tour_suspensions.view' },
  { id: 146, name: 'tour_suspensions.create', description: 'Allows tour_suspensions.create' },
  { id: 147, name: 'tour_suspensions.update', description: 'Allows tour_suspensions.update' },
  { id: 148, name: 'tour_suspensions.delete', description: 'Allows tour_suspensions.delete' },
  { id: 149, name: 'sport_classes.view', description: 'Allows sport_classes.view' },
  { id: 150, name: 'sport_classes.create', description: 'Allows sport_classes.create' },
  { id: 151, name: 'sport_classes.update', description: 'Allows sport_classes.update' },
  { id: 152, name: 'sport_classes.delete', description: 'Allows sport_classes.delete' },
  {
    id: 153,
    name: 'sport_class_registrations.view',
    description: 'Allows sport_class_registrations.view',
  },
  {
    id: 154,
    name: 'sport_class_registrations.create',
    description: 'Allows sport_class_registrations.create',
  },
  {
    id: 155,
    name: 'sport_class_registrations.update',
    description: 'Allows sport_class_registrations.update',
  },
  {
    id: 156,
    name: 'sport_class_registrations.delete',
    description: 'Allows sport_class_registrations.delete',
  },
  {
    id: 157,
    name: 'sport_class_registrations.cancel',
    description: 'Allows sport_class_registrations.cancel',
  },
  { id: 158, name: 'whitelists.view', description: 'Allows whitelists.view' },
  { id: 159, name: 'whitelists.create', description: 'Allows whitelists.create' },
  { id: 160, name: 'whitelists.update', description: 'Allows whitelists.update' },
  { id: 161, name: 'whitelists.delete', description: 'Allows whitelists.delete' },
  { id: 162, name: 'notifications.view', description: 'Allows notifications.view' },
  { id: 163, name: 'notifications.create', description: 'Allows notifications.create' },
  { id: 164, name: 'notifications.update', description: 'Allows notifications.update' },
  { id: 165, name: 'notifications.delete', description: 'Allows notifications.delete' },
  { id: 166, name: 'sms.view', description: 'Allows sms.view' },
  { id: 167, name: 'sms.create', description: 'Allows sms.create' },
  { id: 168, name: 'logs.view', description: 'Allows logs.view' },
  { id: 169, name: 'logs.create', description: 'Allows logs.create' },
  { id: 170, name: 'tickets.view', description: 'Allows tickets.view' },
  { id: 171, name: 'tickets.create', description: 'Allows tickets.create' },
  { id: 172, name: 'tickets.update', description: 'Allows tickets.update' },
  { id: 173, name: 'tickets.delete', description: 'Allows tickets.delete' },
  { id: 174, name: 'reports.view', description: 'Allows reports.view' },
  { id: 175, name: 'reports.create', description: 'Allows reports.create' },
  { id: 176, name: 'reports.update', description: 'Allows reports.update' },
  { id: 177, name: 'reports.delete', description: 'Allows reports.delete' },
  { id: 178, name: 'settings.view', description: 'Allows settings.view' },
  { id: 179, name: 'settings.create', description: 'Allows settings.create' },
  { id: 180, name: 'settings.update', description: 'Allows settings.update' },
  { id: 181, name: 'settings.delete', description: 'Allows settings.delete' },
];
