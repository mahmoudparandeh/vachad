import type { Request } from 'express';

import type { RequestWithId } from './api-response.interface';
import type { AuthenticatedUser } from './authenticated-user.interface';

/** The request shape after a successful JWT authentication. */
export type RequestWithUser = Request & RequestWithId & { user?: AuthenticatedUser };
