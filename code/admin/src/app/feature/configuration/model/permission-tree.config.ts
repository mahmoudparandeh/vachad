import { NzTreeNodeOptions } from 'ng-zorro-antd/tree';
import { PermissionView } from './role.model';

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
  upload: { title: 'بارگذاری', kind: 'custom', order: 5 },
  restore: { title: 'بازیابی', kind: 'custom', order: 6 },
  'change-status': { title: 'تغییر وضعیت', kind: 'custom', order: 7 },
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
      personnel: 'پرسنل',
      'personnel-companions': 'همراهان پرسنل',
      persons: 'هویت اشخاص',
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
      files: 'فایل‌ها',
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
  name: string;
}

/** Builds group -> resource -> actions from the flat API list. */
export function buildTree(permissions: PermissionView[]): NzTreeNodeOptions[] {
  // resource -> its actions (with permission ids)
  const byResource = new Map<string, ActionItem[]>();
  for (const p of permissions) {
    const [resource, action] = (p.slug ?? p.name).split('.');
    if (!resource || !action) continue;
    const list = byResource.get(resource) ?? [];
    list.push({ action, id: p.id, name: p.name });
    byResource.set(resource, list);
  }

  const resourceNode = (resource: string, title: string): NzTreeNodeOptions => {
    const children: NzTreeNodeOptions[] = (byResource.get(resource) ?? [])
      .map((item) => ({
        item,
        def: ACTIONS[item.action] ?? { title: 'دسترسی', kind: 'custom', order: 99 },
      }))
      .sort((a, b) => a.def.order - b.def.order)
      .map(({ item, def }) => ({
        title: /[\u0600-\u06ff]/.test(item.name) && !/[a-z]/i.test(item.name) ? item.name : def.title,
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
      children: leftovers.map((r) => resourceNode(r, 'سایر دسترسی‌ها')),
    });
  }

  return groups;
}

