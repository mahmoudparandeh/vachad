import { mapEnumToSelectOptions } from '../../../../../core/util/general-methods';
import { FilterConfig } from '../../../../../pattern/filter/models/filter-config.interface';
import { FilterType } from '../../../../../pattern/filter/models/filter-type.enum';
import { FieldStatusFilter } from '../../../model/field.enum';

export const buildFilterConfig = (): FilterConfig[] => {
  return [
    {
      title: 'وضعیت',
      query: 'status',
      type: FilterType.Select,
      options: mapEnumToSelectOptions(FieldStatusFilter),
      selectedOptions: [],
      selectConfig: {
        mode: 'multiple',
      },
    },
  ];
};
