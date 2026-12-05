import type { Request } from 'express';

/** Log only the registered route template, never query values or path identifiers. */
export function requestRoute(request: Request): string {
  const route: unknown = request.route;
  if (route && typeof route === 'object' && 'path' in route && typeof route.path === 'string')
    return route.path;
  return '[unmatched]';
}
