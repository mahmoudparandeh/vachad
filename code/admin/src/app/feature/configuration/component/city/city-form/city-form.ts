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
import { form, FormField, minLength, required, submit } from '@angular/forms/signals';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { debounceTime, Subject, Subscription } from 'rxjs';
import { SelectOption } from '../../../../../core/model/select-option';
import { firstError } from '../../../../../core/util/form.helper';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { CITY_FORM_ID, EMPTY_VALUE } from '../../../model/city.const';
import { CityStatus } from '../../../model/city.enum';
import { CityFormValue } from '../../../model/city.model';
import { CityStore } from '../../../store/city.store';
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
  selector: 'app-city-form',
  templateUrl: './city-form.html',
})
export class CityForm implements OnInit, OnDestroy {
  readonly formId = input(CITY_FORM_ID);
  readonly initialValue = input<CityFormValue>();

  readonly submitted = output<CityFormValue>();

  protected readonly statusOptions = [
    { label: 'فعال', value: CityStatus.Active },
    { label: 'غیرفعال', value: CityStatus.Deactive },
  ];

  storeId = 'city-form';

  protected readonly firstError = firstError;
  private readonly subscription = new Subscription();
  private readonly cityStore = inject(CityStore);
  private readonly parentSearch = signal('');
  parents = computed(() => {
    const initial = this.initialValue();

    const list = eligibleReferenceParents(this.cityStore.selectListData(this.storeId)() ?? [], initial)
      .filter(u => u.name.includes(this.parentSearch()))
      .map((u) => ({ label: u.name, value: u.id }) as SelectOption<string>);

    // Add the current parent if search results don't include it
    const parent = initial?.parent; // adjust to your UnitFormValue shape
    if (parent && !list.some((o) => o.value === parent.id)) {
      list.unshift({ label: parent.name, value: parent.id } as SelectOption<string>);
    }

    return list;
  });
  /** Resets automatically whenever initialValue changes. */
  protected readonly model = linkedSignal<CityFormValue>(() => this.initialValue() ?? EMPTY_VALUE);

  protected readonly form = form(this.model, (path) => {
    required(path.name, { message: 'نام شهر الزامی است' });
    minLength(path.name, 2, { message: 'نام شهر باید حداقل ۲ کاراکتر باشد' });
    required(path.status, { message: 'وضعیت الزامی است' });
  });

  searchCityParent = new Subject<string>();

  ngOnInit(): void {
    this.getCities('');
    this.searchSubscription();
  }

  searchSubscription(): void {
    this.subscription.add(
      this.searchCityParent.pipe(debounceTime(1500)).subscribe((search) => {
        this.getCities(search);
      }),
    );
  }

  searchCities(search: string): void {
    this.searchCityParent.next(search);
  }

  getCities(search: string): void {
    this.parentSearch.set(search);
    this.cityStore.loadAll({ storeId: this.storeId, params: { search: '', page: 1, limit: 10 } });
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
