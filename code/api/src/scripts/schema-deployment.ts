/** Explicit safe entry point for fresh and existing databases; importing never deploys. */
import { config } from 'dotenv';
import { resolve } from 'node:path';
import { deployIdentity, validateTarget } from './identity-deployment';
import { deployRoles } from './multi-role-deployment';
import { deployRoleStatus } from './role-status-deployment';
import { deploySms } from './sms-deployment';

async function main() {
  const args = process.argv.slice(2);
  const value = (flag: string): string => {
    const index = args.indexOf(flag);
    const result = index >= 0 ? args[index + 1] : undefined;
    if (!result || result.startsWith('--')) throw new Error(`Missing value for ${flag}`);
    return result;
  };
  const target = args.includes('--target') ? value('--target') : undefined;
  if (target !== 'isolated' && target !== 'development') throw new Error('--target is required');
  if (!args.includes('--env') || !args.includes('--evidence'))
    throw new Error('Explicit --env and --evidence paths are required');
  if (!args.includes('--execute') || !args.includes('--code-and-tests-verified'))
    throw new Error('Full deployment requires --execute and --code-and-tests-verified');
  const parsed = config({ path: value('--env'), processEnv: {}, quiet: true }).parsed;
  const connectionString = parsed?.TEST_DATABASE_URL ?? parsed?.DATABASE_URL;
  if (!connectionString) throw new Error('Explicit database configuration is required');
  const localPostgres = args.includes('--local-postgres');
  const issuerStopped = args.includes('--issuer-stopped');
  validateTarget(connectionString, target, localPostgres);
  if (target === 'development' && !issuerStopped)
    throw new Error('Stop the identified issuer first');
  const evidencePath = resolve(value('--evidence'));
  await deployIdentity(connectionString, {
    target,
    localPostgres,
    issuerStopped,
    evidencePath: evidencePath + '.identity.json',
    ...(parsed?.AUTH_LEGACY_CUTOFF ? { cutoff: parsed.AUTH_LEGACY_CUTOFF } : {}),
  });
  await deployRoles(connectionString, {
    target,
    localPostgres,
    issuerStopped,
    evidencePath: evidencePath + '.roles.json',
    contract: true,
    codeVerified: true,
  });
  const status = await deployRoleStatus(connectionString, { target, localPostgres, issuerStopped });
  const sms = await deploySms(connectionString, { target, localPostgres });
  process.stdout.write(JSON.stringify({ phase: 'schema-verified', ...status, sms }) + '\n');
}
if (require.main === module)
  main().catch(() => {
    process.stderr.write(
      'Safe schema deployment failed; inspect configuration/history privately; do not retry blindly\n',
    );
    process.exitCode = 1;
  });
