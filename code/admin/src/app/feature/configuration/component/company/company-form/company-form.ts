import { BidiModule } from '@angular/cdk/bidi';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { outputToObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { form, FormField, pattern, required, submit } from '@angular/forms/signals';
import { NzAvatarComponent } from 'ng-zorro-antd/avatar';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { takeUntil } from 'rxjs';
import { SelectOption } from '../../../../../core/model/select-option';
import { firstError } from '../../../../../core/util/form.helper';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { UserForm } from '../../../../user/component/user/user-form/user-form';
import { UserDto, UserFormValue } from '../../../../user/model/user.model';
import { COMPANY_FORM_ID, EMPTY_VALUE, levelRequiresParent } from '../../../model/company.const';
import { CompanyStatus } from '../../../model/company.enum';
import { CompanyDto, CompanyFormValue, CompanyLevelType } from '../../../model/company.model';
import { CompanyRepresentative } from '../../../model/company.model';
import { CompanyService } from '../../../service/company';
import { SessionService } from '../../../../../core/service/session.service';
import { mapApiError } from '../../../../../core/api/api-error';
import { CompanyStore } from '../../../store/company.store';

// Local drafts deliberately have no server ID and never enter the company API payload.
type RepresentativeDraft = Omit<UserFormValue, 'id'>;
type Representative = CompanyRepresentative | RepresentativeDraft;
type CompanyDraft = Omit<CompanyFormValue, 'members'> & { members: Representative[] };

@Component({
  imports: [
    NzFormModule,
    NzRadioModule,
    NzInputModule,
    NzSelectModule,
    FormField,
    NzDropdownModule,
    IconComponent,
    NzAvatarComponent,
    BidiModule,
    NzButtonComponent,
  ],
  selector: 'app-company-form',
  templateUrl: './company-form.html',
})
export class CompanyForm {
  readonly formId = input(COMPANY_FORM_ID);
  readonly storeId = input<string>();
  readonly personOptions = input<SelectOption[]>([]);
  readonly initialValue = input<CompanyFormValue>();

  readonly submitted = output<CompanyFormValue>();

  private readonly model = linkedSignal<CompanyDraft>(() => {
    const initial = this.initialValue() ?? EMPTY_VALUE;
    return { ...initial, members: [...initial.members] };
  });

  protected readonly form = form(this.model, (path) => {
    required(path.name, { message: 'نام شرکت الزامی است' });
    pattern(path.phoneNumber, /^$|^\+?[\d\s-]{7,}$/, { message: 'شماره تماس معتبر نیست' });
    required(path.parentId, {
      message: 'والد الزامی است',
      when: ({ valueOf }) => levelRequiresParent(valueOf(path.type)),
    });
  });

  protected readonly needsParent = computed(() => levelRequiresParent(this.model().type));

  private readonly companyStore = inject(CompanyStore);
  companies = computed(() => {
    const data = this.companyStore.selectCatalogData(this.storeId()!)() as Record<
      CompanyLevelType,
      CompanyDto[]
    >;
    const rows = [
      ...(data?.[1] ?? []),
      ...(data?.[2] ?? []),
      ...(data?.[3] ?? []),
      ...(data?.[4] ?? []),
    ];
    const blocked = new Set<string | number>();
    const id = this.initialValue()?.id;
    if (id !== undefined) blocked.add(id);
    let previous = -1;
    while (previous !== blocked.size) {
      previous = blocked.size;
      for (const row of rows) if (row.parentId !== null && blocked.has(row.parentId)) blocked.add(row.id);
    }
    return rows.filter(row => !blocked.has(row.id) && (row.status === CompanyStatus.Active || row.id === this.initialValue()?.parentId)).map(row => ({ label: row.name, value: row.id }));
  });
  protected readonly firstError = firstError;

  levelOptions: SelectOption<number>[] = [
    {
      label: 'سطح 1',
      value: 1,
    },
    {
      label: 'سطح 2',
      value: 2,
    },
    {
      label: 'سطح 3',
      value: 3,
    },
    {
      label: 'سطح 4',
      value: 4,
    },
  ];

  statusOptions: SelectOption<CompanyStatus>[] = [
    {
      label: 'فعال',
      value: CompanyStatus.Active,
    },
    {
      label: 'غیر فعال',
      value: CompanyStatus.Deactive,
    },
  ];

  private readonly representativeDrafts = linkedSignal<RepresentativeDraft[]>(() => {
    this.initialValue();
    return [];
  });
  private readonly representativeOptions = signal<CompanyRepresentative[]>([]);
  protected readonly representativeError = signal('');
  protected readonly users = computed<Representative[]>(() => {
    const initial = this.initialValue()?.members ?? [];
    return [...initial, ...this.representativeOptions().filter(user => !initial.some(member => member.id === user.id)), ...this.representativeDrafts()];
  });
  private readonly representativeModal = signal<NzModalRef<UserForm, UserFormValue> | null>(null);
  protected readonly representativeOpen = computed(() => this.representativeModal() !== null);
  protected readonly hasRepresentativeDrafts = computed(() =>
    this.model().members.some((member) => !this.isSavedRepresentative(member)),
  );
  protected readonly representativeFormId = computed(() => `${this.formId()}-representative`);
  private readonly modalService = inject(NzModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly companyService = inject(CompanyService);
  private readonly session = inject(SessionService);

  constructor() {
    if (this.session.hasPermission('users.read')) {
      this.companyService.representatives().pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef)).subscribe({
        next: users => this.representativeOptions.set(users),
        error: (error: unknown) => this.representativeError.set(mapApiError(error).message),
      });
    }
    this.destroyRef.onDestroy(() => {
      this.representativeModal()?.destroy();
    });
    effect(() => {
      const modal = this.representativeModal();
      if (!modal) return;
      const uploading = modal.getContentComponent().uploading();
      modal.updateConfig({
        nzOkLoading: uploading,
        nzOkDisabled: uploading,
        nzCancelDisabled: uploading,
        nzClosable: !uploading,
        nzKeyboard: !uploading,
      });
    });
  }

  protected isSavedRepresentative(member: Representative): member is CompanyRepresentative {
    return 'id' in member;
  }

  protected deselectRepresentativeDrafts(): void {
    this.model.update((company) => ({
      ...company,
      members: company.members.filter((member) => this.isSavedRepresentative(member)),
    }));
  }

  protected openRepresentative(): void {
    if (this.representativeOpen()) return;
    const modal = this.modalService.create<UserForm, undefined, UserFormValue>({
      nzTitle: 'افزودن نماینده',
      nzContent: UserForm,
      nzDirection: 'rtl',
      nzStyle: { textAlign: 'start' },
      nzOkText: 'افزودن',
      nzCancelText: 'انصراف',
      nzOnOk: (instance) => {
        instance.submited();
        return false;
      },
      nzCentered: true,
      // Reuse the existing company modal layout, including its mobile fullscreen breakpoint.
      nzWrapClassName: 'customized-modal',
      nzMaskClosable: false,
      nzAutofocus: null,
      nzWidth: 'min(620px, calc(100vw - 32px))',
      nzOnCancel: (instance) => (instance.uploading() ? false : undefined),
    });
    const content = modal.getContentComponentRef();
    content?.setInput('formId', this.representativeFormId());
    this.representativeModal.set(modal);
    outputToObservable(modal.getContentComponent().submitted)
      .pipe(takeUntil(modal.afterClose), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        if (
          this.users().some(
            (user) =>
              user.mobileNumber === value.mobileNumber || user.nationalId === value.nationalId,
          )
        ) {
          content?.setInput(
            'submissionError',
            'نماینده‌ای با این شماره موبایل یا کد ملی در این فرم وجود دارد.',
          );
          return;
        }
        modal.close(value);
      });
    modal.afterClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.representativeModal.set(null);
      if (value) this.appendRepresentativeDraft(value);
    });
  }

  private appendRepresentativeDraft(value: UserFormValue): void {
    const draft: RepresentativeDraft = {
      name: value.name,
      lastName: value.lastName,
      mobileNumber: value.mobileNumber,
      nationalId: value.nationalId,
      avatar: value.avatar,
      isAdmin: value.isAdmin,
      roleIds: [...value.roleIds],
    };
    this.representativeDrafts.update((drafts) => [...drafts, draft]);
    this.model.update((company) => ({ ...company, members: [...company.members, draft] }));
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.representativeOpen() || this.hasRepresentativeDrafts()) return;
    submit(this.form, {
      action: async () => {
        const value = this.model();
        this.submitted.emit({
          ...value,
          members: value.members.filter((member): member is CompanyRepresentative =>
            this.isSavedRepresentative(member),
          ),
          parentId: levelRequiresParent(value.type) ? value.parentId : null,
        });
      },
    });
  }
}
