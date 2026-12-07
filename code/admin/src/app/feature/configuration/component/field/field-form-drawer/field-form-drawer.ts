import { Component, inject, input, model, output } from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';
import { ModeType } from '../../../../../core/model/crud-mode';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { FIELD_FORM_ID } from '../../../model/field.const';
import { FieldFormValue } from '../../../model/field.model';
import { FieldService } from '../../../service/field';
import { FieldForm } from '../field-form/field-form';
import { originalDrawerSave } from '../../../service/original-drawer-save';

@Component({
  imports: [IconComponent, NzDrawerModule, NzButtonComponent, FieldForm],
  selector: 'app-field-form-drawer',
  templateUrl: './field-form-drawer.html',
})
export class FieldFormDrawer {
  readonly open = model(false);
  readonly mode = input<ModeType>();
  readonly loading = input(false);
  readonly initialValue = input<FieldFormValue>();
  readonly save = originalDrawerSave();

  protected readonly formId = FIELD_FORM_ID;

  readonly upsert = output();

  private readonly messageService = inject(NzMessageService);
  private readonly fieldService = inject(FieldService);

  onUpsert(data: FieldFormValue): void {
    if (this.loading()) return;
    const create = this.mode() === ModeType.Create;
    this.save.run(() => create ? this.fieldService.create(data) : this.fieldService.update(this.initialValue()!.id!, data), `fields.${create ? 'create' : 'update'}`, () => {
      this.messageService.success(create ? 'رشته باموفقیت ایجاد شد.' : 'رشته باموفقیت ویرایش شد.');
      this.open.set(false); this.upsert.emit();
    });
  }
}
