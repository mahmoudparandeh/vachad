export type Action = 'view' | 'create' | 'edit' | 'delete';

export interface SelectionToggleEvent<T> {
  data: T[];
  selected: boolean;
}
