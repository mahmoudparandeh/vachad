import { PermissionNamePipe } from './role-pipes';
import { buildPermissionCatalog } from '../../../core/testing/permission-catalog.factory';

describe('PermissionNamePipe', () => {
  const pipe = new PermissionNamePipe();
  it.each(buildPermissionCatalog())('keeps the canonical Persian name for $slug', permission => {
    expect(pipe.transform(permission)).toBe(permission.name);
  });
  it.each(buildPermissionCatalog())('translates the legacy slug $slug without English fallback', permission => {
    const label = pipe.transform(permission.slug);
    expect(label).toMatch(/[\u0600-\u06ff]/);
    expect(label).not.toMatch(/[a-z]/i);
    expect(label).not.toContain('سایر');
  });
  it.each(['new-resource.publish', 'files.unknown-action', 'unknown'])('never exposes future machine labels: %s', slug => {
    expect(pipe.transform(slug)).not.toMatch(/[a-z]/i);
  });
});
