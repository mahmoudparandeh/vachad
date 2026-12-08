import type { NzTreeNodeOptions } from 'ng-zorro-antd/tree';
import { buildTree } from './permission-tree.config';
import { buildPermissionCatalog } from '../../../core/testing/permission-catalog.factory';
import { buildPermission } from '../../../core/testing/access-control.factory';

const flatten = (nodes: NzTreeNodeOptions[]): NzTreeNodeOptions[] => nodes.flatMap(node => [node, ...flatten(node.children ?? [])]);

describe('permission tree labels', () => {
  it('displays all 46 canonical Persian names and preserves permission IDs', () => {
    const catalog = buildPermissionCatalog();
    const nodes = flatten(buildTree(catalog.map(permission => ({ ...permission, description: '' }))));
    const leaves = nodes.filter(node => node.isLeaf);
    expect(leaves).toHaveLength(46);
    expect(leaves.map(node => [node.key, node.title]).sort()).toEqual(catalog.map(permission => [permission.id, permission.name]).sort());
    expect(nodes.every(node => !/[a-z]/i.test(node.title) && /[\u0600-\u06ff]/.test(node.title))).toBe(true);
  });

  it('uses Persian fallback labels for future resources and actions without merging keys', () => {
    const first = buildPermission({ slug: 'future.approve', name: 'future.approve' });
    const second = buildPermission({ id: 'another-id', slug: 'another.publish', name: 'another.publish' });
    const nodes = flatten(buildTree([first, second].map(permission => ({ ...permission, description: '' }))));
    expect(nodes.every(node => !/[a-z]/i.test(node.title))).toBe(true);
    expect(nodes.filter(node => node.isLeaf).map(node => node.key)).toEqual([first.id, second.id]);
    expect(nodes.filter(node => node['kind'] === 'group').map(node => node.key)).toContain('resource:future');
  });
});
