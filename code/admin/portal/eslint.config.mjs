import boundaries from 'eslint-plugin-boundaries';
import tseslint from 'typescript-eslint';
export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'src/app/core/api/generated/**',
      'src/app/core/api/contract.gen.ts',
      '.angular/**',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.ts'],
    plugins: { boundaries },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          checkUnknownLocals: true,
          policies: [
            { from: { element: { type: 'main' } }, allow: { to: { element: { type: 'app' } } } },
            {
              from: { element: { type: 'app' } },
              allow: {
                to: { element: { type: ['app', 'core', 'layout', 'ui', 'feature-routes'] } },
              },
            },
            { from: { element: { type: 'environment' } }, allow: { to: { element: { type: 'environment' } } } },
            { from: { element: { type: 'core' } }, allow: { to: { element: { type: ['core', 'environment'] } } } },
            {
              from: { element: { type: 'layout' } },
              allow: { to: { element: { type: ['layout', 'core', 'ui', 'pattern'] } } },
            },
            { from: { element: { type: 'ui' } }, allow: { to: { element: { type: 'ui' } } } },
            {
              from: { element: { type: 'pattern' } },
              allow: { to: { element: { type: ['pattern', 'core', 'ui'] } } },
            },
            {
              from: { element: { type: 'feature' } },
              allow: {
                to: [
                  { element: { type: ['core', 'ui', 'pattern'] } },
                  {
                    element: {
                      type: 'feature',
                      captured: { feature: '{{ from.element.captured.feature }}' },
                    },
                  },
                ],
              },
            },
            {
              from: { element: { type: 'feature-routes' } },
              allow: {
                to: [
                  { element: { type: ['core', 'ui', 'pattern', 'feature-routes'] } },
                  {
                    element: {
                      type: 'feature',
                      captured: { feature: '{{ from.element.captured.feature }}' },
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true, project: './tsconfig.json' } },
      'boundaries/dependency-nodes': ['import', 'dynamic-import'],
      'boundaries/ignore': ['**/*.html', '**/*.css'],
      'boundaries/elements': [
        { type: 'main', mode: 'file', pattern: 'src/main.ts' },
        { type: 'environment', pattern: 'src/environments' },
        { type: 'app', mode: 'file', pattern: 'src/app/app*.ts' },
        {
          type: 'feature-routes',
          mode: 'file',
          pattern: 'src/app/feature/*/routes/*.routes.ts',
          capture: ['feature'],
        },
        { type: 'feature-routes', mode: 'file', pattern: 'src/app/feature/*/index.ts', capture: ['feature'] },
        { type: 'feature', pattern: 'src/app/feature/*', capture: ['feature'] },
        { type: 'core', pattern: 'src/app/core' },
        { type: 'layout', pattern: 'src/app/layout' },
        { type: 'ui', pattern: 'src/app/ui' },
        { type: 'pattern', pattern: 'src/app/pattern' },
      ],
    },
  },
];
