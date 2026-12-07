import { Pipe, PipeTransform } from '@angular/core';
import { CityStatus } from '../model/city.enum';

@Pipe({
  name: 'cityStatus',
})
export class CityStatusPipe implements PipeTransform {
  transform(value: CityStatus): string {
    switch (value) {
      case CityStatus.Active: {
        return 'فعال';
      }
      case CityStatus.Deactive: {
        return 'غیر فعال';
      }
      case CityStatus.Deleted: {
        return 'حذف شده';
      }
    }
  }
}

@Pipe({
  name: 'cityStatusColor',
})
export class CityStatusColorPipe implements PipeTransform {
  transform(value: CityStatus): string {
    switch (value) {
      case CityStatus.Active: {
        return 'text-success';
      }
      case CityStatus.Deactive: {
        return 'text-danger';
      }
      case CityStatus.Deleted: {
        return 'text-oslo-gray';
      }
    }
  }
}
