import { BidiModule } from '@angular/cdk/bidi';
import { Component, computed, DestroyRef, inject, input, model, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormValueControl } from '@angular/forms/signals';
import { NzTreeComponent, NzTreeModule, NzTreeNode, NzTreeNodeOptions } from 'ng-zorro-antd/tree';
import { buildTree } from '../../../model/permission-tree.config';
import { PermissionView } from '../../../model/role.model';
import { AccessControlService } from '../../../../../core/access-control/access-control.service';
import { SessionService } from '../../../../../core/service/session.service';
import { mapApiError } from '../../../../../core/api/api-error';
import { finalize, takeUntil } from 'rxjs';

@Component({
  imports: [NzTreeModule, BidiModule],
  selector: 'app-permissions-tree',
  styleUrl: './permissions-tree.css',
  templateUrl: './permissions-tree.html',
})
export class PermissionsTree implements FormValueControl<Array<string | number>> {
  readonly permissions = signal<PermissionView[]>([]);
  readonly disabled = input(false);
  readonly loading = signal(false);
  readonly error = signal('');
  private readonly service = inject(AccessControlService);
  private readonly session = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly canAssign = computed(() => this.session.hasPermission('permissions.assign'));
  /**
   * Granted permission ids. A `model()` named `value` is what lets
   * `[formField]` bind this component (FormValueControl contract).
   */
  readonly value = model<Array<string | number>>([]);
  /** Set by the form on blur/interaction so validation errors can show. */
  readonly touched = model(false);

  protected readonly nodes = computed(() => {
    const disabled = this.disabled() || !this.canAssign() || this.loading() || !!this.error();
    const prepare = (nodes: NzTreeNodeOptions[]): NzTreeNodeOptions[] => nodes.map(node => ({ ...node, disabled, children: node.children ? prepare(node.children) : undefined }));
    return prepare(buildTree(this.permissions()));
  });

  // Expand groups; resources stay collapsed because the tree is long.
  protected readonly expandedKeys = computed(() => this.nodes().map(node => node.key));

  protected readonly checkedKeys = computed(() => {
    // Reapply selection when the asynchronously loaded tree data changes.
    this.nodes();
    return this.value().map(String);
  });

  private readonly tree = viewChild.required<NzTreeComponent>('tree');

  constructor() { this.loadPermissions(); }

  protected loadPermissions(): void {
    if (!this.session.hasPermission('permissions.read') || this.loading()) return;
    this.loading.set(true); this.error.set('');
    this.service.permissions().pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false))).subscribe({
      next: permissions => this.permissions.set(permissions.map(permission => ({ ...permission, description: typeof permission.description === 'string' ? permission.description : '' }))),
      error: (error: unknown) => this.error.set(mapApiError(error).message),
    });
  }

  protected onCheck(): void {
    if (this.disabled() || !this.canAssign() || this.loading() || this.error()) return;
    this.value.set(this.collectIds());
    this.touched.set(true);
  }

  private collectIds(): string[] {
    const ids: string[] = [];
    const walk = (nodes: NzTreeNode[]) => {
      for (const n of nodes) {
        if (n.isLeaf) {
          if (n.isChecked) ids.push(n.key);
        } else {
          walk(n.getChildren());
        }
      }
    };
    walk(this.tree().getTreeNodes());
    return ids;
  }
}
