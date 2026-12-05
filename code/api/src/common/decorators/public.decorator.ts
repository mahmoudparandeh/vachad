import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marks a route as publicly accessible. Phase 1 has no auth guard, but the
 * metadata is already emitted so the Phase 2 JwtAuthGuard can honour it
 * without touching existing controllers.
 */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);
