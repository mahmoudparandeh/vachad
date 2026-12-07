import { Component, inject, input, model, output } from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';
import { ModeType } from '../../../../../core/model/crud-mode';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { ROLE_FORM_ID } from '../../../model/role.const';
import { RoleFormValue } from '../../../model/role.model';
import { RoleService } from '../../../service/role';
import { RoleForm } from '../role-form/role-form';
import { originalDrawerSave } from '../../../service/original-drawer-save';

@Component({
  imports: [IconComponent, NzDrawerModule, NzButtonComponent, RoleForm],
  selector: 'app-role-form-drawer',
  templateUrl: './role-form-drawer.html',
})
export class RoleFormDrawer {
  readonly open = model(false);
  readonly mode = input<ModeType>();
  readonly loading = input(false);
  readonly initialValue = input<RoleFormValue>();
  readonly save = originalDrawerSave();

  protected readonly formId = ROLE_FORM_ID;

  readonly upsert = output();

  private readonly messageService = inject(NzMessageService);
  private readonly roleService = inject(RoleService);

  onUpsert(data: RoleFormValue): void {
    if (this.loading()) return;
    const create = this.mode() === ModeType.Create;
    this.save.run(() => create ? this.roleService.create(data) : this.roleService.update(this.initialValue()!.id!, data), `roles.${create ? 'create' : 'update'}`, () => {
      this.messageService.success(create ? 'نقش باموفقیت ایجاد شد.' : 'نقش باموفقیت ویرایش شد.');
      this.open.set(false); this.upsert.emit();
    });
  }
}
