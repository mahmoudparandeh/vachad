import { Component, input, model } from '@angular/core';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { PersianDatePipe } from '../../../../../core/pipe/persian-date-pipe';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { PostDto } from '../../../model/post.model';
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
  readonly post = input<PostDto>();
}
