import { Component, inject, input, model, output } from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzMessageService } from 'ng-zorro-antd/message';
import { ModeType } from '../../../../../core/model/crud-mode';
import { SelectOption } from '../../../../../core/model/select-option';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { COMPANY_FORM_ID } from '../../../model/company.const';
import { CompanyView, CompanyFormValue } from '../../../model/company.model';
import { CompanyService } from '../../../service/company';
import { CompanyForm } from '../company-form/company-form';
import { originalDrawerSave } from '../../../service/original-drawer-save';

@Component({
  imports: [IconComponent, NzDrawerModule, CompanyForm, NzButtonComponent],
  selector: 'app-company-form-drawer',
  templateUrl: './company-form-drawer.html',
})
export class CompanyFormDrawer {
  readonly open = model(false);
  readonly mode = input<ModeType>();
  readonly storeId = input<string>();
  readonly loading = input(false);
  readonly initialValue = input<CompanyFormValue>();
  readonly personOptions = input<SelectOption[]>([]);
  readonly save = originalDrawerSave();

  readonly upsert = output<CompanyView>();

  private readonly companyService = inject(CompanyService);
  private readonly messageService = inject(NzMessageService);

  protected readonly formId = COMPANY_FORM_ID;

  onUpsert(data: CompanyFormValue): void {
    if (this.loading()) return;
    const create = this.mode() === ModeType.Create;
    this.save.run(() => create ? this.companyService.create(data) : this.companyService.update(this.initialValue()!.id!, data), `companies.${create ? 'create' : 'update'}`, ({ data: company }) => {
      this.messageService.success(create ? 'شرکت باموفقیت ایجاد شد.' : 'شرکت باموفقیت ویرایش شد.');
      this.open.set(false); this.upsert.emit(company);
    });
  }
}
