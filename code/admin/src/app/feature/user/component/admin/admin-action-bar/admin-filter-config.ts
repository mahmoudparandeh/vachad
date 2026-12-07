import { FilterConfig } from '../../../../../pattern/filter/models/filter-config.interface';
import { FilterType } from '../../../../../pattern/filter/models/filter-type.enum';

export const buildFilterConfig = (): FilterConfig[] => [
  {
    title: 'وضعیت',
    query: 'isAdmin',
    type: FilterType.Select,
    options: [
      {
        label: 'فعال',
        value: true,
      },
      {
        label: 'غیرفعال',
        value: false,
      },
    ],
    selectedOptions: [],
  },
  {
    title: 'نقش',
    query: 'roles',
    type: FilterType.Select,
    options: [],
    selectedOptions: [],
    selectConfig: {
      mode: 'multiple',
      title: 'نقش',
    },
  },
];
