import { Pipe, PipeTransform } from '@angular/core';
import { differenceInDays } from 'date-fns';

@Pipe({
  name: 'dateDiff',
})
export class DateDiffPipe implements PipeTransform {
  transform(startDate: Date | string, endDate: Date | string): number {
    if (!startDate || !endDate) return 0;
    return differenceInDays(new Date(endDate), new Date(startDate));
  }
}
