import { Component, input, model } from '@angular/core';
import { NzDividerComponent } from 'ng-zorro-antd/divider';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { PersianDatePipe } from '../../../../../core/pipe/persian-date-pipe';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { RelatedPersonnelDto } from '../../../model/related-personnel.model';
import {
  OrgStatusColorPipe,
  OrgStatusPipe,
  PersonnelRelationPipe,
  PersonnelStatusColorPipe,
  PersonnelStatusPipe,
} from '../../../pipe/personnel-pipes';

@Component({
  imports: [
    NzDrawerModule,
    NzDividerComponent,
    IconComponent,
    PersianDatePipe,
    OrgStatusPipe,
    OrgStatusColorPipe,
    PersonnelStatusPipe,
    PersonnelStatusColorPipe,
    PersonnelRelationPipe,
  ],
  selector: 'app-relation-info-drawer',
  templateUrl: './relation-info-drawer.html',
})
export class RelationInfoDrawer {
  readonly open = model(false);
  readonly relation = input<RelatedPersonnelDto>();
}
