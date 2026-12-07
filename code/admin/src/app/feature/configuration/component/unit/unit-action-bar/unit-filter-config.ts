import { mapEnumToSelectOptions } from '../../../../../core/util/general-methods';
import { FilterConfig } from '../../../../../pattern/filter/models/filter-config.interface';
import { FilterType } from '../../../../../pattern/filter/models/filter-type.enum';
import { UnitStatusFilter } from '../../../model/unit.enum';

export const buildFilterConfig = (): FilterConfig[] => {
  return [
    {
      title: 'وضعیت',
      query: 'status',
      type: FilterType.Select,
      options: mapEnumToSelectOptions(UnitStatusFilter),
      selectedOptions: [],
      selectConfig: {
        mode: 'multiple',
      },
    },
  ];
};
