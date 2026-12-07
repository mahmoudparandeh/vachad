import {
  computed,
  Directive,
  effect,
  inject,
  input,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import { MatchMode } from '../model/permission';
import { SessionService } from '../service/session.service';

const toArray = (v: string | string[] | null | undefined): string[] =>
  v == null ? [] : Array.isArray(v) ? v : [v];

/**
 * Usage:
 *   <button *appHasPermission="'fields.create'">...</button>
 *   <button *appHasPermission="['fields.create', 'fields.update']">...</button>   any of them
 *   <div *appHasPermission; roles: 'admin'>...</div>                              role only
 *   <button *appHasPermission="'fields.create'; roles: ['admin']">...</button>    admin OR fields.create
 *   <button *appHasPermission="['a.create','a.update']; match: 'all'">...</button> needs both
 *   <button *appHasPermission="'fields.create'; else noAccess">...</button>
 */
@Directive({ selector: '[appHasPermission]' })
export class HasPermissionDirective {
  readonly permissions = input<string | string[] | null>([], { alias: 'appHasPermission' });
  readonly roles = input<string | string[] | null>([], { alias: 'appHasPermissionRoles' });
  readonly match = input<MatchMode>('any', { alias: 'appHasPermissionMatch' });
  readonly elseTemplate = input<TemplateRef<unknown> | null>(null, {
    alias: 'appHasPermissionElse',
  });

  private readonly template = inject(TemplateRef);
  private readonly container = inject(ViewContainerRef);
  private readonly service = inject(SessionService);

  private readonly allowed = computed(() =>
    this.service.check({
      permissions: toArray(this.permissions()),
      roles: toArray(this.roles()),
      match: this.match(),
    }),
  );

  constructor() {
    effect(() => {
      const allowed = this.allowed();
      const fallback = this.elseTemplate();

      this.container.clear();
      const template = allowed ? this.template : fallback;
      if (template) this.container.createEmbeddedView(template);
    });
  }
}
