import { Pipe, PipeTransform } from '@angular/core';
import { UnitStatus } from '../model/unit.enum';

@Pipe({
  name: 'unitStatus',
})
export class UnitStatusPipe implements PipeTransform {
  transform(value: UnitStatus): string {
    switch (value) {
      case UnitStatus.Active: {
        return 'فعال';
      }
      case UnitStatus.Deactive: {
        return 'غیر فعال';
      }
      case UnitStatus.Deleted: {
        return 'حذف شده';
      }
    }
  }
}

@Pipe({
  name: 'unitStatusColor',
})
export class UnitStatusColorPipe implements PipeTransform {
  transform(value: UnitStatus): string {
    switch (value) {
      case UnitStatus.Active: {
        return 'text-success';
      }
      case UnitStatus.Deactive: {
        return 'text-danger';
      }
      case UnitStatus.Deleted: {
        return 'text-oslo-gray';
      }
    }
  }
}
