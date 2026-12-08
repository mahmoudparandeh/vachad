import ts from 'typescript';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanProject, inspectSource } from './audit-architecture.mjs';

export function checkFile(file, text) {
  const { source, imports, declarations, explicitAny } = inspectSource(file, text);
  const violations = [];
  const store = /\/store\/|\/state\//.test(file);
  const component = /\/component\/|\/page\/|\/ui\/|\/layout\//.test(file);
  const apiService = /\/core\/(?:access-control|companies|people|references|files)\/.*service\.ts$|\/core\/auth\/auth.service.ts$/.test(file);
  if ((store || component) && imports.includes('@angular/common/http')) violations.push('HTTP in component/store');
  if (store && imports.some(path => /api-client|http-transport|query-builder/.test(path))) violations.push('Store depends on transport details');
  if (!file.endsWith('/core/api/api-client.ts') && imports.some(path => path.endsWith('/http-transport'))) violations.push('Transport is private to the generated client');
  if (!apiService && !store && imports.some(path => path.endsWith('/api-client'))) violations.push('Generated client belongs to central API services');
  if (explicitAny) violations.push('Explicit any in production');
  if (!file.endsWith('/core/api/http-transport.ts') && imports.includes('@angular/common/http')) {
    const http = source.statements.filter(ts.isImportDeclaration).filter(node => node.moduleSpecifier.text === '@angular/common/http').map(node => node.importClause?.getText(source) ?? '').join(' ');
    if (/\bHttpClient\b/.test(http)) violations.push('HTTP bypasses generated client');
  }
  if (!file.includes('/core/api/') && declarations.some(declaration => /(?:Request|Response|Input|Envelope)Dto$/.test(declaration.name))) violations.push('Backend DTO must be generated');
  if (apiService && !imports.some(path => path.endsWith('/api-client'))) violations.push('API service bypasses generated client');
  const visit = node => {
    if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
      const name = ts.isIdentifier(node.expression) ? node.expression.text : ts.isPropertyAccessExpression(node.expression) ? node.expression.name.text : '';
      if (['fetch', 'XMLHttpRequest'].includes(name)) violations.push('Raw network call');
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return [...new Set(violations)];
}

export function checkDependency(from, to) {
  if (!from.startsWith('src/app/') || !to.startsWith('src/app/')) return null;
  const source = from.split('/')[2]; const target = to.split('/')[2];
  const allowed = {
    core: ['core'], ui: ['ui'], layout: ['layout', 'core', 'ui', 'pattern'],
    pattern: ['pattern', 'core', 'ui'], feature: ['feature', 'core', 'ui', 'pattern'],
  };
  if (allowed[source] && !allowed[source].includes(target)) return `Layer ${source} cannot depend on ${target}`;
  if (source === 'feature' && target === 'feature' && from.split('/')[3] !== to.split('/')[3]) return 'Sibling features cannot import each other';
  if (source.startsWith('app.') && target === 'feature' && !to.endsWith('.routes.ts')) return 'App can depend only on lazy feature routes';
  return null;
}

export function verifyProject() {
  const audit = scanProject();
  const violations = audit.files.flatMap(file => checkFile(file.file, file.text).map(message => `${file.file}: ${message}`));
  for (const file of audit.files) {
    for (const dependency of file.dependencies) {
      const error = dependency.file && checkDependency(file.file, dependency.file);
      if (error) violations.push(`${file.file} -> ${dependency.file}: ${error}`);
    }
  }
  for (const cycle of audit.cycles) violations.push('Cycle: ' + cycle.join(' -> '));
  return { files: audit.files.length, violations, cycles: audit.cycles.length };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = verifyProject();
  if (result.violations.length) { console.error(result.violations.join('\n')); process.exitCode = 1; }
  console.info(`Architecture: ${result.files} files, ${result.cycles} cycles, ${result.violations.length} violations.`);
}
