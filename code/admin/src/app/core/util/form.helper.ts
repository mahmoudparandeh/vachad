import { FormGroup } from '@angular/forms';

type FieldLike = () => {
  touched(): boolean;
  errors(): readonly { message?: string }[];
};

export const validateForm = (form: FormGroup) => {
  if (form?.controls) {
    for (const i in form.controls) {
      if (Object.hasOwn(form.controls, i)) {
        form.controls[i].markAsDirty();
        form.controls[i].markAsTouched();
        form.controls[i].updateValueAndValidity({ onlySelf: true });
      }
    }
  }
};

export function firstError(field: FieldLike): string | null {
  const state = field();
  return state.touched() ? (state.errors()[0]?.message ?? null) : null;
}
