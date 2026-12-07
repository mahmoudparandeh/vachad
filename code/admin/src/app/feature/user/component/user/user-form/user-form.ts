import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import {
  disabled,
  form,
  FormField,
  maxLength,
  minLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { environment } from '../../../../../../environments/environment';
import { SelectOption } from '../../../../../core/model/select-option';
import { ConfigStore } from '../../../../../core/store/config.store';
import {
  isValidMobile,
  isValidNationalId,
  toEnglishDigits,
} from '../../../../../core/util/auth.helper';
import { firstError } from '../../../../../core/util/form.helper';
import { UploadFileComponent } from '../../../../../ui/upload-file/upload-file.component';
import { EMPTY_VALUE } from '../../../model/user.const';
import { UserFormValue } from '../../../model/user.model';

@Component({
  selector: 'app-user-form',
  imports: [
    FormField,
    NgTemplateOutlet,
    NzFormModule,
    NzInputModule,
    NzSelectModule,
    NzSwitchModule,
    NzTabsModule,
    UploadFileComponent,
  ],
  templateUrl: './user-form.html',
})
export class UserForm {
  readonly formId = input('user-form');
  readonly withSettingsTabs = input(false);
  protected readonly selectedTabIndex = signal(0);
  readonly initialValue = input<UserFormValue>();
  readonly loading = input(false);

  readonly submissionError = input('');
  readonly submitted = output<UserFormValue>();

  private readonly profileUpload = viewChild(UploadFileComponent);
  private readonly rolesSelect = viewChild('rolesSelect', { read: ElementRef<HTMLElement> });
  readonly uploading = computed(() => this.profileUpload()?.uploading() ?? false);

  protected readonly adminDownloadUrl = environment.adminDownloadUrl;
  private readonly configStore = inject(ConfigStore);
  private readonly roles = this.configStore.siteRoles;
  protected readonly roleOptions = computed(() =>
    this.roles()?.map((role) => ({ label: role.name, value: role.id })),
  );

  protected readonly firstError = firstError;
  protected readonly statusOptions: SelectOption<Boolean>[] = [
    { label: 'فعال', value: true },
    { label: 'غیرفعال', value: false },
  ];
  protected readonly model = linkedSignal<UserFormValue>(() => {
    const initial = this.initialValue() ?? EMPTY_VALUE;
    return { ...initial, roleIds: [...initial.roleIds] };
  });
  protected readonly form = form(this.model, (path) => {
    disabled(path, () => this.loading());
    required(path.name, { message: 'نام الزامی است' });
    validate(path.name, ({ value }) =>
      !value() || value().trim() ? undefined : { kind: 'whitespace', message: 'نام الزامی است' },
    );
    maxLength(path.name, 255, { message: 'نام باید حداکثر ۲۵۵ کاراکتر باشد' });
    required(path.lastName, { message: 'نام خانوادگی الزامی است' });
    validate(path.lastName, ({ value }) =>
      !value() || value().trim()
        ? undefined
        : { kind: 'whitespace', message: 'نام خانوادگی الزامی است' },
    );
    maxLength(path.lastName, 255, { message: 'نام خانوادگی باید حداکثر ۲۵۵ کاراکتر باشد' });
    required(path.mobileNumber, { message: 'شماره موبایل الزامی است' });
    validate(path.mobileNumber, ({ value }) =>
      !value() || isValidMobile(value())
        ? undefined
        : { kind: 'mobile', message: 'شماره موبایل معتبر نیست' },
    );
    maxLength(path.mobileNumber, 11, { message: 'شماره موبایل باید ۱۱ رقم باشد' });
    validate(path.nationalId, ({ value }) => {
      if (!value()) {
        return this.initialValue()?.id
          ? undefined
          : { kind: 'required', message: 'کد ملی الزامی است' };
      }
      return isValidNationalId(value())
        ? undefined
        : { kind: 'nationalId', message: 'کد ملی معتبر نیست' };
    });
    maxLength(path.nationalId, 10, { message: 'کد ملی باید ۱۰ رقم باشد' });
    required(path.roleIds, { message: 'حداقل یک نقش را انتخاب کنید' });
    minLength(path.roleIds, 1, { message: 'حداقل یک نقش را انتخاب کنید' });
  });

  constructor() {
    const renderer = inject(Renderer2);
    afterRenderEffect(() => {
      // NZ select has no ARIA forwarding inputs; describe its actual focusable control.
      const input = this.rolesSelect()?.nativeElement.querySelector('input');
      if (!input) return;
      if (firstError(this.form.roleIds)) {
        renderer.setAttribute(input, 'aria-invalid', 'true');
        renderer.setAttribute(input, 'aria-describedby', `${this.formId()}-roles-error`);
      } else {
        renderer.removeAttribute(input, 'aria-invalid');
        renderer.removeAttribute(input, 'aria-describedby');
      }
    });
  }

  protected onProfileUploaded(avatar: string | null): void {
    this.model.update((value) => ({ ...value, avatar }));
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.withSettingsTabs()) this.selectedTabIndex.set(0);
    this.submited();
  }

  submited(): void {
    if (this.loading() || this.uploading()) return;
    console.log('invalid?', this.form().invalid(), this.form().errorSummary());
    void submit(this.form, async () => {
      const value = this.model();
      this.submitted.emit({
        ...value,
        name: value.name.trim(),
        lastName: value.lastName.trim(),
        mobileNumber: toEnglishDigits(value.mobileNumber).trim(),
        nationalId: toEnglishDigits(value.nationalId).trim(),
        roleIds: [...value.roleIds],
      });
    });
  }
}
