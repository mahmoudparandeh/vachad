import { inject } from '@angular/core';
import { viewStore } from '../../../core/state/view-store';
import type { UserView, UserRequest } from '../model/user.model';
import { UserService } from '../service/user';

export const UserStore = viewStore<UserView, UserRequest>(() => {
  const service = inject(UserService);
  return {
    list: query => service.list(query),
    get: id => service.get(id),
  };
}, () => []);
