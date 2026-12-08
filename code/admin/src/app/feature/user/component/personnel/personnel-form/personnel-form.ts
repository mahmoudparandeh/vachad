import { CityOptionsStore, FieldOptionsStore, PositionOptionsStore, UnitOptionsStore } from '../../../../../core/references/reference-options.store';
import { CompanyOptionsStore } from '../../../../../core/companies/company-options.store';
import { PersonEditor } from '../../../../../pattern/person-editor/person-editor';
import { OriginalIdentity } from '../../../service/original-identity';
import {
  afterRenderEffect,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  Renderer2,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import {
  disabled,
  readonly as readonlyField,
  form,
  FormField,
  maxLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { environment } from '../../../../../../environments/environment';
import {
  isValidMobile,
  toEnglishDigits,
} from '../../../../../core/util/auth.helper';
import { firstError } from '../../../../../core/util/form.helper';
import { PersianDatePicker } from '../../../../../pattern/date-picker/persian-date-picker';
import { UploadFileComponent } from '../../../../../pattern/upload-file/upload-file.component';
import { EMPTY_PERSONNEL } from '../../../model/personnel.const';
import type { OrganizationStatus, PersonnelStatus } from '../../../model/personnel-status';
import { PersonnelFormValue } from '../../../model/personnel.model';

const LOOKUP_STORE_ID = 'personnel-form';
const LOOKUP_PARAMS = { page: 1, limit: 100 };

@Component({
  
  selector: 'app-personnel-form',
  imports: [
    FormField,
    NzFormModule,
    NzInputModule,
    NzSelectModule,
    UploadFileComponent,
    PersianDatePicker,
  ],
  // Each form owns its lookup queries; configuration tables and other open forms keep their state.
  providers: [OriginalIdentity, PersonEditor, PositionOptionsStore, UnitOptionsStore, CityOptionsStore, CompanyOptionsStore, FieldOptionsStore],
  templateUrl: './personnel-form.html',
})
export class PersonnelForm {
  protected readonly identity = inject(OriginalIdentity);
  readonly formId = input('personnel-form');
  readonly initialValue = input<PersonnelFormValue>();
  readonly loading = input(false);
  readonly submitted = output<PersonnelFormValue>();
  private readonly profileUpload = viewChild(UploadFileComponent);
  readonly uploading = computed(() => this.profileUpload()?.uploading() ?? false);
  protected readonly firstError = firstError;
  private readonly fieldStore = inject(FieldOptionsStore);
  private readonly postStore = inject(PositionOptionsStore);
  private readonly unitStore = inject(UnitOptionsStore);
  private readonly cityStore = inject(CityOptionsStore);
  private readonly companyStore = inject(CompanyOptionsStore);
  private readonly companies = this.companyStore.selectListData(LOOKUP_STORE_ID);
  private readonly accessibleSelects = viewChildren('accessibleSelect', {
    read: ElementRef<HTMLElement>,
  });
  protected readonly selectFields = [
    { key: 'fieldId', label: 'رشته', store: this.fieldStore, rows: this.fieldStore.selectListData(LOOKUP_STORE_ID) },
    {
      key: 'positionId',
      label: 'سمت',
      store: this.postStore,
      rows: this.postStore.selectListData(LOOKUP_STORE_ID),
    },
    {
      key: 'unitId',
      label: 'واحد',
      store: this.unitStore,
      rows: this.unitStore.selectListData(LOOKUP_STORE_ID),
    },
    {
      key: 'cityId',
      label: 'شهر',
      store: this.cityStore,
      rows: this.cityStore.selectListData(LOOKUP_STORE_ID),
    },
    {
      key: 'companyId',
      label: 'شرکت',
      store: this.companyStore,
      rows: computed(() => Object.values(this.companies() ?? {}).flat()),
    },
  ] as const;
  protected readonly lookups = this.selectFields.map((field) => {
    const list = field.store.selectList(LOOKUP_STORE_ID);
    const detail = computed(() => {
      const selectedId = this.model()[field.key];
      return selectedId === null
        ? null
        : field.store.selectDetail(`${LOOKUP_STORE_ID}-${selectedId}`)();
    });
    return {
      ...field,
      list,
      detail,
      lookup: computed(() => {
        const options = field.rows().map((row) => ({ label: row.name, value: row.id }));
        const selectedId = this.model()[field.key];
        const missing =
          selectedId !== null && !options.some((option) => option.value === selectedId);
        const selected = detail()?.data;
        if (missing && selected?.id === selectedId) {
          options.push({ label: selected.name, value: selected.id });
        }
        return {
          options,
          loading: Boolean(list()?.loading || (missing && detail()?.loading)),
          error: Boolean(list()?.error || (missing && detail()?.error)),
        };
      }),
    };
  });
  protected readonly genderOptions = [
    { label: 'مرد', value: 'Male' },
    { label: 'زن', value: 'Female' },
    { label: 'سایر', value: 'Other' },
    { label: 'نامشخص', value: 'NotSpecified' },
  ];
  protected readonly statusOptions = [
    { label: 'درحال بررسی', value: 'UNDER_REVIEW' satisfies PersonnelStatus },
    { label: 'تایید شده', value: 'APPROVED' satisfies PersonnelStatus },
    { label: 'رد شده', value: 'REJECTED' satisfies PersonnelStatus },
  ];
  protected readonly organizationStatusOption = [
    { label: 'درحال بررسی', value: 'UNDER_REVIEW' satisfies OrganizationStatus },
    { label: 'تایید شده', value: 'APPROVED' satisfies OrganizationStatus },
    { label: 'رد شده', value: 'REJECTED' satisfies OrganizationStatus },
  ];
  protected readonly fields = [
    {
      key: 'name',
      label: 'نام',
      type: 'text',
      autocomplete: 'given-name',
      placeholder: 'نام',
      help: '',
    },
    {
      key: 'lastName',
      label: 'نام خانوادگی',
      type: 'text',
      autocomplete: 'family-name',
      placeholder: 'نام خانوادگی',
      help: '',
    },
    {
      key: 'fatherName',
      label: 'نام پدر',
      type: 'text',
      autocomplete: 'off',
      placeholder: 'نام پدر',
      help: '',
    },
    {
      key: 'personnelCode',
      label: 'کد پرسنلی',
      type: 'text',
      autocomplete: 'off',
      placeholder: 'کد پرسنلی',
      help: 'کد پرسنلی یکتا، حداکثر ۱۰۰ نویسه',
    },
    {
      key: 'mobileNumber',
      label: 'شماره موبایل',
      type: 'tel',
      autocomplete: 'tel-national',
      placeholder: '09123456789',
      help: 'شماره موبایل ۱۱ رقمی با ۰۹ شروع می‌شود.',
    },
    {
      key: 'nationalId',
      label: 'کد ملی',
      type: 'text',
      autocomplete: 'off',
      placeholder: 'کد ملی ۱۰ رقمی',
      help: 'کد ملی ۱۰ رقمی، شامل صفرهای ابتدایی',
    },
  ] as const;
  protected readonly model = linkedSignal(() => ({
    ...EMPTY_PERSONNEL,
    fieldId: null as string | number | null,
    ...this.initialValue(),
    fatherName: this.initialValue()?.fatherName ?? '',
  }));
  protected readonly avatarUrl = computed(() => {
    const avatar = this.model().avatar;
    return avatar ? new URL(avatar, environment.adminDownloadUrl).href : undefined;
  });
  protected readonly form = form(this.model, (path) => {
    disabled(path, () => this.loading());
    readonlyField(path.nationalId, { when: () => !!this.initialValue()?.id });
    for (const key of ['name', 'lastName', 'mobileNumber', 'fatherName', 'birthDate'] as const) readonlyField(path[key], { when: () => this.identity.editor.identityLocked() });
    disabled(path.gender, { when: () => this.identity.editor.identityLocked() });

    required(path.companyId, { message: 'انتخاب شرکت الزامی است.' });
    for (const field of this.fields) {
      if (field.key === 'fatherName') continue;
      required(path[field.key], { message: `${field.label} الزامی است` });
      validate(path[field.key], ({ value }) =>
        !value() || value().trim()
          ? undefined
          : { kind: 'whitespace', message: `${field.label} الزامی است` },
      );
    }
    maxLength(path.fatherName, 100, { message: 'نام پدر باید حداکثر ۱۰۰ کاراکتر باشد' });
    maxLength(path.name, 255, { message: 'نام باید حداکثر ۲۵۵ کاراکتر باشد' });
    maxLength(path.lastName, 100, { message: 'نام خانوادگی باید حداکثر ۱۰۰ کاراکتر باشد' });
    maxLength(path.personnelCode, 100, { message: 'کد پرسنلی باید حداکثر ۱۰۰ کاراکتر باشد' });
    validate(path.mobileNumber, ({ value }) =>
      !value() || isValidMobile(value())
        ? undefined
        : { kind: 'mobile', message: 'شماره موبایل معتبر نیست' },
    );
    maxLength(path.mobileNumber, 11, { message: 'شماره موبایل باید ۱۱ رقم باشد' });
    validate(path.nationalId, ({ value }) =>
      !value() || /^\d{10}$/.test(toEnglishDigits(value()))
        ? undefined
        : { kind: 'nationalId', message: 'کد ملی معتبر نیست' },
    );
    maxLength(path.nationalId, 10, { message: 'کد ملی باید ۱۰ رقم باشد' });
  });

  constructor() {
    this.identity.connect(this.model, this.initialValue);
    this.reloadLookups();
    effect(() => {
      for (const field of this.lookups) {
        const selectedId = this.model()[field.key];
        const list = field.list();
        if (
          selectedId === null ||
          !list ||
          list.loading ||
          list.error ||
          field.rows().some((row) => row.id === selectedId) ||
          field.detail()
        ) {
          continue;
        }
        // Personnel records contain lookup IDs only. Resolve an edit value outside the list page once.
        untracked(() =>
          field.store.loadDetail({ storeId: `${LOOKUP_STORE_ID}-${selectedId}`, id: selectedId }),
        );
      }
    });
    const renderer = inject(Renderer2);
    // nz-select has no public inputs for these attributes on its focusable input.
    afterRenderEffect(() => {
      const fields = [...this.selectFields.map((field) => field.key), 'gender', 'status'] as const;
      for (const [index, select] of this.accessibleSelects().entries()) {
        const input = select.nativeElement.querySelector('input');
        const key = fields[index];
        if (!input || !key) continue;
        renderer.removeAttribute(input, 'aria-required');
        const error = firstError(this.form[key]);
        if (error) {
          renderer.setAttribute(input, 'aria-invalid', 'true');
          renderer.setAttribute(input, 'aria-describedby', `${this.formId()}-${key}-error`);
        } else {
          renderer.removeAttribute(input, 'aria-invalid');
          renderer.removeAttribute(input, 'aria-describedby');
        }
      }
    });
  }

  protected reloadLookups(): void {
    for (const field of this.lookups) {
      const list = field.list();
      if (list?.loading) continue;
      if (!list || list.error) {
        if (field.key === 'companyId') this.companyStore.loadList({ storeId: LOOKUP_STORE_ID, params: LOOKUP_PARAMS });
        else field.store.loadAll({ storeId: LOOKUP_STORE_ID, params: LOOKUP_PARAMS });
      } else {
        const selectedId = this.model()[field.key];
        const detail = field.detail();
        if (
          selectedId !== null &&
          detail?.error &&
          !detail.loading &&
          !field.rows().some((row) => row.id === selectedId)
        ) {
          field.store.loadDetail({ storeId: `${LOOKUP_STORE_ID}-${selectedId}`, id: selectedId });
        }
      }
    }
  }

  protected onProfileUploaded(avatar: string | null): void {
    this.model.update((value) => ({ ...value, avatar }));
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.loading() || this.uploading()) return;
    void submit(this.form, async () => {
      const value = this.identity.prepare(this.model());
      if (!value) return;
      this.submitted.emit({
        ...value,
        name: value.name.trim(),
        lastName: value.lastName.trim(),
        fatherName: value.fatherName?.trim() ?? '',
        personnelCode: toEnglishDigits(value.personnelCode).trim(),
        mobileNumber: toEnglishDigits(value.mobileNumber).trim(),
        nationalId: toEnglishDigits(value.nationalId).trim(),
      });
    });
  }
}
