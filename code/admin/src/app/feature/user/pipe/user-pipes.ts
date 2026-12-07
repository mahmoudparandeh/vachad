import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'userStatus' })
export class UserStatusPipe implements PipeTransform {
  transform(value: boolean | number): string {
    switch (Boolean(value)) {
      case true:
        return 'فعال';
      case false:
        return 'غیرفعال';
      default:
        return 'نامشخص';
    }
  }
}

@Pipe({ name: 'userStatusColor' })
export class UserStatusColorPipe implements PipeTransform {
  transform(value: boolean | number): string {
    switch (Boolean(value)) {
      case true:
        return 'text-success';
      case false:
        return 'text-danger';
      default:
        return 'text-oslo-gray';
    }
  }
}
