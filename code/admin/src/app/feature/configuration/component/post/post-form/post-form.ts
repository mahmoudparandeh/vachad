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
import { SelectOption } from '../../../../../core/model/select-option';
import { firstError } from '../../../../../core/util/form.helper';

import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { debounceTime, Subject, Subscription } from 'rxjs';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { EMPTY_VALUE, POST_FORM_ID } from '../../../model/post.const';
import { PostStatus } from '../../../model/post.enum';
import { PostFormValue } from '../../../model/post.model';
import { PostStore } from '../../../store/post.store';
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
  selector: 'app-post-form',
  templateUrl: './post-form.html',
})
export class PostForm implements OnInit, OnDestroy {
  readonly formId = input(POST_FORM_ID);
  readonly initialValue = input<PostFormValue>();

  readonly submitted = output<PostFormValue>();

  storeId = 'post-form';

  private readonly model = linkedSignal<PostFormValue>(() => {
    const initial = this.initialValue() ?? EMPTY_VALUE;
    return { ...initial };
  });

  protected readonly form = form(this.model, (path) => {
    required(path.name, { message: 'نام سمت الزامی است' });
  });

  protected readonly firstError = firstError;
  private readonly subscription = new Subscription();
  private readonly postStore = inject(PostStore);
  private readonly parentSearch = signal('');
  parents = computed(() => {
    const initial = this.initialValue();

    const list = eligibleReferenceParents(this.postStore.selectListData(this.storeId)() ?? [], initial)
      .filter(u => u.name.includes(this.parentSearch()))
      .map((u) => ({ label: u.name, value: u.id }) as SelectOption<string>);

    // Add the current parent if search results don't include it
    const parent = initial?.parent; // adjust to your UnitFormValue shape
    if (parent && !list.some((o) => o.value === parent.id)) {
      list.unshift({ label: parent.name, value: parent.id } as SelectOption<string>);
    }

    return list;
  });

  statusOptions: SelectOption<PostStatus>[] = [
    {
      label: 'فعال',
      value: PostStatus.Active,
    },
    {
      label: 'غیر فعال',
      value: PostStatus.Deactive,
    },
  ];

  searchPostParent = new Subject<string>();

  ngOnInit(): void {
    this.getUnits('');
    this.searchSubscription();
  }

  searchSubscription(): void {
    this.subscription.add(
      this.searchPostParent.pipe(debounceTime(1500)).subscribe((search) => {
        this.getUnits(search);
      }),
    );
  }

  searchUnits(search: string): void {
    this.searchPostParent.next(search);
  }

  getUnits(search: string): void {
    this.parentSearch.set(search);
    this.postStore.loadAll({ storeId: this.storeId, params: { search: '', page: 1, limit: 10 } });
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
