export interface AccessRequirement {
  permissions?: string[];
  roles?: string[];
  /** any: one satisfied requirement is enough (default). all: every one must be satisfied. */
  match?: MatchMode;
}

export type MatchMode = 'any' | 'all';
