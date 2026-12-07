export type ConfirmVariant = 'default' | 'danger';

export interface ConfirmConfig {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
}

export type ResolvedConfirmConfig = Required<Omit<ConfirmConfig, 'message'>> &
  Pick<ConfirmConfig, 'message'>;

/** What the content component receives, independent of modal or drawer */
export interface ConfirmContext {
  config: ResolvedConfirmConfig;
  close: (result: boolean) => void;
}
