import { Pipe, PipeTransform } from '@angular/core';
import { FieldStatus } from '../model/field.enum';

@Pipe({
  name: 'fieldStatus',
})
export class FieldStatusPipe implements PipeTransform {
  transform(value: FieldStatus): string {
    switch (value) {
      case FieldStatus.Active: {
        return 'فعال';
      }
      case FieldStatus.Deactive: {
        return 'غیر فعال';
      }
      case FieldStatus.Deleted: {
        return 'حذف شده';
      }
    }
  }
}

@Pipe({
  name: 'fieldStatusColor',
})
export class FieldStatusColorPipe implements PipeTransform {
  transform(value: FieldStatus): string {
    switch (value) {
      case FieldStatus.Active: {
        return 'text-success';
      }
      case FieldStatus.Deactive: {
        return 'text-danger';
      }
      case FieldStatus.Deleted: {
        return 'text-oslo-gray';
      }
    }
  }
}
