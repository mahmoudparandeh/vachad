import { Directive } from '@angular/core';

/**
 * Small styling directives so the Tailwind classes live in one place.
 * Brand tokens (`brand`, `brand-hover`) are defined once in the global styles.css via @theme.
 */

/** Text input: 44px touch target, LTR digits, brand focus ring. */
@Directive({
  selector: 'input[authInput]',
  host: {
    class:
      'h-11 rounded-lg border-slate-300 text-base [direction:ltr] ' +
      'transition-colors duration-200 motion-reduce:transition-none ' +
      'hover:border-slate-400 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none',
  },
})
export class AuthInput {}

/** Full-width primary action (use together with `nz-button nzType="primary"` for the loading state). */
@Directive({
  selector: 'button[authPrimary]',
  host: {
    class:
      'h-11 w-full rounded-lg border-brand bg-brand text-base font-semibold text-white ' +
      'transition-colors duration-200 motion-reduce:transition-none ' +
      'hover:border-brand-hover hover:bg-brand-hover hover:text-white ' +
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
  },
})
export class AuthPrimaryButton {}

/** Text-style action. Real <button>/<a> so it is keyboard-focusable. */
@Directive({
  selector: 'button[authLink], a[authLink]',
  host: {
    class:
      'inline-flex min-h-11 cursor-pointer items-center rounded-md px-2 text-sm font-medium text-brand ' +
      'underline-offset-4 transition-colors duration-200 motion-reduce:transition-none hover:underline ' +
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ' +
      'disabled:cursor-not-allowed disabled:text-slate-500 disabled:no-underline',
  },
})
export class AuthLinkButton {}
