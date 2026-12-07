import { Component, inject, input, model, output } from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';
import { ModeType } from '../../../../../core/model/crud-mode';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { UNIT_FORM_ID } from '../../../model/unit.const';
import { UnitFormValue } from '../../../model/unit.model';
import { UnitService } from '../../../service/unit';
import { UnitForm } from '../unit-form/unit-form';
import { originalDrawerSave } from '../../../service/original-drawer-save';

@Component({
  imports: [IconComponent, NzDrawerModule, NzButtonComponent, UnitForm],
  selector: 'app-unit-form-drawer',
  templateUrl: './unit-form-drawer.html',
})
export class UnitFormDrawer {
  readonly open = model(false);
  readonly mode = input<ModeType>();
  readonly loading = input(false);
  readonly initialValue = input<UnitFormValue>();
  readonly save = originalDrawerSave();

  protected readonly formId = UNIT_FORM_ID;

  readonly upsert = output();

  private readonly messageService = inject(NzMessageService);
  private readonly unitService = inject(UnitService);

  onUpsert(data: UnitFormValue): void {
    if (this.loading()) return;
    const create = this.mode() === ModeType.Create;
    this.save.run(() => create ? this.unitService.create(data) : this.unitService.update(this.initialValue()!.id!, data), `units.${create ? 'create' : 'update'}`, () => {
      this.messageService.success(create ? 'واحد باموفقیت ایجاد شد.' : 'واحد باموفقیت ویرایش شد.');
      this.open.set(false); this.upsert.emit();
    });
  }
}
