import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { disabled, form, FormField, maxLength, minLength, required, submit, validate } from '@angular/forms/signals';
import { SessionService } from '../../../../../core/service/session.service';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchComponent } from 'ng-zorro-antd/switch';
import { firstError } from '../../../../../core/util/form.helper';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { EMPTY_VALUE, ROLE_FORM_ID } from '../../../model/role.const';
import { RoleStatus } from '../../../model/role.enum';
import { RoleFormValue } from '../../../model/role.model';
import { PermissionsTree } from '../permissions-tree/permissions-tree';

@Component({
  imports: [
    NzFormModule,
    NzInputModule,
    NzSelectModule,
    NzSwitchComponent,
    FormField,
    NzDropdownModule,
    IconComponent,
    PermissionsTree,
  ],
  selector: 'app-role-form',
  templateUrl: './role-form.html',
})
export class RoleForm {
  readonly formId = input(ROLE_FORM_ID);
  readonly initialValue = input<RoleFormValue>();

  readonly submitted = output<RoleFormValue>();

  protected readonly statusOptions = [
    { label: 'فعال', value: RoleStatus.Active },
    { label: 'غیرفعال', value: RoleStatus.Deactive },
  ];

  protected readonly firstError = firstError;
  protected readonly supportsRolePolicies = false;
  private readonly session = inject(SessionService);
  protected readonly canAssign = computed(() => this.session.hasPermission('permissions.assign') && this.session.hasPermission('permissions.read'));
  /** Resets automatically whenever initialValue changes. */
  protected readonly model = linkedSignal(() => ({ ...EMPTY_VALUE, ...this.initialValue(), slug: this.initialValue()?.slug ?? '', description: this.initialValue()?.description ?? '' }));

  protected readonly form = form(this.model, (path) => {
    required(path.name, { message: 'نام نقش الزامی است' });
    minLength(path.name, 2, { message: 'نام نقش باید حداقل ۲ کاراکتر باشد' });
    maxLength(path.name, 80, { message: 'نام نقش حداکثر ۸۰ نویسه است' });
    required(path.slug, { message: 'نامک نقش الزامی است' });
    minLength(path.slug, 2, { message: 'نامک حداقل ۲ نویسه است' });
    maxLength(path.slug, 80, { message: 'نامک حداکثر ۸۰ نویسه است' });
    validate(path.slug, ({ value }) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value()) ? undefined : { kind: 'slug', message: 'از حروف کوچک انگلیسی، عدد و خط تیره استفاده کنید.' });
    disabled(path.slug, () => !!this.initialValue()?.isSystem);
    required(path.status, { message: 'وضعیت الزامی است' });
    required(path.name, { message: 'نام نقش الزامی است' });
  });

  protected onSubmit(event: Event): void {
    event.preventDefault();
    submit(this.form, async () => {
      this.submitted.emit({ ...this.model(), name: this.model().name.trim(), slug: this.model().slug.trim() });
    });
  }
}
