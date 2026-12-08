import { Component, input, model } from '@angular/core';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { PersianDatePipe } from '../../../../../pattern/date/persian-date-pipe';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { PositionView } from '../../../model/post.model';
import { PostStatusColorPipe, PostStatusPipe } from '../../../pipe/post-pipes';

@Component({
  imports: [
    NzDrawerModule,
    IconComponent,
    NzDividerModule,
    PersianDatePipe,
    PostStatusPipe,
    PostStatusColorPipe,
  ],
  selector: 'app-post-info-drawer',
  templateUrl: './post-info-drawer.html',
})
export class PostInfoDrawer {
  readonly open = model(false);
  readonly post = input<PositionView>();
}
