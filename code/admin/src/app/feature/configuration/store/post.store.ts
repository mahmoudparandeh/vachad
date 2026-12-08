import { inject } from '@angular/core';
import { viewStore } from '../../../core/state/view-store';
import type { PositionView, PostRequest } from '../model/post.model';
import { PostService } from '../service/post';

export const PostStore = viewStore<PositionView, PostRequest>(() => {
  const service = inject(PostService);
  return {
    list: query => service.list(query),
    all: query => service.all(query),
    get: id => service.get(id),
  };
}, () => []);
