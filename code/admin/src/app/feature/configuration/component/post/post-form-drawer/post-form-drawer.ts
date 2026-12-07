import { Component, inject, input, model, output } from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';
import { ModeType } from '../../../../../core/model/crud-mode';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { POST_FORM_ID } from '../../../model/post.const';
import { PostFormValue } from '../../../model/post.model';
import { PostService } from '../../../service/post';
import { PostForm } from '../post-form/post-form';
import { originalDrawerSave } from '../../../service/original-drawer-save';

@Component({
  imports: [IconComponent, NzDrawerModule, NzButtonComponent, PostForm],
  selector: 'app-post-form-drawer',
  templateUrl: './post-form-drawer.html',
})
export class PostFormDrawer {
  readonly open = model(false);
  readonly mode = input<ModeType>();
  readonly loading = input(false);
  readonly initialValue = input<PostFormValue>();
  readonly save = originalDrawerSave();

  protected readonly formId = POST_FORM_ID;

  readonly upsert = output();

  private readonly messageService = inject(NzMessageService);
  private readonly postService = inject(PostService);

  onUpsert(data: PostFormValue): void {
    if (this.loading()) return;
    const create = this.mode() === ModeType.Create;
    this.save.run(() => create ? this.postService.create(data) : this.postService.update(this.initialValue()!.id!, data), `positions.${create ? 'create' : 'update'}`, () => {
      this.messageService.success(create ? 'سمت باموفقیت ایجاد شد.' : 'سمت باموفقیت ویرایش شد.');
      this.open.set(false); this.upsert.emit();
    });
  }
}
