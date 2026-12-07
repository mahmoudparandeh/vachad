import { RoleOptionsStore } from '../../../store/role-options.store';
import { SessionService } from '../../../../../core/service/session.service';
import { PersonEditor } from '../../../../../pattern/person-editor/person-editor';
import { OriginalIdentity } from '../../../service/original-identity';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  effect,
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
  readonly as readonlyField,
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
  providers: [OriginalIdentity, PersonEditor, RoleOptionsStore],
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
  selector: 'app-admin-form',
  templateUrl: './admin-form.html',
})
export class AdminForm {
  protected readonly identity = inject(OriginalIdentity);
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
  protected readonly roleCatalog = inject(RoleOptionsStore);
  protected readonly session = inject(SessionService);
  protected readonly roleOptions = computed(() => {
    const options = new Map(this.roleCatalog.entities().map(role => [role.id, { label: role.name, value: role.id }]));
    for (const id of this.initialValue()?.roleIds ?? []) if (!options.has(String(id))) options.set(String(id), { label: 'نقش ثبت‌شده', value: String(id) });
    return [...options.values()];
  });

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
    disabled(path.roleIds, { when: () => !this.session.hasPermission('roles.read') || !!this.roleCatalog.error() });
    disabled(path.isAdmin, { when: () => !!this.initialValue()?.id && !this.session.hasPermission('users.change-status') });
    readonlyField(path.nationalId, { when: () => !!this.initialValue()?.id });
    for (const key of ['name', 'lastName', 'mobileNumber'] as const) readonlyField(path[key], { when: () => this.identity.editor.identityLocked() });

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
      return /^\d{10}$/.test(toEnglishDigits(value()))
        ? undefined
        : { kind: 'nationalId', message: 'کد ملی معتبر نیست' };
    });
    maxLength(path.nationalId, 10, { message: 'کد ملی باید ۱۰ رقم باشد' });
  });

  constructor() {
    this.identity.connect(this.model, this.initialValue);
    this.roleCatalog.load(1);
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

  protected onProfileUploaded(avatarFileId: string | null): void {
    this.model.update((value) => ({ ...value, avatarFileId }));
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.withSettingsTabs()) this.selectedTabIndex.set(0);
    this.submited();
  }

  submited(): void {
    if (this.loading() || this.uploading()) return;
    void submit(this.form, async () => {
      const value = this.identity.prepare(this.model());
      if (!value) return;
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
