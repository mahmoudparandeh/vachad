import { Pipe, PipeTransform } from '@angular/core';
import { ACTION_LABELS, RESOURCE_LABELS } from '../model/role.const';
import { RoleStatus } from '../model/role.enum';

@Pipe({
  name: 'roleStatus',
})
export class RoleStatusPipe implements PipeTransform {
  transform(value: RoleStatus | undefined): string {
    switch (value) {
      case RoleStatus.Active: {
        return 'فعال';
      }
      case RoleStatus.Deactive: {
        return 'غیر فعال';
      }
      case RoleStatus.Deleted: {
        return 'حذف شده';
      }
      default: return '—';
    }
  }
}

@Pipe({
  name: 'roleStatusColor',
})
export class RoleStatusColorPipe implements PipeTransform {
  transform(value: RoleStatus | undefined): string {
    switch (value) {
      case RoleStatus.Active: {
        return 'text-success';
      }
      case RoleStatus.Deactive: {
        return 'text-danger';
      }
      case RoleStatus.Deleted: {
        return 'text-oslo-gray';
      }
      default: return '';
    }
  }
}

// "gyms_reviews" / "gymsReviews" / "GymsReviews" all compare equal
const normalize = (s: string) => s.replace(/_/g, '').toLowerCase();

const NORMALIZED_RESOURCES = new Map(
  Object.entries(RESOURCE_LABELS).map(([key, label]) => [normalize(key), label]),
);

/**
 * Usage:
 *   {{ 'gymsReviews.create' | permissionName }}   -> ایجاد نظرات باشگاه
 *   {{ permission | permissionName }}             -> accepts { name } objects too
 *
 * Prefer the canonical Persian API name. Legacy slug-only values use Persian
 * mappings; future resources/actions must never expose raw English labels.
 */
@Pipe({ name: 'permissionName' })
export class PermissionNamePipe implements PipeTransform {
  transform(value: string | { name: string; slug?: string } | null | undefined): string {
    const name = typeof value === 'string' ? value : value?.name;
    if (!name) return '';

    if (/[\u0600-\u06ff]/.test(name) && !/[a-z]/i.test(name)) return name;
    const slug = typeof value === 'string' ? value : value?.slug ?? name;
    const [resource, action] = slug.split('.');
    if (!action) return 'دسترسی';

    const resourceLabel =
      RESOURCE_LABELS[resource] ?? NORMALIZED_RESOURCES.get(normalize(resource)) ?? 'سایر بخش‌ها';
    const actionLabel = ACTION_LABELS[action] ?? 'دسترسی';

    return `${actionLabel} ${resourceLabel}`;
  }
}
