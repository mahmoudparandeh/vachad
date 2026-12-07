import { Component, OnDestroy, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormField, form, minLength, required, submit } from '@angular/forms/signals';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { Subject, Subscription, debounceTime } from 'rxjs';
import { SelectOption } from '../../../../../core/model/select-option';
import { firstError } from '../../../../../core/util/form.helper';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { EMPTY_VALUE, FIELD_FORM_ID } from '../../../model/field.const';
import { FieldStatus } from '../../../model/field.enum';
import { FieldFormValue } from '../../../model/field.model';
import { FieldStore } from '../../../store/field.store';
import { eligibleReferenceParents } from '../../../service/original-reference-adapter';

@Component({
  imports: [
    NzFormModule,
    NzInputModule,
    NzSelectModule,
    NzCheckboxModule,
    FormField,
    IconComponent,
  ],
  selector: 'app-field-form',
  templateUrl: './field-form.html',
})
export class FieldForm implements OnDestroy {
  readonly formId = input(FIELD_FORM_ID);
  readonly initialValue = input<FieldFormValue>();

  readonly submitted = output<FieldFormValue>();

  protected readonly statusOptions = [
    { label: 'فعال', value: FieldStatus.Active },
    { label: 'غیرفعال', value: FieldStatus.Deactive },
  ];

  storeId = 'field-form';

  protected readonly firstError = firstError;
  /** Resets automatically whenever initialValue changes. */
  protected readonly model = linkedSignal<FieldFormValue>(() => this.initialValue() ?? EMPTY_VALUE);

  protected readonly form = form(this.model, (path) => {
    required(path.name, { message: 'نام رشته الزامی است' });
    minLength(path.name, 2, { message: 'نام رشته باید حداقل ۲ کاراکتر باشد' });
    required(path.status, { message: 'وضعیت الزامی است' });
  });

  private readonly subscription = new Subscription();
  private readonly fieldStore = inject(FieldStore);
  private readonly parentSearch = signal('');
  parents = computed(() => {
    const initial = this.initialValue();

    const list = eligibleReferenceParents(this.fieldStore.selectListData(this.storeId)() ?? [], initial)
      .filter(u => u.name.includes(this.parentSearch()))
      .map((u) => ({ label: u.name, value: u.id }) as SelectOption<string>);

    // Add the current parent if search results don't include it
    const parent = initial?.parent; // adjust to your UnitFormValue shape
    if (parent && !list.some((o) => o.value === parent.id)) {
      list.unshift({ label: parent.name, value: parent.id } as SelectOption<string>);
    }

    return list;
  });

  searchFieldParent = new Subject<string>();

  ngOnInit(): void {
    this.getFields('');
    this.searchSubscription();
  }

  searchSubscription(): void {
    this.subscription.add(
      this.searchFieldParent.pipe(debounceTime(1500)).subscribe((search) => {
        this.getFields(search);
      }),
    );
  }

  searchFields(search: string): void {
    this.searchFieldParent.next(search);
  }

  getFields(search: string): void {
    this.parentSearch.set(search);
    this.fieldStore.loadAll({ storeId: this.storeId, params: { search: '', page: 1, limit: 10 } });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    submit(this.form, async () => {
      this.submitted.emit(this.model());
    });
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
