import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  OnDestroy,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { debounceTime, Subject, Subscription } from 'rxjs';
import { SelectOption } from '../../../../../core/model/select-option';
import { firstError } from '../../../../../core/util/form.helper';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { EMPTY_VALUE, UNIT_FORM_ID } from '../../../model/unit.const';
import { UnitStatus } from '../../../model/unit.enum';
import { UnitFormValue } from '../../../model/unit.model';
import { UnitStore } from '../../../store/unit.store';
import { eligibleReferenceParents } from '../../../service/original-reference-adapter';

@Component({
  imports: [
    NzFormModule,
    NzRadioModule,
    NzInputModule,
    NzSelectModule,
    FormField,
    NzDropdownModule,
    IconComponent,
  ],
  selector: 'app-unit-form',
  templateUrl: './unit-form.html',
})
export class UnitForm implements OnInit, OnDestroy {
  readonly formId = input(UNIT_FORM_ID);
  readonly initialValue = input<UnitFormValue>();

  readonly submitted = output<UnitFormValue>();

  storeId = 'unit-form';

  private readonly model = linkedSignal<UnitFormValue>(() => {
    const initial = this.initialValue() ?? EMPTY_VALUE;
    return { ...initial };
  });

  protected readonly form = form(this.model, (path) => {
    required(path.name, { message: 'نام واحد الزامی است' });
  });

  protected readonly firstError = firstError;
  private readonly subscription = new Subscription();
  private readonly unitStore = inject(UnitStore);
  private readonly parentSearch = signal('');
  parents = computed(() => {
    const initial = this.initialValue();

    const list = eligibleReferenceParents(this.unitStore.selectListData(this.storeId)() ?? [], initial)
      .filter(u => u.name.includes(this.parentSearch()))
      .map((u) => ({ label: u.name, value: u.id }) as SelectOption<string>);

    // Add the current parent if search results don't include it
    const parent = initial?.parent; // adjust to your UnitFormValue shape
    if (parent && !list.some((o) => o.value === parent.id)) {
      list.unshift({ label: parent.name, value: parent.id } as SelectOption<string>);
    }

    return list;
  });

  statusOptions: SelectOption<UnitStatus>[] = [
    {
      label: 'فعال',
      value: UnitStatus.Active,
    },
    {
      label: 'غیر فعال',
      value: UnitStatus.Deactive,
    },
  ];

  searchUnitParent = new Subject<string>();

  ngOnInit(): void {
    this.getUnits('');
    this.searchSubscription();
  }

  searchSubscription(): void {
    this.subscription.add(
      this.searchUnitParent.pipe(debounceTime(1500)).subscribe((search) => {
        this.getUnits(search);
      }),
    );
  }

  searchUnits(search: string): void {
    this.searchUnitParent.next(search);
  }

  getUnits(search: string): void {
    this.parentSearch.set(search);
    this.unitStore.loadAll({ storeId: this.storeId, params: { search: '', page: 1, limit: 10 } });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    submit(this.form, {
      action: async () => {
        const value = this.model();
        this.submitted.emit({
          ...value,
        });
      },
    });
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
