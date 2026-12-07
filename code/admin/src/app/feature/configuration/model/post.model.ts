import { Action } from '../../../core/model/action';
import { BaseDto, BaseSearchRequest } from '../../../core/model/base';
import { PostStatus } from './post.enum';
import { OriginalReferenceDto, OriginalReferenceFormValue } from '../service/original-reference-adapter';

export interface PostDto extends OriginalReferenceDto {}

export interface PostRequest extends BaseSearchRequest {
  status?: PostStatus;
}

export interface PostActionEvent {
  action: Action;
  post: PostDto;
}

export interface PostFormValue extends OriginalReferenceFormValue {}
