import { Component, input, model } from '@angular/core';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { PersianDatePipe } from '../../../../../pattern/date/persian-date-pipe';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { CompanyView } from '../../../model/company.model';
import { CompanyStatusIconColorPipe, CompanyStatusPipe } from '../../../pipe/company-pipes';

@Component({
  imports: [
    NzDrawerModule,
    CompanyStatusPipe,
    CompanyStatusIconColorPipe,
    IconComponent,
    NzDividerModule,
    PersianDatePipe,
  ],
  selector: 'app-company-info-drawer',
  templateUrl: './company-info-drawer.html',
})
export class CompanyInfoDrawer {
  readonly open = model(false);
  readonly company = input<CompanyView>();
}
