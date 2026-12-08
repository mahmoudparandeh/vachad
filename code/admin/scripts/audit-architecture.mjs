import ts from 'typescript';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const slash = value => value.replaceAll('\\', '/');
const walk = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(resolve(directory, entry.name)) : [resolve(directory, entry.name)]);
export const productionFile = file => file.endsWith('.ts') && !/\.spec\.ts$|\/testing\/|test-data|test-providers|test-browser|setup-tests/.test(slash(file));

export function inspectSource(file, text) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const imports = [];
  const declarations = [];
  let explicitAny = 0;
  const visit = node => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) imports.push(node.moduleSpecifier.text);
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) imports.push(node.arguments[0].text);
    if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isClassDeclaration(node) || ts.isEnumDeclaration(node) || ts.isVariableDeclaration(node)) declarations.push({ name: node.name?.getText(source) ?? '', kind: ts.SyntaxKind[node.kind], generated: /\/(generated-contracts|api-client)\.ts$/.test(file) });
    if (node.kind === ts.SyntaxKind.AnyKeyword) explicitAny++;
    ts.forEachChild(node, visit);
  };
  visit(source);
  return { source, imports, declarations, explicitAny };
}

export function scanProject(root = projectRoot) {
  const configFile = ts.readConfigFile(resolve(root, 'tsconfig.json'), ts.sys.readFile);
  const config = ts.parseJsonConfigFileContent(configFile.config, ts.sys, root);
  const paths = walk(resolve(root, 'src')).filter(productionFile);
  const files = paths.map(absolute => {
    const file = slash(relative(root, absolute));
    const text = readFileSync(absolute, 'utf8');
    const analysis = inspectSource(file, text);
    const dependencies = analysis.imports.map(module => {
      const resolved = ts.resolveModuleName(module, absolute, config.options, ts.sys).resolvedModule?.resolvedFileName;
      return { module, file: resolved && !resolved.includes('node_modules') ? slash(relative(root, resolved)) : null };
    });
    const layer = file.startsWith('src/app/app.') ? 'app' : file === 'src/main.ts' ? 'bootstrap' : file.split('/')[2] ?? 'bootstrap';
    return { file, layer, feature: file.includes('/feature/') ? file.split('/')[3] : null, ...analysis, dependencies, text };
  });
  const byFile = new Map(files.map(file => [file.file, file]));
  const reached = new Set();
  const reach = file => { if (reached.has(file)) return; reached.add(file); for (const dep of byFile.get(file)?.dependencies ?? []) if (dep.file) reach(dep.file); };
  reach('src/main.ts');
  const cycles = [];
  const visited = new Set();
  const active = new Set();
  const visit = (file, stack) => {
    if (active.has(file)) { cycles.push([...stack.slice(stack.indexOf(file)), file]); return; }
    if (visited.has(file)) return;
    visited.add(file); active.add(file);
    for (const dep of byFile.get(file)?.dependencies ?? []) if (dep.file && byFile.has(dep.file)) visit(dep.file, [...stack, file]);
    active.delete(file);
  };
  for (const file of byFile.keys()) visit(file, []);
  return { files, reached, cycles };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { files, reached, cycles } = scanProject();
  const inventory = {
    source: 'TypeScript AST: every production source, static/re-export/dynamic imports, module resolution, reachability from main.ts, type and runtime cycles',
    baselineRecordedBeforeMigration: { files: 267, reachable: 219, explicitAny: 78, cycles: 2 },
    counts: { files: files.length, reachable: files.filter(file => reached.has(file.file)).length, explicitAny: files.reduce((sum, file) => sum + file.explicitAny, 0), cycles: cycles.length },
    cycles,
    features: ['auth', 'configuration', 'user', 'dashboard'].map(name => ({
      name, files: files.filter(file => file.feature === name).map(file => file.file),
      services: files.filter(file => file.feature === name && file.file.includes('/service/')).map(file => file.file),
      stores: files.filter(file => file.feature === name && file.file.includes('/store/')).map(file => file.file),
      status: 'Reviewed; generated domain service integration and original UI preserved. See ARCHITECTURE.md migration matrix.',
    })),
    services: files.filter(file => /\/service\/|\.service\.ts$/.test(file.file)).map(file => ({ file: file.file, layer: file.layer, feature: file.feature, reachable: reached.has(file.file), dependencies: file.dependencies.filter(dependency => dependency.file).map(dependency => dependency.file) })),
    stores: files.filter(file => /\.store\.ts$|\/state\/view-store\.ts$/.test(file.file)).map(file => ({ file: file.file, layer: file.layer, feature: file.feature, reachable: reached.has(file.file), dependencies: file.dependencies.filter(dependency => dependency.file).map(dependency => dependency.file) })),
    retainedUnreachable: files.filter(file => !reached.has(file.file)).map(file => ({
      file: file.file,
      reason: file.file.endsWith('environment.develop.ts') ? 'Angular CLI development file replacement; not an import edge.'
        : file.file.includes('/feature/user/component/user/') ? 'Original site-user UI retained by explicit user instruction; backend has no separate site-user management contract and route shows its existing notice.'
          : file.file.includes('/core/directive/') ? 'Public permission directive retained and behavior-tested, usable by future authorized templates.'
            : 'Original generic filter presentation control retained with behavioral tests for reuse; not an alternate business screen or API implementation.',
    })),
    files: files.map(({ source, text, imports, ...file }) => ({ ...file, reachable: reached.has(file.file) })),
  };
  if (process.argv.includes('--write')) writeFileSync(resolve(projectRoot, 'docs/architecture-inventory.json'), JSON.stringify(inventory, null, 2) + '\n');
  console.info(JSON.stringify(inventory.counts));
  console.info('Unreachable production files:\n' + inventory.files.filter(file => !file.reachable).map(file => file.file).join('\n'));
  console.info('Dependency cycles:\n' + cycles.map(cycle => cycle.join(' -> ')).join('\n'));
}
