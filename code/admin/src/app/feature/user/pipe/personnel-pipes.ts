import { Pipe, PipeTransform } from '@angular/core';
import { OrganizationStatus, PersonnelStatus } from '../model/personnel.enum';

@Pipe({ name: 'personnelStatus' })
export class PersonnelStatusPipe implements PipeTransform {
  transform(value: PersonnelStatus): string {
    switch (value) {
      case PersonnelStatus.Approved:
        return 'تایید شده';
      case PersonnelStatus.Deleted:
        return 'حذف شده';
      case PersonnelStatus.Rejected:
        return 'رد شده';
      case PersonnelStatus.UnderReview:
        return 'در انتظار بررسی';
      default:
        return 'نامشخص';
    }
  }
}

@Pipe({ name: 'personnelStatusColor' })
export class PersonnelStatusColorPipe implements PipeTransform {
  transform(value: PersonnelStatus): string {
    switch (value) {
      case PersonnelStatus.Approved:
        return 'text-success';
      case PersonnelStatus.Deleted:
        return 'text-danger';
      case PersonnelStatus.Rejected:
        return 'text-danger';
      case PersonnelStatus.UnderReview:
        return 'text-warning';
      default:
        return 'text-oslo-gray';
    }
  }
}

@Pipe({ name: 'orgStatus' })
export class OrgStatusPipe implements PipeTransform {
  transform(value: OrganizationStatus): string {
    switch (value) {
      case OrganizationStatus.Approved:
        return 'تایید شده';
      case OrganizationStatus.Rejected:
        return 'رد شده';
      case OrganizationStatus.UnderReview:
        return 'در انتظار بررسی';
      default:
        return 'نامشخص';
    }
  }
}

@Pipe({ name: 'orgStatusColor' })
export class OrgStatusColorPipe implements PipeTransform {
  transform(value: OrganizationStatus): string {
    switch (value) {
      case OrganizationStatus.Approved:
        return 'text-success';
      case OrganizationStatus.Rejected:
        return 'text-danger';
      case OrganizationStatus.UnderReview:
        return 'text-warning';
      default:
        return 'text-oslo-gray';
    }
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
