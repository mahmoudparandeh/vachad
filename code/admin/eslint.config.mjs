import parser from '@typescript-eslint/parser';
import typescript from '@typescript-eslint/eslint-plugin';
import boundaries from 'eslint-plugin-boundaries';

const allow = (from, types) => ({ from: { element: { type: from } }, allow: { to: { element: { type: types } } } });
export default [
  { ignores: ['node_modules/**', 'dist/**', '.angular/**', 'test-results/**', 'src/app/core/api/generated-contracts.ts', 'src/app/core/api/api-client.ts'] },
  {
    files: ['src/**/*.ts'],
    languageOptions: { parser },
    plugins: { '@typescript-eslint': typescript, boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true, project: './tsconfig.json' } },
      'boundaries/dependency-nodes': ['import', 'export', 'dynamic-import'],
      'boundaries/elements': [
        { type: 'environment', pattern: 'src/environments' },
        { type: 'main', pattern: 'src/main.ts', mode: 'file' },
        { type: 'routes', pattern: 'src/app/feature/*/*.routes.ts', capture: ['feature'], mode: 'file' },
        { type: 'app', pattern: 'src/app/app*.ts', mode: 'file' },
        { type: 'core', pattern: 'src/app/core' },
        { type: 'layout', pattern: 'src/app/layout' },
        { type: 'ui', pattern: 'src/app/ui' },
        { type: 'pattern', pattern: 'src/app/pattern/*' },
        { type: 'feature', pattern: 'src/app/feature/*', capture: ['feature'] },
      ],
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_', ignoreRestSiblings: true }],
      'boundaries/dependencies': ['error', {
        default: 'disallow',
        policies: [
          allow('main', ['app']), allow('app', ['app', 'core', 'layout', 'routes', 'environment']),
          allow('core', ['core', 'environment']), allow('layout', ['layout', 'core', 'ui', 'pattern', 'environment']),
          allow('ui', ['ui', 'environment']), allow('pattern', ['pattern', 'core', 'ui', 'environment']),
          allow(['feature', 'routes'], ['core', 'pattern', 'ui', 'environment']),
          { from: { element: { type: ['feature', 'routes'] } }, allow: { to: { element: { type: ['feature', 'routes'], captured: { feature: '{{ from.element.captured.feature }}' } } } } },
        ],
      }],
    },
  },
  // Tests may construct their subject directly; production boundaries are checked separately.
  { files: ['src/**/*.spec.ts', 'src/**/testing/**/*.ts', 'src/**/*test-data.ts', 'src/test*.ts', 'src/setup-tests.ts'], rules: { 'boundaries/dependencies': 'off', '@typescript-eslint/no-unused-vars': 'off', '@typescript-eslint/no-explicit-any': 'off' } },
];
