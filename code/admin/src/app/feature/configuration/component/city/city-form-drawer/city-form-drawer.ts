import { Component, inject, input, model, output } from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';
import { ModeType } from '../../../../../core/model/crud-mode';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { CITY_FORM_ID } from '../../../model/city.const';
import { CityFormValue } from '../../../model/city.model';
import { CityService } from '../../../service/city';
import { CityForm } from '../city-form/city-form';
import { originalDrawerSave } from '../../../service/original-drawer-save';

@Component({
  imports: [IconComponent, NzDrawerModule, NzButtonComponent, CityForm],
  selector: 'app-city-form-drawer',
  templateUrl: './city-form-drawer.html',
})
export class CityFormDrawer {
  readonly open = model(false);
  readonly mode = input<ModeType>();
  readonly loading = input(false);
  readonly initialValue = input<CityFormValue>();
  readonly save = originalDrawerSave();

  protected readonly formId = CITY_FORM_ID;
  readonly upsert = output();

  private readonly messageService = inject(NzMessageService);
  private readonly cityService = inject(CityService);

  onUpsert(data: CityFormValue): void {
    if (this.loading()) return;
    const create = this.mode() === ModeType.Create;
    this.save.run(() => create ? this.cityService.create(data) : this.cityService.update(this.initialValue()!.id!, data), `cities.${create ? 'create' : 'update'}`, () => {
      this.messageService.success(create ? 'شهر باموفقیت ایجاد شد.' : 'شهر باموفقیت ویرایش شد.');
      this.open.set(false); this.upsert.emit();
    });
  }
}
