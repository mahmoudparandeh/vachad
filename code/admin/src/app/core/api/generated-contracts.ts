// این فایل از OpenAPI تولید می‌شود؛ تغییر مستقیم ندهید.
// SHA256: 78eef4c0a2495ef41849161a5b7d207439c33aadbd2a767acd6251e6e116afcf
export type ApiErrorDetailDto = { "field": string; "message": string; };
export type ApiErrorResponseDto = { "success": boolean; "message": string; "errors": Array<ApiErrorDetailDto>; "code": string; "timestamp": string; "path": string; };
export type UserRoleSummaryDto = { "id": string; "name": string; "slug": string; };
export type RoleSelectionResponseDto = { "requiresRoleSelection": true; "selectionToken": string; "roles": Array<UserRoleSummaryDto>; "expiresIn": number; };
export type RoleSelectionEnvelopeDto = { "success": boolean; "message": string; "data": RoleSelectionResponseDto; };
export type IdentifyDto = { "nationalCode": string; };
export type IdentifyResponseDto = { "flow": "CONTINUE"; "methods": Array<string>; };
export type IdentifyEnvelopeDto = { "success": boolean; "message": string; "data": IdentifyResponseDto; };
export type OtpRequestResponseDto = { "expiresIn": number; "resendAfter": number; };
export type OtpRequestEnvelopeDto = { "success": boolean; "message": string; "data": OtpRequestResponseDto; };
export type VerifyOtpDto = { "nationalCode": string; "code": string; };
export type ChallengeResponseDto = { "challenge": string; "expiresIn": number; };
export type ChallengeEnvelopeDto = { "success": boolean; "message": string; "data": ChallengeResponseDto; };
export type SetPasswordDto = { "nationalCode": string; "challenge": string; "password": string; };
export type TokenResponseDto = { "accessToken": string; "refreshToken": string; "tokenType": "Bearer"; "expiresIn": number; };
export type TokenEnvelopeDto = { "success": boolean; "message": string; "data": TokenResponseDto; };
export type PasswordLoginDto = { "nationalCode": string; "password": string; };
export type MessageEnvelopeDto = { "success": boolean; "message": string; "data": (unknown) | null; };
export type RefreshDto = { "refreshToken": string; };
export type UserAvatarDto = { "id": string; "url": string; "mimeType": string; "size": (number | string); };
export type MeResponseDto = { "accountType": "ADMIN"; "personId": string; "id": string; "firstName": string; "lastName": string; "nationalCode": string; "phone": (string) | null; "status": "ACTIVE"; "hasPassword": boolean; "activeRole": UserRoleSummaryDto; "roles": Array<UserRoleSummaryDto>; "sessionId": string; "permissions": Array<string>; "avatar": (UserAvatarDto) | null; };
export type MeEnvelopeDto = { "success": boolean; "message": string; "data": MeResponseDto; };
export type WebsiteMeResponseDto = { "id": string; "accountType": "WEBSITE"; "personId": string; "firstName": string; "lastName": string; "nationalCode": string; "phone": (string) | null; "status": "ACTIVE"; "hasPassword": boolean; };
export type WebsiteMeEnvelopeDto = { "success": boolean; "message": string; "data": WebsiteMeResponseDto; };
export type SelectRoleDto = { "roleId": string; "selectionToken": string; };
export type AuthenticatedAccountDto = { "id": string; "personId": string; "firstName": string; "lastName": string; };
export type AuthenticatedResponseDto = { "accessToken": string; "refreshToken": string; "tokenType": "Bearer"; "expiresIn": number; "authenticated": true; "activeRole": UserRoleSummaryDto; "permissions": Array<string>; "user": AuthenticatedAccountDto; };
export type AuthenticatedEnvelopeDto = { "success": boolean; "message": string; "data": AuthenticatedResponseDto; };
export type AvailableRolesEnvelopeDto = { "success": boolean; "message": string; "data": Array<UserRoleSummaryDto>; };
export type SwitchRoleDto = { "roleId": string; };
export type FileResponseDto = { "id": string; "originalName": string; "filename": string; "mimeType": string; "extension": string; "size": (number | string); "visibility": "PUBLIC" | "PRIVATE"; "ownerId"?: (unknown) | null; "url": string; "createdAt": string; };
export type FileResponseEnvelopeDto = { "success": boolean; "message": string; "data": FileResponseDto; };
export type CreateRoleDto = { "status"?: boolean; "name": string; "slug": string; "description"?: string; };
export type RoleResponseDto = { "id": string; "name": string; "slug": string; "status": boolean; "description"?: (unknown) | null; "isSystem": boolean; "createdAt": string; "updatedAt": string; };
export type RoleResponseEnvelopeDto = { "success": boolean; "message": string; "data": RoleResponseDto; };
export type PaginationMetaDto = { "page": number; "limit": number; "total": number; "totalPages": number; };
export type RoleListResponseDto = { "items": Array<RoleResponseDto>; "meta": PaginationMetaDto; };
export type RoleListResponseEnvelopeDto = { "success": boolean; "message": string; "data": RoleListResponseDto; };
export type PermissionResponseDto = { "id": string; "name": string; "slug": string; "description"?: (unknown) | null; "createdAt": string; "updatedAt": string; };
export type RoleDetailResponseDto = { "id": string; "name": string; "slug": string; "status": boolean; "description"?: (unknown) | null; "isSystem": boolean; "createdAt": string; "updatedAt": string; "permissions": Array<PermissionResponseDto>; };
export type RoleDetailResponseEnvelopeDto = { "success": boolean; "message": string; "data": RoleDetailResponseDto; };
export type UpdateRoleDto = { "status"?: boolean; "name"?: string; "slug"?: string; "description"?: string; };
export type RolePermissionsResponseDto = { "roleId": string; "permissions": Array<PermissionResponseDto>; };
export type RolePermissionsResponseEnvelopeDto = { "success": boolean; "message": string; "data": RolePermissionsResponseDto; };
export type AssignPermissionsDto = { "permissionIds": Array<string>; };
export type PermissionListResponseEnvelopeDto = { "success": boolean; "message": string; "data": Array<PermissionResponseDto>; };
export type CreateUserDto = { "roleIds"?: Array<string>; "roleId"?: string; "firstName": string; "lastName": string; "nationalCode": string; "phone": string; "status"?: "ACTIVE" | "INACTIVE"; };
export type UpdateUserDto = { "roleIds"?: Array<string>; "roleId"?: string; "removeAvatar"?: boolean; "firstName"?: string; "lastName"?: string; "nationalCode"?: string; "phone"?: string; };
export type PersonInputDto = { "nationalCode": string; "firstName": string; "lastName": string; "fatherName"?: (string) | null; "phone"?: (string) | null; "gender"?: ("MALE" | "FEMALE" | "OTHER" | "NOT_SPECIFIED") | null; "birthDate"?: (string) | null; };
export type UserInputDto = { "roleIds"?: Array<string>; "roleId"?: string; "status"?: "ACTIVE" | "INACTIVE"; "avatarFileId"?: (string) | null; };
export type CreateUnifiedUserDto = { "person": PersonInputDto; "user": UserInputDto; "personId"?: string; };
export type UpdatePersonInputDto = { "nationalCode"?: string; "firstName"?: string; "lastName"?: string; "fatherName"?: (string) | null; "phone"?: (string) | null; "gender"?: ("MALE" | "FEMALE" | "OTHER" | "NOT_SPECIFIED") | null; "birthDate"?: (string) | null; };
export type UpdateUserInputDto = { "roleIds"?: Array<string>; "roleId"?: string; "status"?: "ACTIVE" | "INACTIVE"; "avatarFileId"?: (string) | null; "removeAvatar"?: boolean; };
export type UpdateUnifiedUserDto = { "person"?: UpdatePersonInputDto; "user"?: UpdateUserInputDto; };
export type PersonResponseDto = { "id": string; "firstName": string; "lastName": string; "nationalCode": string; "fatherName": (string) | null; "phone": (string) | null; "gender": ("MALE" | "FEMALE" | "OTHER" | "NOT_SPECIFIED") | null; "birthDate": (string) | null; };
export type UserResponseDto = { "person": PersonResponseDto; "hasPassword": boolean; "id": string; "firstName": string; "lastName": string; "nationalCode": string; "phone": (string) | null; "status": "ACTIVE" | "INACTIVE"; "roles": Array<UserRoleSummaryDto>; "avatar"?: (UserAvatarDto) | null; "createdAt": string; "updatedAt": string; "deletedAt"?: (unknown) | null; };
export type UserResponseEnvelopeDto = { "success": boolean; "message": string; "data": UserResponseDto; };
export type UserListResponseDto = { "items": Array<UserResponseDto>; "meta": PaginationMetaDto; };
export type UserListResponseEnvelopeDto = { "success": boolean; "message": string; "data": UserListResponseDto; };
export type ChangeUserStatusDto = { "status": "ACTIVE" | "INACTIVE"; };
export type PersonLookupDto = { "nationalCode": string; };
export type PersonLookupResponseDto = { "exists": boolean; "person": (PersonResponseDto) | null; };
export type PersonLookupEnvelopeDto = { "success": boolean; "message": string; "data": PersonLookupResponseDto; };
export type HealthDatabaseDto = { "status": "up" | "down"; "latencyMs": number; };
export type HealthDataDto = { "status": string; "uptime": number; "timestamp": string; "version": string; "database": HealthDatabaseDto; };
export type HealthResponseDto = { "success": boolean; "message": string; "data": HealthDataDto; };
export type CreateReferenceDto = { "name": string; "parentId"?: (string) | null; "status"?: boolean; };
export type ReferenceResponseDto = { "id": string; "name": string; "parentId": (string) | null; "status": boolean; "createdAt": string; "updatedAt": string; "children"?: Array<ReferenceResponseDto>; };
export type ReferenceResponseEnvelopeDto = { "success": boolean; "message": string; "data": ReferenceResponseDto; };
export type ReferenceListResponseDto = { "items": Array<ReferenceResponseDto>; "meta": PaginationMetaDto; };
export type ReferenceListResponseEnvelopeDto = { "success": boolean; "message": string; "data": ReferenceListResponseDto; };
export type ReferenceAllResponseDto = { "items": Array<ReferenceResponseDto>; };
export type ReferenceAllResponseEnvelopeDto = { "success": boolean; "message": string; "data": ReferenceAllResponseDto; };
export type UpdateReferenceDto = { "name"?: string; "parentId"?: (string) | null; "status"?: boolean; };
export type CreateCompanyDto = { "phone"?: (string) | null; "status"?: boolean; "representatives"?: Array<string>; "name": string; "type": "TYPE_1" | "TYPE_2" | "TYPE_3" | "TYPE_4"; "parentId"?: (string) | null; };
export type CompanyBasicDto = { "id": string; "name": string; "type": "TYPE_1" | "TYPE_2" | "TYPE_3" | "TYPE_4"; "parentId": (string) | null; "phone": (string) | null; "status": boolean; "createdAt": string; "updatedAt": string; "deletedAt": (string) | null; };
export type CompanyRepresentativeDto = { "id": string; "firstName": string; "lastName": string; };
export type CompanyResponseDto = { "id": string; "name": string; "type": "TYPE_1" | "TYPE_2" | "TYPE_3" | "TYPE_4"; "parentId": (string) | null; "phone": (string) | null; "status": boolean; "createdAt": string; "updatedAt": string; "deletedAt": (string) | null; "parent": (CompanyBasicDto) | null; "representatives": Array<CompanyRepresentativeDto>; };
export type CompanyEnvelopeDto = { "success": boolean; "message": string; "data": CompanyResponseDto; };
export type CompanyListDto = { "items": Array<CompanyResponseDto>; "meta": PaginationMetaDto; };
export type CompanyListEnvelopeDto = { "success": boolean; "message": string; "data": CompanyListDto; };
export type CompanyAllEnvelopeDto = { "success": boolean; "message": string; "data": Array<CompanyResponseDto>; };
export type CompanyTypeBasedDto = { "1": Array<CompanyResponseDto>; "2": Array<CompanyResponseDto>; "3": Array<CompanyResponseDto>; "4": Array<CompanyResponseDto>; };
export type CompanyTypeBasedEnvelopeDto = { "success": boolean; "message": string; "data": CompanyTypeBasedDto; };
export type UpdateCompanyDto = { "phone"?: (string) | null; "status"?: boolean; "representatives"?: Array<string>; "name"?: string; "type"?: "TYPE_1" | "TYPE_2" | "TYPE_3" | "TYPE_4"; "parentId"?: (string) | null; };
export type CreatePersonnelDto = { "cityId"?: (string) | null; "unitId"?: (string) | null; "positionId"?: (string) | null; "fieldId"?: (string) | null; "status"?: "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "organizationalStatus"?: "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "companyId": string; "personnelCode": string; "personId": string; };
export type UpdatePersonnelDto = { "cityId"?: (string) | null; "unitId"?: (string) | null; "positionId"?: (string) | null; "fieldId"?: (string) | null; "status"?: "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "organizationalStatus"?: "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "companyId"?: string; "personnelCode"?: string; };
export type PersonnelInputDto = { "cityId"?: (string) | null; "unitId"?: (string) | null; "positionId"?: (string) | null; "fieldId"?: (string) | null; "status"?: "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "organizationalStatus"?: "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "companyId": string; "personnelCode": string; };
export type CreateUnifiedPersonnelDto = { "person": PersonInputDto; "personnel": PersonnelInputDto; "personId"?: string; };
export type UpdateUnifiedPersonnelDto = { "person"?: UpdatePersonInputDto; "personnel"?: UpdatePersonnelDto; };
export type PersonnelPersonDto = { "id": string; "firstName": string; "lastName": string; "nationalCode": string; "phone": (string) | null; "fatherName": (string) | null; "gender": ("MALE" | "FEMALE" | "OTHER" | "NOT_SPECIFIED") | null; "birthDate": (string) | null; };
export type PersonnelCompanyDto = { "id": string; "name": string; "type": "TYPE_1" | "TYPE_2" | "TYPE_3" | "TYPE_4"; };
export type PersonnelReferenceDto = { "id": string; "name": string; };
export type PersonnelResponseDto = { "id": string; "personId": string; "companyId": string; "personnelCode": string; "cityId": (string) | null; "unitId": (string) | null; "positionId": (string) | null; "fieldId": (string) | null; "status": "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "organizationalStatus": "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "createdAt": string; "updatedAt": string; "person": PersonnelPersonDto; "company": PersonnelCompanyDto; "city": (PersonnelReferenceDto) | null; "unit": (PersonnelReferenceDto) | null; "position": (PersonnelReferenceDto) | null; "field": (PersonnelReferenceDto) | null; };
export type PersonnelEnvelopeDto = { "success": boolean; "message": string; "data": PersonnelResponseDto; };
export type PersonnelListDto = { "items": Array<PersonnelResponseDto>; "meta": PaginationMetaDto; };
export type PersonnelListEnvelopeDto = { "success": boolean; "message": string; "data": PersonnelListDto; };
export type PersonnelAllEnvelopeDto = { "success": boolean; "message": string; "data": Array<PersonnelResponseDto>; };
export type CreateCompanionDto = { "parentId": string; "cityId"?: (string) | null; "relationship": "CHILD" | "FATHER" | "MOTHER" | "SPOUSE"; "personId": string; };
export type UpdateCompanionDto = { "parentId"?: string; "cityId"?: (string) | null; "relationship"?: "CHILD" | "FATHER" | "MOTHER" | "SPOUSE"; };
export type PersonnelCompanionInputDto = { "parentId": string; "cityId"?: (string) | null; "relationship": "CHILD" | "FATHER" | "MOTHER" | "SPOUSE"; };
export type CreateUnifiedCompanionDto = { "person": PersonInputDto; "companion": PersonnelCompanionInputDto; "personId"?: string; };
export type UpdateUnifiedCompanionDto = { "person"?: UpdatePersonInputDto; "companion"?: UpdateCompanionDto; };
export type CompanionPersonDto = { "id": string; "firstName": string; "lastName": string; "nationalCode": string; "phone": (string) | null; "fatherName": (string) | null; "gender": ("MALE" | "FEMALE" | "OTHER" | "NOT_SPECIFIED") | null; "birthDate": (string) | null; };
export type CompanionParentDto = { "id": string; "personnelCode": string; "companyId": string; };
export type CompanionResponseDto = { "id": string; "parentId": string; "personId": string; "cityId": (string) | null; "relationship": "CHILD" | "FATHER" | "MOTHER" | "SPOUSE"; "createdAt": string; "updatedAt": string; "person": CompanionPersonDto; "parent": CompanionParentDto; "city": (PersonnelReferenceDto) | null; };
export type CompanionEnvelopeDto = { "success": boolean; "message": string; "data": CompanionResponseDto; };
export type CompanionListDto = { "items": Array<CompanionResponseDto>; "meta": PaginationMetaDto; };
export type CompanionListEnvelopeDto = { "success": boolean; "message": string; "data": CompanionListDto; };
export type CompanionAllEnvelopeDto = { "success": boolean; "message": string; "data": Array<CompanionResponseDto>; };
export interface ApiOperations {
  "POST /auth/identify": { body: IdentifyDto; multipart: never; response: IdentifyEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/identify": { body: IdentifyDto; multipart: never; response: IdentifyEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/first-login/request-otp": { body: IdentifyDto; multipart: never; response: OtpRequestEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/first-login/request-otp": { body: IdentifyDto; multipart: never; response: OtpRequestEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/first-login/verify-otp": { body: VerifyOtpDto; multipart: never; response: ChallengeEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/first-login/verify-otp": { body: VerifyOtpDto; multipart: never; response: ChallengeEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/first-login/set-password": { body: SetPasswordDto; multipart: never; response: RoleSelectionEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/first-login/set-password": { body: SetPasswordDto; multipart: never; response: RoleSelectionEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/login/password": { body: PasswordLoginDto; multipart: never; response: RoleSelectionEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/login/password": { body: PasswordLoginDto; multipart: never; response: RoleSelectionEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/forgot-password/request-otp": { body: IdentifyDto; multipart: never; response: OtpRequestEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/forgot-password/request-otp": { body: IdentifyDto; multipart: never; response: OtpRequestEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/forgot-password/verify-otp": { body: VerifyOtpDto; multipart: never; response: ChallengeEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/forgot-password/verify-otp": { body: VerifyOtpDto; multipart: never; response: ChallengeEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/forgot-password/reset": { body: SetPasswordDto; multipart: never; response: MessageEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/forgot-password/reset": { body: SetPasswordDto; multipart: never; response: MessageEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/refresh": { body: RefreshDto; multipart: never; response: (RoleSelectionEnvelopeDto | TokenEnvelopeDto); query: {  }; params: {  } };
  "POST /admin/auth/refresh": { body: RefreshDto; multipart: never; response: (RoleSelectionEnvelopeDto | TokenEnvelopeDto); query: {  }; params: {  } };
  "POST /auth/login/otp/request": { body: IdentifyDto; multipart: never; response: OtpRequestEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/login/otp/request": { body: IdentifyDto; multipart: never; response: OtpRequestEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/login/otp/verify": { body: VerifyOtpDto; multipart: never; response: (RoleSelectionEnvelopeDto | ChallengeEnvelopeDto); query: {  }; params: {  } };
  "POST /admin/auth/login/otp/verify": { body: VerifyOtpDto; multipart: never; response: (RoleSelectionEnvelopeDto | ChallengeEnvelopeDto); query: {  }; params: {  } };
  "POST /auth/logout": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/logout": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/logout-all": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/logout-all": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: {  } };
  "GET /auth/me": { body: never; multipart: never; response: MeEnvelopeDto; query: {  }; params: {  } };
  "GET /admin/auth/me": { body: never; multipart: never; response: MeEnvelopeDto; query: {  }; params: {  } };
  "GET /website/auth/me": { body: never; multipart: never; response: WebsiteMeEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/identify": { body: IdentifyDto; multipart: never; response: IdentifyEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/first-login/request-otp": { body: IdentifyDto; multipart: never; response: OtpRequestEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/first-login/verify-otp": { body: VerifyOtpDto; multipart: never; response: ChallengeEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/first-login/set-password": { body: SetPasswordDto; multipart: never; response: TokenEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/login/password": { body: PasswordLoginDto; multipart: never; response: TokenEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/forgot-password/request-otp": { body: IdentifyDto; multipart: never; response: OtpRequestEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/forgot-password/verify-otp": { body: VerifyOtpDto; multipart: never; response: ChallengeEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/forgot-password/reset": { body: SetPasswordDto; multipart: never; response: MessageEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/refresh": { body: RefreshDto; multipart: never; response: TokenEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/login/otp/request": { body: IdentifyDto; multipart: never; response: OtpRequestEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/login/otp/verify": { body: VerifyOtpDto; multipart: never; response: (TokenEnvelopeDto | ChallengeEnvelopeDto); query: {  }; params: {  } };
  "POST /website/auth/logout": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: {  } };
  "POST /website/auth/logout-all": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/select-role": { body: SelectRoleDto; multipart: never; response: AuthenticatedEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/select-role": { body: SelectRoleDto; multipart: never; response: AuthenticatedEnvelopeDto; query: {  }; params: {  } };
  "GET /auth/available-roles": { body: never; multipart: never; response: AvailableRolesEnvelopeDto; query: {  }; params: {  } };
  "GET /admin/auth/available-roles": { body: never; multipart: never; response: AvailableRolesEnvelopeDto; query: {  }; params: {  } };
  "POST /auth/switch-role": { body: SwitchRoleDto; multipart: never; response: AuthenticatedEnvelopeDto; query: {  }; params: {  } };
  "POST /admin/auth/switch-role": { body: SwitchRoleDto; multipart: never; response: AuthenticatedEnvelopeDto; query: {  }; params: {  } };
  "POST /files": { body: { "file": Blob; "visibility"?: "PUBLIC" | "PRIVATE"; }; multipart: never; response: FileResponseEnvelopeDto; query: {  }; params: {  } };
  "GET /files/public/{filename}": { body: never; multipart: never; response: Blob; query: {  }; params: { "filename": string; } };
  "GET /files/private/{id}": { body: never; multipart: never; response: Blob; query: {  }; params: { "id": string; } };
  "DELETE /files/{id}": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: { "id": string; } };
  "POST /roles": { body: CreateRoleDto; multipart: never; response: RoleResponseEnvelopeDto; query: {  }; params: {  } };
  "GET /roles": { body: never; multipart: never; response: RoleListResponseEnvelopeDto; query: { "page"?: number; "limit"?: number; "status"?: boolean; "search"?: string; "sortBy"?: "name" | "slug" | "createdAt" | "updatedAt"; "sortOrder"?: "asc" | "desc"; }; params: {  } };
  "GET /roles/{id}": { body: never; multipart: never; response: RoleDetailResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "PATCH /roles/{id}": { body: UpdateRoleDto; multipart: never; response: RoleDetailResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "DELETE /roles/{id}": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: { "id": string; } };
  "GET /roles/{id}/permissions": { body: never; multipart: never; response: RolePermissionsResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "POST /roles/{id}/permissions": { body: AssignPermissionsDto; multipart: never; response: RolePermissionsResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "DELETE /roles/{id}/permissions/{permissionId}": { body: never; multipart: never; response: RolePermissionsResponseEnvelopeDto; query: {  }; params: { "id": string; "permissionId": string; } };
  "GET /permissions": { body: never; multipart: never; response: PermissionListResponseEnvelopeDto; query: { "search"?: string; }; params: {  } };
  "POST /users": { body: (CreateUnifiedUserDto | CreateUserDto & { "avatar"?: Blob; }); multipart: { "roleIds"?: Array<string>; "roleId"?: string; "firstName": string; "lastName": string; "nationalCode": string; "phone": string; "status"?: "ACTIVE" | "INACTIVE"; "avatar"?: Blob; }; response: UserResponseEnvelopeDto; query: {  }; params: {  } };
  "GET /users": { body: never; multipart: never; response: UserListResponseEnvelopeDto; query: { "page"?: number; "limit"?: number; "search"?: string; "status"?: "ACTIVE" | "INACTIVE"; "roleId"?: string; "deleted"?: "exclude" | "include" | "only"; "sortBy"?: "createdAt" | "firstName" | "lastName" | "status"; "sortOrder"?: "asc" | "desc"; }; params: {  } };
  "GET /users/{id}": { body: never; multipart: never; response: UserResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "PATCH /users/{id}": { body: (UpdateUnifiedUserDto | UpdateUserDto); multipart: { "roleIds"?: Array<string>; "roleId"?: string; "removeAvatar"?: boolean; "firstName"?: string; "lastName"?: string; "nationalCode"?: string; "phone"?: string; "avatar"?: Blob; }; response: UserResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "DELETE /users/{id}": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: { "id": string; } };
  "PATCH /users/{id}/status": { body: ChangeUserStatusDto; multipart: never; response: UserResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "POST /users/{id}/restore": { body: never; multipart: never; response: UserResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "POST /persons/lookup": { body: PersonLookupDto; multipart: never; response: PersonLookupEnvelopeDto; query: {  }; params: {  } };
  "GET /health": { body: never; multipart: never; response: HealthResponseDto; query: {  }; params: {  } };
  "POST /cities": { body: CreateReferenceDto; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: {  } };
  "GET /cities": { body: never; multipart: never; response: ReferenceListResponseEnvelopeDto; query: { "search"?: string; "status"?: boolean; "parentId"?: string; "hierarchical"?: boolean; "sortBy"?: "name" | "createdAt"; "sortOrder"?: "asc" | "desc"; "page"?: number; "limit"?: number; }; params: {  } };
  "GET /cities/all": { body: never; multipart: never; response: ReferenceAllResponseEnvelopeDto; query: { "search"?: string; "status"?: boolean; "parentId"?: string; "hierarchical"?: boolean; "sortBy"?: "name" | "createdAt"; "sortOrder"?: "asc" | "desc"; }; params: {  } };
  "GET /cities/{id}": { body: never; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "PATCH /cities/{id}": { body: UpdateReferenceDto; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "DELETE /cities/{id}": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: { "id": string; } };
  "POST /units": { body: CreateReferenceDto; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: {  } };
  "GET /units": { body: never; multipart: never; response: ReferenceListResponseEnvelopeDto; query: { "search"?: string; "status"?: boolean; "parentId"?: string; "hierarchical"?: boolean; "sortBy"?: "name" | "createdAt"; "sortOrder"?: "asc" | "desc"; "page"?: number; "limit"?: number; }; params: {  } };
  "GET /units/all": { body: never; multipart: never; response: ReferenceAllResponseEnvelopeDto; query: { "search"?: string; "status"?: boolean; "parentId"?: string; "hierarchical"?: boolean; "sortBy"?: "name" | "createdAt"; "sortOrder"?: "asc" | "desc"; }; params: {  } };
  "GET /units/{id}": { body: never; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "PATCH /units/{id}": { body: UpdateReferenceDto; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "DELETE /units/{id}": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: { "id": string; } };
  "POST /positions": { body: CreateReferenceDto; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: {  } };
  "GET /positions": { body: never; multipart: never; response: ReferenceListResponseEnvelopeDto; query: { "search"?: string; "status"?: boolean; "parentId"?: string; "hierarchical"?: boolean; "sortBy"?: "name" | "createdAt"; "sortOrder"?: "asc" | "desc"; "page"?: number; "limit"?: number; }; params: {  } };
  "GET /positions/all": { body: never; multipart: never; response: ReferenceAllResponseEnvelopeDto; query: { "search"?: string; "status"?: boolean; "parentId"?: string; "hierarchical"?: boolean; "sortBy"?: "name" | "createdAt"; "sortOrder"?: "asc" | "desc"; }; params: {  } };
  "GET /positions/{id}": { body: never; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "PATCH /positions/{id}": { body: UpdateReferenceDto; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "DELETE /positions/{id}": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: { "id": string; } };
  "POST /fields": { body: CreateReferenceDto; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: {  } };
  "GET /fields": { body: never; multipart: never; response: ReferenceListResponseEnvelopeDto; query: { "search"?: string; "status"?: boolean; "parentId"?: string; "hierarchical"?: boolean; "sortBy"?: "name" | "createdAt"; "sortOrder"?: "asc" | "desc"; "page"?: number; "limit"?: number; }; params: {  } };
  "GET /fields/all": { body: never; multipart: never; response: ReferenceAllResponseEnvelopeDto; query: { "search"?: string; "status"?: boolean; "parentId"?: string; "hierarchical"?: boolean; "sortBy"?: "name" | "createdAt"; "sortOrder"?: "asc" | "desc"; }; params: {  } };
  "GET /fields/{id}": { body: never; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "PATCH /fields/{id}": { body: UpdateReferenceDto; multipart: never; response: ReferenceResponseEnvelopeDto; query: {  }; params: { "id": string; } };
  "DELETE /fields/{id}": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: { "id": string; } };
  "POST /companies": { body: CreateCompanyDto; multipart: never; response: CompanyEnvelopeDto; query: {  }; params: {  } };
  "GET /companies": { body: never; multipart: never; response: CompanyListEnvelopeDto; query: { "search"?: string; "type"?: "TYPE_1" | "TYPE_2" | "TYPE_3" | "TYPE_4"; "status"?: boolean; "parentId"?: string; "sortBy"?: "name" | "createdAt"; "sortOrder"?: "asc" | "desc"; "page"?: number; "limit"?: number; }; params: {  } };
  "GET /companies/all": { body: never; multipart: never; response: CompanyAllEnvelopeDto; query: { "search"?: string; "type"?: "TYPE_1" | "TYPE_2" | "TYPE_3" | "TYPE_4"; "status"?: boolean; "parentId"?: string; "sortBy"?: "name" | "createdAt"; "sortOrder"?: "asc" | "desc"; }; params: {  } };
  "GET /companies/type-based": { body: never; multipart: never; response: CompanyTypeBasedEnvelopeDto; query: { "search"?: string; "type"?: "TYPE_1" | "TYPE_2" | "TYPE_3" | "TYPE_4"; "status"?: boolean; "parentId"?: string; "sortBy"?: "name" | "createdAt"; "sortOrder"?: "asc" | "desc"; }; params: {  } };
  "GET /companies/{id}": { body: never; multipart: never; response: CompanyEnvelopeDto; query: {  }; params: { "id": string; } };
  "PATCH /companies/{id}": { body: UpdateCompanyDto; multipart: never; response: CompanyEnvelopeDto; query: {  }; params: { "id": string; } };
  "DELETE /companies/{id}": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: { "id": string; } };
  "POST /personnel": { body: (CreateUnifiedPersonnelDto | CreatePersonnelDto); multipart: never; response: PersonnelEnvelopeDto; query: {  }; params: {  } };
  "GET /personnel": { body: never; multipart: never; response: PersonnelListEnvelopeDto; query: { "search"?: string; "personId"?: string; "companyId"?: string; "cityId"?: string; "unitId"?: string; "positionId"?: string; "fieldId"?: string; "nationalCode"?: string; "firstName"?: string; "lastName"?: string; "personnelCode"?: string; "status"?: "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "organizationalStatus"?: "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "sortBy"?: "createdAt" | "updatedAt" | "personnelCode" | "firstName" | "lastName" | "nationalCode"; "sortOrder"?: "asc" | "desc"; "page"?: number; "limit"?: number; }; params: {  } };
  "GET /personnel/all": { body: never; multipart: never; response: PersonnelAllEnvelopeDto; query: { "search"?: string; "personId"?: string; "companyId"?: string; "cityId"?: string; "unitId"?: string; "positionId"?: string; "fieldId"?: string; "nationalCode"?: string; "firstName"?: string; "lastName"?: string; "personnelCode"?: string; "status"?: "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "organizationalStatus"?: "UNDER_REVIEW" | "APPROVED" | "REJECTED"; "sortBy"?: "createdAt" | "updatedAt" | "personnelCode" | "firstName" | "lastName" | "nationalCode"; "sortOrder"?: "asc" | "desc"; }; params: {  } };
  "GET /personnel/{id}": { body: never; multipart: never; response: PersonnelEnvelopeDto; query: {  }; params: { "id": string; } };
  "PATCH /personnel/{id}": { body: (UpdateUnifiedPersonnelDto | UpdatePersonnelDto); multipart: never; response: PersonnelEnvelopeDto; query: {  }; params: { "id": string; } };
  "DELETE /personnel/{id}": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: { "id": string; } };
  "POST /personnel-companions": { body: (CreateUnifiedCompanionDto | CreateCompanionDto); multipart: never; response: CompanionEnvelopeDto; query: {  }; params: {  } };
  "GET /personnel-companions": { body: never; multipart: never; response: CompanionListEnvelopeDto; query: { "personId"?: string; "cityId"?: string; "relationship"?: "CHILD" | "FATHER" | "MOTHER" | "SPOUSE"; "search"?: string; "nationalCode"?: string; "firstName"?: string; "lastName"?: string; "sortBy"?: "createdAt" | "updatedAt" | "firstName" | "lastName" | "nationalCode" | "relationship"; "sortOrder"?: "asc" | "desc"; "parentId"?: string; "page"?: number; "limit"?: number; }; params: {  } };
  "GET /personnel-companions/all": { body: never; multipart: never; response: CompanionAllEnvelopeDto; query: { "personId"?: string; "cityId"?: string; "relationship"?: "CHILD" | "FATHER" | "MOTHER" | "SPOUSE"; "search"?: string; "nationalCode"?: string; "firstName"?: string; "lastName"?: string; "sortBy"?: "createdAt" | "updatedAt" | "firstName" | "lastName" | "nationalCode" | "relationship"; "sortOrder"?: "asc" | "desc"; "parentId": string; }; params: {  } };
  "GET /personnel-companions/{id}": { body: never; multipart: never; response: CompanionEnvelopeDto; query: {  }; params: { "id": string; } };
  "PATCH /personnel-companions/{id}": { body: (UpdateUnifiedCompanionDto | UpdateCompanionDto); multipart: never; response: CompanionEnvelopeDto; query: {  }; params: { "id": string; } };
  "DELETE /personnel-companions/{id}": { body: never; multipart: never; response: MessageEnvelopeDto; query: {  }; params: { "id": string; } };
}
export const API_ENDPOINTS = {
  "POST /auth/identify": {
    "method": "POST",
    "path": "/auth/identify",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/identify": {
    "method": "POST",
    "path": "/admin/auth/identify",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/first-login/request-otp": {
    "method": "POST",
    "path": "/auth/first-login/request-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/first-login/request-otp": {
    "method": "POST",
    "path": "/admin/auth/first-login/request-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/first-login/verify-otp": {
    "method": "POST",
    "path": "/auth/first-login/verify-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/first-login/verify-otp": {
    "method": "POST",
    "path": "/admin/auth/first-login/verify-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/first-login/set-password": {
    "method": "POST",
    "path": "/auth/first-login/set-password",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/first-login/set-password": {
    "method": "POST",
    "path": "/admin/auth/first-login/set-password",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/login/password": {
    "method": "POST",
    "path": "/auth/login/password",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/login/password": {
    "method": "POST",
    "path": "/admin/auth/login/password",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/forgot-password/request-otp": {
    "method": "POST",
    "path": "/auth/forgot-password/request-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/forgot-password/request-otp": {
    "method": "POST",
    "path": "/admin/auth/forgot-password/request-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/forgot-password/verify-otp": {
    "method": "POST",
    "path": "/auth/forgot-password/verify-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/forgot-password/verify-otp": {
    "method": "POST",
    "path": "/admin/auth/forgot-password/verify-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/forgot-password/reset": {
    "method": "POST",
    "path": "/auth/forgot-password/reset",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/forgot-password/reset": {
    "method": "POST",
    "path": "/admin/auth/forgot-password/reset",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/refresh": {
    "method": "POST",
    "path": "/auth/refresh",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/refresh": {
    "method": "POST",
    "path": "/admin/auth/refresh",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/login/otp/request": {
    "method": "POST",
    "path": "/auth/login/otp/request",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/login/otp/request": {
    "method": "POST",
    "path": "/admin/auth/login/otp/request",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/login/otp/verify": {
    "method": "POST",
    "path": "/auth/login/otp/verify",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/login/otp/verify": {
    "method": "POST",
    "path": "/admin/auth/login/otp/verify",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/logout": {
    "method": "POST",
    "path": "/auth/logout",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/logout": {
    "method": "POST",
    "path": "/admin/auth/logout",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/logout-all": {
    "method": "POST",
    "path": "/auth/logout-all",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/logout-all": {
    "method": "POST",
    "path": "/admin/auth/logout-all",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "GET /auth/me": {
    "method": "GET",
    "path": "/auth/me",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "GET /admin/auth/me": {
    "method": "GET",
    "path": "/admin/auth/me",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "GET /website/auth/me": {
    "method": "GET",
    "path": "/website/auth/me",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/identify": {
    "method": "POST",
    "path": "/website/auth/identify",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/first-login/request-otp": {
    "method": "POST",
    "path": "/website/auth/first-login/request-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/first-login/verify-otp": {
    "method": "POST",
    "path": "/website/auth/first-login/verify-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/first-login/set-password": {
    "method": "POST",
    "path": "/website/auth/first-login/set-password",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/login/password": {
    "method": "POST",
    "path": "/website/auth/login/password",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/forgot-password/request-otp": {
    "method": "POST",
    "path": "/website/auth/forgot-password/request-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/forgot-password/verify-otp": {
    "method": "POST",
    "path": "/website/auth/forgot-password/verify-otp",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/forgot-password/reset": {
    "method": "POST",
    "path": "/website/auth/forgot-password/reset",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/refresh": {
    "method": "POST",
    "path": "/website/auth/refresh",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/login/otp/request": {
    "method": "POST",
    "path": "/website/auth/login/otp/request",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/login/otp/verify": {
    "method": "POST",
    "path": "/website/auth/login/otp/verify",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/logout": {
    "method": "POST",
    "path": "/website/auth/logout",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /website/auth/logout-all": {
    "method": "POST",
    "path": "/website/auth/logout-all",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/select-role": {
    "method": "POST",
    "path": "/auth/select-role",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/select-role": {
    "method": "POST",
    "path": "/admin/auth/select-role",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "GET /auth/available-roles": {
    "method": "GET",
    "path": "/auth/available-roles",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "GET /admin/auth/available-roles": {
    "method": "GET",
    "path": "/admin/auth/available-roles",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /auth/switch-role": {
    "method": "POST",
    "path": "/auth/switch-role",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /admin/auth/switch-role": {
    "method": "POST",
    "path": "/admin/auth/switch-role",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /files": {
    "method": "POST",
    "path": "/files",
    "bodyEncoding": "multipart",
    "responseType": "json",
    "permissions": [
      "files.upload"
    ]
  },
  "GET /files/public/{filename}": {
    "method": "GET",
    "path": "/files/public/{filename}",
    "bodyEncoding": "json",
    "responseType": "blob",
    "permissions": []
  },
  "GET /files/private/{id}": {
    "method": "GET",
    "path": "/files/private/{id}",
    "bodyEncoding": "json",
    "responseType": "blob",
    "permissions": []
  },
  "DELETE /files/{id}": {
    "method": "DELETE",
    "path": "/files/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "files.delete"
    ]
  },
  "POST /roles": {
    "method": "POST",
    "path": "/roles",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "roles.create"
    ]
  },
  "GET /roles": {
    "method": "GET",
    "path": "/roles",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "roles.read"
    ]
  },
  "GET /roles/{id}": {
    "method": "GET",
    "path": "/roles/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "roles.read"
    ]
  },
  "PATCH /roles/{id}": {
    "method": "PATCH",
    "path": "/roles/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "roles.update"
    ]
  },
  "DELETE /roles/{id}": {
    "method": "DELETE",
    "path": "/roles/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "roles.delete"
    ]
  },
  "GET /roles/{id}/permissions": {
    "method": "GET",
    "path": "/roles/{id}/permissions",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "roles.read"
    ]
  },
  "POST /roles/{id}/permissions": {
    "method": "POST",
    "path": "/roles/{id}/permissions",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "permissions.assign"
    ]
  },
  "DELETE /roles/{id}/permissions/{permissionId}": {
    "method": "DELETE",
    "path": "/roles/{id}/permissions/{permissionId}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "permissions.assign"
    ]
  },
  "GET /permissions": {
    "method": "GET",
    "path": "/permissions",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "permissions.read"
    ]
  },
  "POST /users": {
    "method": "POST",
    "path": "/users",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "users.create"
    ]
  },
  "GET /users": {
    "method": "GET",
    "path": "/users",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "users.read"
    ]
  },
  "GET /users/{id}": {
    "method": "GET",
    "path": "/users/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "users.read"
    ]
  },
  "PATCH /users/{id}": {
    "method": "PATCH",
    "path": "/users/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "users.update"
    ]
  },
  "DELETE /users/{id}": {
    "method": "DELETE",
    "path": "/users/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "users.delete"
    ]
  },
  "PATCH /users/{id}/status": {
    "method": "PATCH",
    "path": "/users/{id}/status",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "users.change-status"
    ]
  },
  "POST /users/{id}/restore": {
    "method": "POST",
    "path": "/users/{id}/restore",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "users.restore"
    ]
  },
  "POST /persons/lookup": {
    "method": "POST",
    "path": "/persons/lookup",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "persons.read"
    ]
  },
  "GET /health": {
    "method": "GET",
    "path": "/health",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": []
  },
  "POST /cities": {
    "method": "POST",
    "path": "/cities",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "cities.create"
    ]
  },
  "GET /cities": {
    "method": "GET",
    "path": "/cities",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "cities.read"
    ]
  },
  "GET /cities/all": {
    "method": "GET",
    "path": "/cities/all",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "cities.read"
    ]
  },
  "GET /cities/{id}": {
    "method": "GET",
    "path": "/cities/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "cities.read"
    ]
  },
  "PATCH /cities/{id}": {
    "method": "PATCH",
    "path": "/cities/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "cities.update"
    ]
  },
  "DELETE /cities/{id}": {
    "method": "DELETE",
    "path": "/cities/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "cities.delete"
    ]
  },
  "POST /units": {
    "method": "POST",
    "path": "/units",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "units.create"
    ]
  },
  "GET /units": {
    "method": "GET",
    "path": "/units",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "units.read"
    ]
  },
  "GET /units/all": {
    "method": "GET",
    "path": "/units/all",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "units.read"
    ]
  },
  "GET /units/{id}": {
    "method": "GET",
    "path": "/units/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "units.read"
    ]
  },
  "PATCH /units/{id}": {
    "method": "PATCH",
    "path": "/units/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "units.update"
    ]
  },
  "DELETE /units/{id}": {
    "method": "DELETE",
    "path": "/units/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "units.delete"
    ]
  },
  "POST /positions": {
    "method": "POST",
    "path": "/positions",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "positions.create"
    ]
  },
  "GET /positions": {
    "method": "GET",
    "path": "/positions",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "positions.read"
    ]
  },
  "GET /positions/all": {
    "method": "GET",
    "path": "/positions/all",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "positions.read"
    ]
  },
  "GET /positions/{id}": {
    "method": "GET",
    "path": "/positions/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "positions.read"
    ]
  },
  "PATCH /positions/{id}": {
    "method": "PATCH",
    "path": "/positions/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "positions.update"
    ]
  },
  "DELETE /positions/{id}": {
    "method": "DELETE",
    "path": "/positions/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "positions.delete"
    ]
  },
  "POST /fields": {
    "method": "POST",
    "path": "/fields",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "fields.create"
    ]
  },
  "GET /fields": {
    "method": "GET",
    "path": "/fields",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "fields.read"
    ]
  },
  "GET /fields/all": {
    "method": "GET",
    "path": "/fields/all",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "fields.read"
    ]
  },
  "GET /fields/{id}": {
    "method": "GET",
    "path": "/fields/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "fields.read"
    ]
  },
  "PATCH /fields/{id}": {
    "method": "PATCH",
    "path": "/fields/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "fields.update"
    ]
  },
  "DELETE /fields/{id}": {
    "method": "DELETE",
    "path": "/fields/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "fields.delete"
    ]
  },
  "POST /companies": {
    "method": "POST",
    "path": "/companies",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "companies.create"
    ]
  },
  "GET /companies": {
    "method": "GET",
    "path": "/companies",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "companies.read"
    ]
  },
  "GET /companies/all": {
    "method": "GET",
    "path": "/companies/all",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "companies.read"
    ]
  },
  "GET /companies/type-based": {
    "method": "GET",
    "path": "/companies/type-based",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "companies.read"
    ]
  },
  "GET /companies/{id}": {
    "method": "GET",
    "path": "/companies/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "companies.read"
    ]
  },
  "PATCH /companies/{id}": {
    "method": "PATCH",
    "path": "/companies/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "companies.update"
    ]
  },
  "DELETE /companies/{id}": {
    "method": "DELETE",
    "path": "/companies/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "companies.delete"
    ]
  },
  "POST /personnel": {
    "method": "POST",
    "path": "/personnel",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel.create"
    ]
  },
  "GET /personnel": {
    "method": "GET",
    "path": "/personnel",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel.read"
    ]
  },
  "GET /personnel/all": {
    "method": "GET",
    "path": "/personnel/all",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel.read"
    ]
  },
  "GET /personnel/{id}": {
    "method": "GET",
    "path": "/personnel/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel.read"
    ]
  },
  "PATCH /personnel/{id}": {
    "method": "PATCH",
    "path": "/personnel/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel.update"
    ]
  },
  "DELETE /personnel/{id}": {
    "method": "DELETE",
    "path": "/personnel/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel.delete"
    ]
  },
  "POST /personnel-companions": {
    "method": "POST",
    "path": "/personnel-companions",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel-companions.create"
    ]
  },
  "GET /personnel-companions": {
    "method": "GET",
    "path": "/personnel-companions",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel-companions.read"
    ]
  },
  "GET /personnel-companions/all": {
    "method": "GET",
    "path": "/personnel-companions/all",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel-companions.read"
    ]
  },
  "GET /personnel-companions/{id}": {
    "method": "GET",
    "path": "/personnel-companions/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel-companions.read"
    ]
  },
  "PATCH /personnel-companions/{id}": {
    "method": "PATCH",
    "path": "/personnel-companions/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel-companions.update"
    ]
  },
  "DELETE /personnel-companions/{id}": {
    "method": "DELETE",
    "path": "/personnel-companions/{id}",
    "bodyEncoding": "json",
    "responseType": "json",
    "permissions": [
      "personnel-companions.delete"
    ]
  }
} as const;
