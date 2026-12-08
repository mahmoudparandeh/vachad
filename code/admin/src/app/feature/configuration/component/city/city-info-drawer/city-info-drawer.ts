import { Component, input, model } from '@angular/core';
import { NzDividerComponent } from 'ng-zorro-antd/divider';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { PersianDatePipe } from '../../../../../pattern/date/persian-date-pipe';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { CityView } from '../../../model/city.model';
import { CityStatusColorPipe, CityStatusPipe } from '../../../pipe/city-pipes';

@Component({
  imports: [
    NzDrawerModule,
    NzDividerComponent,
    CityStatusColorPipe,
    CityStatusPipe,
    IconComponent,
    PersianDatePipe,
  ],
  selector: 'app-city-info-drawer',
  templateUrl: './city-info-drawer.html',
})
export class CityInfoDrawer {
  readonly open = model(false);
  readonly city = input<CityView | null>();

  protected readonly facilities = [
    { key: 'hasGym', label: 'باشگاه' },
    { key: 'hasPool', label: 'استخر' },
    { key: 'hasRecreational', label: 'تفریحی' },
    { key: 'hasSportClass', label: 'کلاس ورزشی' },
    { key: 'hasTour', label: 'تور' },
  ] as const;
}
