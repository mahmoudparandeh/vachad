import { PostStatus } from './post.enum';
import { PostFormValue } from './post.model';

export const POST_FORM_ID = 'post-create-form';
export type PostLevel = 'l1' | 'l2';
const LEVELS_WITH_PARENT: readonly PostLevel[] = ['l2'];

export function levelRequiresParent(level: PostLevel): boolean {
  return LEVELS_WITH_PARENT.includes(level);
}

export const EMPTY_VALUE: PostFormValue = {
  name: '',
  status: PostStatus.Active,
  parentId: null,
  parent: null,
};
