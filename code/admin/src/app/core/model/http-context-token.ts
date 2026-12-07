import { HttpContextToken } from '@angular/common/http';

/** Use when a request renders its own actionable error state instead of a global toast. */
export const SUPPRESS_GLOBAL_HTTP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);
