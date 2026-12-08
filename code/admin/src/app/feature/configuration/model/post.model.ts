import { Action } from '../../../core/model/action';
import { BaseSearchRequest } from '../../../core/model/base';
import { PostStatus } from './post.enum';
import { ReferenceView, OriginalReferenceFormValue } from '../service/original-reference-adapter';

export interface PositionView extends ReferenceView {}

export interface PostRequest extends BaseSearchRequest {
  status?: PostStatus;
}

export interface PostActionEvent {
  action: Action;
  post: PositionView;
}

export interface PostFormValue extends OriginalReferenceFormValue {}
