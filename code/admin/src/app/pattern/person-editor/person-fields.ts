import { Component, inject, input } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { firstError } from '../../core/util/form.helper';
import { PersianDatePicker } from '../../ui/persian-date-picker/persian-date-picker';
import { PersonEditor } from './person-editor';

@Component({
  selector: 'app-person-fields',
  imports: [FormField, NzFormModule, NzInputModule, NzSelectModule, NzButtonComponent, PersianDatePicker],
  templateUrl: './person-fields.html',
})
export class PersonFields {
  readonly prefix = input.required<string>();
  protected readonly editor = inject(PersonEditor);
  protected readonly firstError = firstError;
  protected readonly names = [{ key: 'firstName', label: 'نام', required: true }, { key: 'lastName', label: 'نام خانوادگی', required: true }, { key: 'fatherName', label: 'نام پدر', required: false }, { key: 'phone', label: 'شماره همراه', required: false }] as const;
  protected code(event: Event): void { if (event.target instanceof HTMLInputElement) this.editor.changeCode(event.target.value); }
}
