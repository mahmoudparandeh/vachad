import { Pipe, PipeTransform } from '@angular/core';
import type { OrganizationStatus, PersonnelStatus } from '../model/personnel-status';

const statusLabels: Record<PersonnelStatus, string> = {
  UNDER_REVIEW: 'در انتظار بررسی',
  APPROVED: 'تایید شده',
  REJECTED: 'رد شده',
};

const statusColors: Record<PersonnelStatus, string> = {
  UNDER_REVIEW: 'text-warning',
  APPROVED: 'text-success',
  REJECTED: 'text-danger',
};

@Pipe({ name: 'personnelStatus' })
export class PersonnelStatusPipe implements PipeTransform {
  transform(value: PersonnelStatus | null): string {
    return value ? statusLabels[value] : 'نامشخص';
  }
}

@Pipe({ name: 'personnelStatusColor' })
export class PersonnelStatusColorPipe implements PipeTransform {
  transform(value: PersonnelStatus | null): string {
    return value ? statusColors[value] : 'text-oslo-gray';
  }
}

@Pipe({ name: 'orgStatus' })
export class OrgStatusPipe implements PipeTransform {
  transform(value: OrganizationStatus | null): string {
    return value ? statusLabels[value] : 'نامشخص';
  }
}

@Pipe({ name: 'orgStatusColor' })
export class OrgStatusColorPipe implements PipeTransform {
  transform(value: OrganizationStatus | null): string {
    return value ? statusColors[value] : 'text-oslo-gray';
  }
}

@Pipe({ name: 'personnelRelation' })
export class PersonnelRelationPipe implements PipeTransform {
  transform(value: 'child' | 'father' | 'mother' | 'spouse'): string {
    switch (value) {
      case 'child':
        return 'فرزند';
      case 'father':
        return 'پدر';
      case 'mother':
        return 'مادر';
      case 'spouse':
        return 'همسر';
      default:
        return 'نا مشخص';
    }
  }
}
