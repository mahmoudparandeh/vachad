import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFile, checkDependency } from './check-architecture.mjs';

test('rejects HttpClient aliases and transport imports in components and stores', () => {
  assert.deepEqual(checkFile('src/app/feature/user/component/detail.ts', "import { HttpClient as Network } from '@angular/common/http';"), ['HTTP in component/store', 'HTTP bypasses generated client']);
  assert.deepEqual(checkFile('src/app/feature/user/store/user.store.ts', "import { ApiClient } from '../../../core/api/api-client';"), ['Store depends on transport details']);
});
test('rejects hand-written backend DTOs and raw network calls', () => {
  assert.deepEqual(checkFile('src/app/feature/user/model/user.ts', 'export interface UserResponseDto { id: string }; fetch("/users");'), ['Backend DTO must be generated', 'Raw network call']);
});
test('allows derived view models and centralized generated calls', () => {
  assert.deepEqual(checkFile('src/app/feature/user/model/user.ts', "import type { UserResponseDto } from '../../../core/api/generated-contracts'; export type UserView = Pick<UserResponseDto, 'id'>;"), []);
  assert.deepEqual(checkFile('src/app/core/people/users-api.service.ts', "import { ApiClient } from '../api/api-client';"), []);
});
test('rejects transport and generated-client bypasses outside central API services', () => {
  assert.ok(checkFile('src/app/feature/user/service/custom.ts', "import { HttpTransport } from '../../../core/api/http-transport';").includes('Transport is private to the generated client'));
  assert.ok(checkFile('src/app/feature/user/service/custom.ts', "import { ApiClient } from '../../../core/api/api-client';").includes('Generated client belongs to central API services'));
});
test('rejects alternate raw network syntax and any in production', () => {
  assert.ok(checkFile('src/app/core/service/custom.ts', 'window.fetch("/users"); new XMLHttpRequest();').includes('Raw network call'));
  assert.ok(checkFile('src/app/core/service/custom.ts', 'const payload: any = {};').includes('Explicit any in production'));
});
test('checks resolved dependency direction and sibling feature isolation', () => {
  assert.equal(checkDependency('src/app/feature/user/form.ts', 'src/app/feature/configuration/store.ts'), 'Sibling features cannot import each other');
  assert.equal(checkDependency('src/app/core/service.ts', 'src/app/feature/user/model.ts'), 'Layer core cannot depend on feature');
  assert.equal(checkDependency('src/app/ui/control.ts', 'src/app/core/state.ts'), 'Layer ui cannot depend on core');
  assert.equal(checkDependency('src/app/feature/user/form.ts', 'src/app/core/people/lookup.ts'), null);
  assert.equal(checkDependency('src/app/feature/user/form.ts', 'src/app/feature/user/model.ts'), null);
});
