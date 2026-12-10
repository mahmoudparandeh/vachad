import { defineConfig } from '@hey-api/openapi-ts';

export default defineConfig({
  input: '../../api/openapi.json',
  output: 'src/app/core/api/generated',
  plugins: ['@hey-api/typescript', '@hey-api/client-angular', '@hey-api/sdk'],
});
