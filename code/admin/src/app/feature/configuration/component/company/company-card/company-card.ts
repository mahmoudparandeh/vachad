import { NgClass } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { Action } from '../../../../../core/model/action';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { IconName } from '../../../../../ui/icon/icon.types';
import { CompanyActionEvent, CompanyView } from '../../../model/company.model';
import { CompanyStatusIconColorPipe, CompanyStatusPipe } from '../../../pipe/company-pipes';

@Component({
  imports: [
    IconComponent,
    NzDropdownModule,
    NzMenuModule,
    NzAvatarModule,
    CompanyStatusPipe,
    CompanyStatusIconColorPipe,
    NgClass,
    NzCheckboxModule,
  ],
  selector: 'app-company-card',
  templateUrl: './company-card.html',
})
export class CompanyCard {
  readonly selected = input(false);
  readonly selectedChange = output<boolean>();
  readonly company = input.required<CompanyView>();
  readonly actionSelected = output<CompanyActionEvent>();

  protected readonly actions = [
    { key: 'view' as Action, label: 'مشاهده جزئیات', icon: 'eye' as IconName },
    { key: 'edit' as Action, label: 'ویرایش', icon: 'edit' as IconName },
    { key: 'delete' as Action, label: 'حذف', icon: 'delete' as IconName },
  ];
}
