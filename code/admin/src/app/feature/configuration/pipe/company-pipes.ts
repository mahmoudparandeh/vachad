import { Pipe, PipeTransform } from '@angular/core';
import { CompanyStatus } from '../model/company.enum';

@Pipe({
  name: 'companyStatus',
})
export class CompanyStatusPipe implements PipeTransform {
  transform(value: CompanyStatus): string {
    switch (value) {
      case CompanyStatus.Active: {
        return 'فعال';
      }
      case CompanyStatus.Deactive: {
        return 'غیرفعال';
      }
      case CompanyStatus.Deleted: {
        return 'حذف شده';
      }
    }
  }
}

@Pipe({
  name: 'companyStatusIconColor',
})
export class CompanyStatusIconColorPipe implements PipeTransform {
  transform(value: CompanyStatus): string {
    switch (value) {
      case CompanyStatus.Active: {
        return 'text-success';
      }
      case CompanyStatus.Deactive: {
        return 'text-danger';
      }
      case CompanyStatus.Deleted: {
        return 'text-oslo-gray';
      }
    }
  }
}
