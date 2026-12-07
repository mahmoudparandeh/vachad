import { Pipe, PipeTransform } from '@angular/core';
import { PostStatus } from '../model/post.enum';

@Pipe({
  name: 'postStatus',
})
export class PostStatusPipe implements PipeTransform {
  transform(value: PostStatus): string {
    switch (value) {
      case PostStatus.Active: {
        return 'فعال';
      }
      case PostStatus.Deactive: {
        return 'غیر فعال';
      }
      case PostStatus.Deleted: {
        return 'حذف شده';
      }
    }
  }
}

@Pipe({
  name: 'postStatusColor',
})
export class PostStatusColorPipe implements PipeTransform {
  transform(value: PostStatus): string {
    switch (value) {
      case PostStatus.Active: {
        return 'text-success';
      }
      case PostStatus.Deactive: {
        return 'text-danger';
      }
      case PostStatus.Deleted: {
        return 'text-oslo-gray';
      }
    }
  }
}
