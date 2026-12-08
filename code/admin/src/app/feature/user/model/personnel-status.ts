import type { ApiOperations } from '../../../core/api/generated-contracts';

/** Status value unions are derived directly from the personnel API operations. */
export type PersonnelStatus = NonNullable<ApiOperations['GET /personnel']['query']['status']>;
export type OrganizationStatus = NonNullable<ApiOperations['GET /personnel']['query']['organizationalStatus']>;
