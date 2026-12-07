import { mapEnumToSelectOptions } from '../../../../../core/util/general-methods';
import { FilterConfig } from '../../../../../pattern/filter/models/filter-config.interface';
import { FilterType } from '../../../../../pattern/filter/models/filter-type.enum';
import { Option } from '../../../../../pattern/filter/models/filter.interface';
import { CompanyStatusFilter } from '../../../model/company.enum';

export const buildFilterConfig = (
  employerOptions: Option[] = [],
  employerOptionsLoading = false,
): FilterConfig[] => {
  return [
    {
      title: 'شماره تماس',
      query: 'phoneNumber',
      type: FilterType.Text,
      options: [],
      selectedOptions: '',
    },
    {
      title: 'کارفرما',
      query: 'parentId',
      type: FilterType.Select,
      options: employerOptions,
      selectedOptions: [],
      selectConfig: {
        mode: 'multiple',
        loading: employerOptionsLoading,
        notFoundContent: 'شرکتی یافت نشد',
      },
    },
    {
      title: 'وضعیت',
      query: 'status',
      type: FilterType.Select,
      options: mapEnumToSelectOptions(CompanyStatusFilter),
      selectedOptions: [],
      selectConfig: {
        mode: 'multiple',
      },
    },
    {
      title: 'نمایندگان',
      query: 'representatives',
      type: FilterType.Select,
      options: [],
      selectedOptions: [],
      selectConfig: {
        mode: 'multiple',
      },
    },
  ];
};
