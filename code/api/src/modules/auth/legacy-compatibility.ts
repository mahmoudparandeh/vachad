import type { AuthConfig } from '@config/configuration';

export function legacyCutoff(config: AuthConfig): number | null {
  return config.legacyCutoff ? Date.parse(config.legacyCutoff) : null;
}
export function legacyTokenAllowed(
  payload: { iat?: unknown; exp?: unknown },
  config: AuthConfig,
  maxLifetime: number,
): boolean {
  const cutoff = legacyCutoff(config);
  return (
    cutoff !== null &&
    Number.isSafeInteger(payload.iat) &&
    Number.isSafeInteger(payload.exp) &&
    Number(payload.iat) * 1000 <= cutoff &&
    Number(payload.exp) > Number(payload.iat) &&
    Number(payload.exp) - Number(payload.iat) <= maxLifetime &&
    Number(payload.exp) * 1000 <= cutoff + maxLifetime * 1000
  );
}
export function legacyProofAllowed(
  createdAt: Date,
  expiresAt: Date,
  config: AuthConfig,
  maxLifetime: number,
): boolean {
  const cutoff = legacyCutoff(config);
  return (
    cutoff !== null &&
    createdAt.getTime() <= cutoff &&
    expiresAt.getTime() <= cutoff + maxLifetime * 1000 &&
    expiresAt.getTime() - createdAt.getTime() <= maxLifetime * 1000 + 1000
  );
}
