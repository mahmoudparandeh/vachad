// Generated from code/api/openapi.json. Do not edit.
import * as sdk from './generated/sdk.gen';
import type { OperationContract, ContractSchema } from './contract-schema';
export const callers = {
  postApiV1AdminAuthIdentify: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthIdentify>[0]>) => sdk.postApiV1AdminAuthIdentify({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthFirstLoginRequestOtp: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthFirstLoginRequestOtp>[0]>) => sdk.postApiV1AdminAuthFirstLoginRequestOtp({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthFirstLoginVerifyOtp: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthFirstLoginVerifyOtp>[0]>) => sdk.postApiV1AdminAuthFirstLoginVerifyOtp({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthFirstLoginSetPassword: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthFirstLoginSetPassword>[0]>) => sdk.postApiV1AdminAuthFirstLoginSetPassword({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthLoginPassword: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthLoginPassword>[0]>) => sdk.postApiV1AdminAuthLoginPassword({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthForgotPasswordRequestOtp: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthForgotPasswordRequestOtp>[0]>) => sdk.postApiV1AdminAuthForgotPasswordRequestOtp({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthForgotPasswordVerifyOtp: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthForgotPasswordVerifyOtp>[0]>) => sdk.postApiV1AdminAuthForgotPasswordVerifyOtp({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthForgotPasswordReset: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthForgotPasswordReset>[0]>) => sdk.postApiV1AdminAuthForgotPasswordReset({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthRefresh: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthRefresh>[0]>) => sdk.postApiV1AdminAuthRefresh({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthLoginOtpRequest: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthLoginOtpRequest>[0]>) => sdk.postApiV1AdminAuthLoginOtpRequest({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthLoginOtpVerify: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthLoginOtpVerify>[0]>) => sdk.postApiV1AdminAuthLoginOtpVerify({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthLogout: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthLogout>[0]>) => sdk.postApiV1AdminAuthLogout({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthLogoutAll: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthLogoutAll>[0]>) => sdk.postApiV1AdminAuthLogoutAll({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminAuthMe: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminAuthMe>[0]>) => sdk.getApiV1AdminAuthMe({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1WebsiteAuthMe: (input: NonNullable<Parameters<typeof sdk.getApiV1WebsiteAuthMe>[0]>) => sdk.getApiV1WebsiteAuthMe({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthIdentify: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthIdentify>[0]>) => sdk.postApiV1WebsiteAuthIdentify({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthFirstLoginRequestOtp: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthFirstLoginRequestOtp>[0]>) => sdk.postApiV1WebsiteAuthFirstLoginRequestOtp({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthFirstLoginVerifyOtp: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthFirstLoginVerifyOtp>[0]>) => sdk.postApiV1WebsiteAuthFirstLoginVerifyOtp({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthFirstLoginSetPassword: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthFirstLoginSetPassword>[0]>) => sdk.postApiV1WebsiteAuthFirstLoginSetPassword({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthLoginPassword: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthLoginPassword>[0]>) => sdk.postApiV1WebsiteAuthLoginPassword({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthForgotPasswordRequestOtp: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthForgotPasswordRequestOtp>[0]>) => sdk.postApiV1WebsiteAuthForgotPasswordRequestOtp({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthForgotPasswordVerifyOtp: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthForgotPasswordVerifyOtp>[0]>) => sdk.postApiV1WebsiteAuthForgotPasswordVerifyOtp({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthForgotPasswordReset: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthForgotPasswordReset>[0]>) => sdk.postApiV1WebsiteAuthForgotPasswordReset({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthRefresh: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthRefresh>[0]>) => sdk.postApiV1WebsiteAuthRefresh({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthLoginOtpRequest: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthLoginOtpRequest>[0]>) => sdk.postApiV1WebsiteAuthLoginOtpRequest({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthLoginOtpVerify: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthLoginOtpVerify>[0]>) => sdk.postApiV1WebsiteAuthLoginOtpVerify({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthLogout: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthLogout>[0]>) => sdk.postApiV1WebsiteAuthLogout({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1WebsiteAuthLogoutAll: (input: NonNullable<Parameters<typeof sdk.postApiV1WebsiteAuthLogoutAll>[0]>) => sdk.postApiV1WebsiteAuthLogoutAll({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthSelectRole: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthSelectRole>[0]>) => sdk.postApiV1AdminAuthSelectRole({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminAuthAvailableRoles: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminAuthAvailableRoles>[0]>) => sdk.getApiV1AdminAuthAvailableRoles({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminAuthSwitchRole: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminAuthSwitchRole>[0]>) => sdk.postApiV1AdminAuthSwitchRole({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminFiles: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminFiles>[0]>) => sdk.postApiV1AdminFiles({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminFilesPrivateId: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminFilesPrivateId>[0]>) => sdk.getApiV1AdminFilesPrivateId({ ...input, throwOnError: true }).then(result => result.data),
  deleteApiV1AdminFilesId: (input: NonNullable<Parameters<typeof sdk.deleteApiV1AdminFilesId>[0]>) => sdk.deleteApiV1AdminFilesId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1FilesPublicFilename: (input: NonNullable<Parameters<typeof sdk.getApiV1FilesPublicFilename>[0]>) => sdk.getApiV1FilesPublicFilename({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminRoles: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminRoles>[0]>) => sdk.getApiV1AdminRoles({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminRoles: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminRoles>[0]>) => sdk.postApiV1AdminRoles({ ...input, throwOnError: true }).then(result => result.data),
  deleteApiV1AdminRolesId: (input: NonNullable<Parameters<typeof sdk.deleteApiV1AdminRolesId>[0]>) => sdk.deleteApiV1AdminRolesId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminRolesId: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminRolesId>[0]>) => sdk.getApiV1AdminRolesId({ ...input, throwOnError: true }).then(result => result.data),
  patchApiV1AdminRolesId: (input: NonNullable<Parameters<typeof sdk.patchApiV1AdminRolesId>[0]>) => sdk.patchApiV1AdminRolesId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminRolesIdPermissions: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminRolesIdPermissions>[0]>) => sdk.getApiV1AdminRolesIdPermissions({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminRolesIdPermissions: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminRolesIdPermissions>[0]>) => sdk.postApiV1AdminRolesIdPermissions({ ...input, throwOnError: true }).then(result => result.data),
  deleteApiV1AdminRolesIdPermissionsPermissionId: (input: NonNullable<Parameters<typeof sdk.deleteApiV1AdminRolesIdPermissionsPermissionId>[0]>) => sdk.deleteApiV1AdminRolesIdPermissionsPermissionId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminPermissions: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminPermissions>[0]>) => sdk.getApiV1AdminPermissions({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminUsers: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminUsers>[0]>) => sdk.getApiV1AdminUsers({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminUsers: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminUsers>[0]>) => sdk.postApiV1AdminUsers({ ...input, throwOnError: true }).then(result => result.data),
  deleteApiV1AdminUsersId: (input: NonNullable<Parameters<typeof sdk.deleteApiV1AdminUsersId>[0]>) => sdk.deleteApiV1AdminUsersId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminUsersId: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminUsersId>[0]>) => sdk.getApiV1AdminUsersId({ ...input, throwOnError: true }).then(result => result.data),
  patchApiV1AdminUsersId: (input: NonNullable<Parameters<typeof sdk.patchApiV1AdminUsersId>[0]>) => sdk.patchApiV1AdminUsersId({ ...input, throwOnError: true }).then(result => result.data),
  patchApiV1AdminUsersIdStatus: (input: NonNullable<Parameters<typeof sdk.patchApiV1AdminUsersIdStatus>[0]>) => sdk.patchApiV1AdminUsersIdStatus({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminUsersIdRestore: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminUsersIdRestore>[0]>) => sdk.postApiV1AdminUsersIdRestore({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminPersonsLookup: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminPersonsLookup>[0]>) => sdk.postApiV1AdminPersonsLookup({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1Health: (input: NonNullable<Parameters<typeof sdk.getApiV1Health>[0]>) => sdk.getApiV1Health({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminCities: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminCities>[0]>) => sdk.getApiV1AdminCities({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminCities: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminCities>[0]>) => sdk.postApiV1AdminCities({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminCitiesAll: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminCitiesAll>[0]>) => sdk.getApiV1AdminCitiesAll({ ...input, throwOnError: true }).then(result => result.data),
  deleteApiV1AdminCitiesId: (input: NonNullable<Parameters<typeof sdk.deleteApiV1AdminCitiesId>[0]>) => sdk.deleteApiV1AdminCitiesId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminCitiesId: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminCitiesId>[0]>) => sdk.getApiV1AdminCitiesId({ ...input, throwOnError: true }).then(result => result.data),
  patchApiV1AdminCitiesId: (input: NonNullable<Parameters<typeof sdk.patchApiV1AdminCitiesId>[0]>) => sdk.patchApiV1AdminCitiesId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminUnits: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminUnits>[0]>) => sdk.getApiV1AdminUnits({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminUnits: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminUnits>[0]>) => sdk.postApiV1AdminUnits({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminUnitsAll: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminUnitsAll>[0]>) => sdk.getApiV1AdminUnitsAll({ ...input, throwOnError: true }).then(result => result.data),
  deleteApiV1AdminUnitsId: (input: NonNullable<Parameters<typeof sdk.deleteApiV1AdminUnitsId>[0]>) => sdk.deleteApiV1AdminUnitsId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminUnitsId: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminUnitsId>[0]>) => sdk.getApiV1AdminUnitsId({ ...input, throwOnError: true }).then(result => result.data),
  patchApiV1AdminUnitsId: (input: NonNullable<Parameters<typeof sdk.patchApiV1AdminUnitsId>[0]>) => sdk.patchApiV1AdminUnitsId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminPositions: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminPositions>[0]>) => sdk.getApiV1AdminPositions({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminPositions: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminPositions>[0]>) => sdk.postApiV1AdminPositions({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminPositionsAll: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminPositionsAll>[0]>) => sdk.getApiV1AdminPositionsAll({ ...input, throwOnError: true }).then(result => result.data),
  deleteApiV1AdminPositionsId: (input: NonNullable<Parameters<typeof sdk.deleteApiV1AdminPositionsId>[0]>) => sdk.deleteApiV1AdminPositionsId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminPositionsId: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminPositionsId>[0]>) => sdk.getApiV1AdminPositionsId({ ...input, throwOnError: true }).then(result => result.data),
  patchApiV1AdminPositionsId: (input: NonNullable<Parameters<typeof sdk.patchApiV1AdminPositionsId>[0]>) => sdk.patchApiV1AdminPositionsId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminFields: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminFields>[0]>) => sdk.getApiV1AdminFields({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminFields: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminFields>[0]>) => sdk.postApiV1AdminFields({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminFieldsAll: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminFieldsAll>[0]>) => sdk.getApiV1AdminFieldsAll({ ...input, throwOnError: true }).then(result => result.data),
  deleteApiV1AdminFieldsId: (input: NonNullable<Parameters<typeof sdk.deleteApiV1AdminFieldsId>[0]>) => sdk.deleteApiV1AdminFieldsId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminFieldsId: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminFieldsId>[0]>) => sdk.getApiV1AdminFieldsId({ ...input, throwOnError: true }).then(result => result.data),
  patchApiV1AdminFieldsId: (input: NonNullable<Parameters<typeof sdk.patchApiV1AdminFieldsId>[0]>) => sdk.patchApiV1AdminFieldsId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminCompanies: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminCompanies>[0]>) => sdk.getApiV1AdminCompanies({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminCompanies: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminCompanies>[0]>) => sdk.postApiV1AdminCompanies({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminCompaniesAll: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminCompaniesAll>[0]>) => sdk.getApiV1AdminCompaniesAll({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminCompaniesTypeBased: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminCompaniesTypeBased>[0]>) => sdk.getApiV1AdminCompaniesTypeBased({ ...input, throwOnError: true }).then(result => result.data),
  deleteApiV1AdminCompaniesId: (input: NonNullable<Parameters<typeof sdk.deleteApiV1AdminCompaniesId>[0]>) => sdk.deleteApiV1AdminCompaniesId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminCompaniesId: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminCompaniesId>[0]>) => sdk.getApiV1AdminCompaniesId({ ...input, throwOnError: true }).then(result => result.data),
  patchApiV1AdminCompaniesId: (input: NonNullable<Parameters<typeof sdk.patchApiV1AdminCompaniesId>[0]>) => sdk.patchApiV1AdminCompaniesId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminPersonnel: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminPersonnel>[0]>) => sdk.getApiV1AdminPersonnel({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminPersonnel: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminPersonnel>[0]>) => sdk.postApiV1AdminPersonnel({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminPersonnelAll: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminPersonnelAll>[0]>) => sdk.getApiV1AdminPersonnelAll({ ...input, throwOnError: true }).then(result => result.data),
  deleteApiV1AdminPersonnelId: (input: NonNullable<Parameters<typeof sdk.deleteApiV1AdminPersonnelId>[0]>) => sdk.deleteApiV1AdminPersonnelId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminPersonnelId: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminPersonnelId>[0]>) => sdk.getApiV1AdminPersonnelId({ ...input, throwOnError: true }).then(result => result.data),
  patchApiV1AdminPersonnelId: (input: NonNullable<Parameters<typeof sdk.patchApiV1AdminPersonnelId>[0]>) => sdk.patchApiV1AdminPersonnelId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminPersonnelCompanions: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminPersonnelCompanions>[0]>) => sdk.getApiV1AdminPersonnelCompanions({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminPersonnelCompanions: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminPersonnelCompanions>[0]>) => sdk.postApiV1AdminPersonnelCompanions({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminPersonnelCompanionsAll: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminPersonnelCompanionsAll>[0]>) => sdk.getApiV1AdminPersonnelCompanionsAll({ ...input, throwOnError: true }).then(result => result.data),
  deleteApiV1AdminPersonnelCompanionsId: (input: NonNullable<Parameters<typeof sdk.deleteApiV1AdminPersonnelCompanionsId>[0]>) => sdk.deleteApiV1AdminPersonnelCompanionsId({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminPersonnelCompanionsId: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminPersonnelCompanionsId>[0]>) => sdk.getApiV1AdminPersonnelCompanionsId({ ...input, throwOnError: true }).then(result => result.data),
  patchApiV1AdminPersonnelCompanionsId: (input: NonNullable<Parameters<typeof sdk.patchApiV1AdminPersonnelCompanionsId>[0]>) => sdk.patchApiV1AdminPersonnelCompanionsId({ ...input, throwOnError: true }).then(result => result.data),
  postApiV1AdminSmsSend: (input: NonNullable<Parameters<typeof sdk.postApiV1AdminSmsSend>[0]>) => sdk.postApiV1AdminSmsSend({ ...input, throwOnError: true }).then(result => result.data),
  getApiV1AdminSmsLogs: (input: NonNullable<Parameters<typeof sdk.getApiV1AdminSmsLogs>[0]>) => sdk.getApiV1AdminSmsLogs({ ...input, throwOnError: true }).then(result => result.data),
};
export type OperationName = keyof typeof callers;
export type OperationInput<K extends OperationName> = Parameters<(typeof callers)[K]>[0];
export type OperationOutput<K extends OperationName> = Awaited<ReturnType<(typeof callers)[K]>>;
export const contracts: Record<OperationName, OperationContract> = {
  "postApiV1AdminAuthIdentify": {
    "path": "/api/v1/admin/auth/identify",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/IdentifyDto"
    },
    "binary": false
  },
  "postApiV1AdminAuthFirstLoginRequestOtp": {
    "path": "/api/v1/admin/auth/first-login/request-otp",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/IdentifyDto"
    },
    "binary": false
  },
  "postApiV1AdminAuthFirstLoginVerifyOtp": {
    "path": "/api/v1/admin/auth/first-login/verify-otp",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/VerifyOtpDto"
    },
    "binary": false
  },
  "postApiV1AdminAuthFirstLoginSetPassword": {
    "path": "/api/v1/admin/auth/first-login/set-password",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/SetPasswordDto"
    },
    "binary": false
  },
  "postApiV1AdminAuthLoginPassword": {
    "path": "/api/v1/admin/auth/login/password",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/PasswordLoginDto"
    },
    "binary": false
  },
  "postApiV1AdminAuthForgotPasswordRequestOtp": {
    "path": "/api/v1/admin/auth/forgot-password/request-otp",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/IdentifyDto"
    },
    "binary": false
  },
  "postApiV1AdminAuthForgotPasswordVerifyOtp": {
    "path": "/api/v1/admin/auth/forgot-password/verify-otp",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/VerifyOtpDto"
    },
    "binary": false
  },
  "postApiV1AdminAuthForgotPasswordReset": {
    "path": "/api/v1/admin/auth/forgot-password/reset",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/SetPasswordDto"
    },
    "binary": false
  },
  "postApiV1AdminAuthRefresh": {
    "path": "/api/v1/admin/auth/refresh",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/RefreshDto"
    },
    "binary": false
  },
  "postApiV1AdminAuthLoginOtpRequest": {
    "path": "/api/v1/admin/auth/login/otp/request",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/IdentifyDto"
    },
    "binary": false
  },
  "postApiV1AdminAuthLoginOtpVerify": {
    "path": "/api/v1/admin/auth/login/otp/verify",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/VerifyOtpDto"
    },
    "binary": false
  },
  "postApiV1AdminAuthLogout": {
    "path": "/api/v1/admin/auth/logout",
    "method": "post",
    "permissions": [],
    "query": [],
    "binary": false
  },
  "postApiV1AdminAuthLogoutAll": {
    "path": "/api/v1/admin/auth/logout-all",
    "method": "post",
    "permissions": [],
    "query": [],
    "binary": false
  },
  "getApiV1AdminAuthMe": {
    "path": "/api/v1/admin/auth/me",
    "method": "get",
    "permissions": [],
    "query": [],
    "binary": false
  },
  "getApiV1WebsiteAuthMe": {
    "path": "/api/v1/website/auth/me",
    "method": "get",
    "permissions": [],
    "query": [],
    "binary": false
  },
  "postApiV1WebsiteAuthIdentify": {
    "path": "/api/v1/website/auth/identify",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/IdentifyDto"
    },
    "binary": false
  },
  "postApiV1WebsiteAuthFirstLoginRequestOtp": {
    "path": "/api/v1/website/auth/first-login/request-otp",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/IdentifyDto"
    },
    "binary": false
  },
  "postApiV1WebsiteAuthFirstLoginVerifyOtp": {
    "path": "/api/v1/website/auth/first-login/verify-otp",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/VerifyOtpDto"
    },
    "binary": false
  },
  "postApiV1WebsiteAuthFirstLoginSetPassword": {
    "path": "/api/v1/website/auth/first-login/set-password",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/SetPasswordDto"
    },
    "binary": false
  },
  "postApiV1WebsiteAuthLoginPassword": {
    "path": "/api/v1/website/auth/login/password",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/PasswordLoginDto"
    },
    "binary": false
  },
  "postApiV1WebsiteAuthForgotPasswordRequestOtp": {
    "path": "/api/v1/website/auth/forgot-password/request-otp",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/IdentifyDto"
    },
    "binary": false
  },
  "postApiV1WebsiteAuthForgotPasswordVerifyOtp": {
    "path": "/api/v1/website/auth/forgot-password/verify-otp",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/VerifyOtpDto"
    },
    "binary": false
  },
  "postApiV1WebsiteAuthForgotPasswordReset": {
    "path": "/api/v1/website/auth/forgot-password/reset",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/SetPasswordDto"
    },
    "binary": false
  },
  "postApiV1WebsiteAuthRefresh": {
    "path": "/api/v1/website/auth/refresh",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/RefreshDto"
    },
    "binary": false
  },
  "postApiV1WebsiteAuthLoginOtpRequest": {
    "path": "/api/v1/website/auth/login/otp/request",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/IdentifyDto"
    },
    "binary": false
  },
  "postApiV1WebsiteAuthLoginOtpVerify": {
    "path": "/api/v1/website/auth/login/otp/verify",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/VerifyOtpDto"
    },
    "binary": false
  },
  "postApiV1WebsiteAuthLogout": {
    "path": "/api/v1/website/auth/logout",
    "method": "post",
    "permissions": [],
    "query": [],
    "binary": false
  },
  "postApiV1WebsiteAuthLogoutAll": {
    "path": "/api/v1/website/auth/logout-all",
    "method": "post",
    "permissions": [],
    "query": [],
    "binary": false
  },
  "postApiV1AdminAuthSelectRole": {
    "path": "/api/v1/admin/auth/select-role",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/SelectRoleDto"
    },
    "binary": false
  },
  "getApiV1AdminAuthAvailableRoles": {
    "path": "/api/v1/admin/auth/available-roles",
    "method": "get",
    "permissions": [],
    "query": [],
    "binary": false
  },
  "postApiV1AdminAuthSwitchRole": {
    "path": "/api/v1/admin/auth/switch-role",
    "method": "post",
    "permissions": [],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/SwitchRoleDto"
    },
    "binary": false
  },
  "postApiV1AdminFiles": {
    "path": "/api/v1/admin/files",
    "method": "post",
    "permissions": [
      "files.upload"
    ],
    "query": [],
    "body": {
      "type": "object",
      "required": [
        "file"
      ],
      "properties": {
        "file": {
          "type": "string",
          "format": "binary"
        },
        "visibility": {
          "type": "string",
          "enum": [
            "PUBLIC",
            "PRIVATE"
          ]
        }
      }
    },
    "binary": false
  },
  "getApiV1AdminFilesPrivateId": {
    "path": "/api/v1/admin/files/private/{id}",
    "method": "get",
    "permissions": [],
    "query": [],
    "binary": true
  },
  "deleteApiV1AdminFilesId": {
    "path": "/api/v1/admin/files/{id}",
    "method": "delete",
    "permissions": [
      "files.delete"
    ],
    "query": [],
    "binary": false
  },
  "getApiV1FilesPublicFilename": {
    "path": "/api/v1/files/public/{filename}",
    "method": "get",
    "permissions": [],
    "query": [],
    "binary": true
  },
  "postApiV1AdminRoles": {
    "path": "/api/v1/admin/roles",
    "method": "post",
    "permissions": [
      "roles.create"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/CreateRoleDto"
    },
    "binary": false
  },
  "getApiV1AdminRoles": {
    "path": "/api/v1/admin/roles",
    "method": "get",
    "permissions": [
      "roles.read"
    ],
    "query": [
      {
        "name": "page",
        "required": false,
        "in": "query",
        "schema": {
          "minimum": 1,
          "default": 1,
          "type": "number"
        }
      },
      {
        "name": "limit",
        "required": false,
        "in": "query",
        "schema": {
          "minimum": 1,
          "maximum": 100,
          "default": 20,
          "type": "number"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فیلتر وضعیت نقش؛ فقط true یا false",
        "schema": {
          "type": "boolean"
        }
      },
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجو در نام و نامک نقش",
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "slug",
            "createdAt",
            "updatedAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminRolesId": {
    "path": "/api/v1/admin/roles/{id}",
    "method": "get",
    "permissions": [
      "roles.read"
    ],
    "query": [],
    "binary": false
  },
  "patchApiV1AdminRolesId": {
    "path": "/api/v1/admin/roles/{id}",
    "method": "patch",
    "permissions": [
      "roles.update"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/UpdateRoleDto"
    },
    "binary": false
  },
  "deleteApiV1AdminRolesId": {
    "path": "/api/v1/admin/roles/{id}",
    "method": "delete",
    "permissions": [
      "roles.delete"
    ],
    "query": [],
    "binary": false
  },
  "getApiV1AdminRolesIdPermissions": {
    "path": "/api/v1/admin/roles/{id}/permissions",
    "method": "get",
    "permissions": [
      "roles.read"
    ],
    "query": [],
    "binary": false
  },
  "postApiV1AdminRolesIdPermissions": {
    "path": "/api/v1/admin/roles/{id}/permissions",
    "method": "post",
    "permissions": [
      "permissions.assign"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/AssignPermissionsDto"
    },
    "binary": false
  },
  "deleteApiV1AdminRolesIdPermissionsPermissionId": {
    "path": "/api/v1/admin/roles/{id}/permissions/{permissionId}",
    "method": "delete",
    "permissions": [
      "permissions.assign"
    ],
    "query": [],
    "binary": false
  },
  "getApiV1AdminPermissions": {
    "path": "/api/v1/admin/permissions",
    "method": "get",
    "permissions": [
      "permissions.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجو در نام و نامک دسترسی",
        "schema": {
          "type": "string"
        }
      }
    ],
    "binary": false
  },
  "postApiV1AdminUsers": {
    "path": "/api/v1/admin/users",
    "method": "post",
    "permissions": [
      "users.create"
    ],
    "query": [],
    "body": {
      "oneOf": [
        {
          "$ref": "#/components/schemas/CreateUnifiedUserDto"
        },
        {
          "allOf": [
            {
              "$ref": "#/components/schemas/CreateUserDto"
            },
            {
              "type": "object",
              "properties": {
                "avatar": {
                  "type": "string",
                  "format": "binary"
                }
              }
            }
          ]
        }
      ]
    },
    "binary": false
  },
  "getApiV1AdminUsers": {
    "path": "/api/v1/admin/users",
    "method": "get",
    "permissions": [
      "users.read"
    ],
    "query": [
      {
        "name": "page",
        "required": false,
        "in": "query",
        "schema": {
          "minimum": 1,
          "default": 1,
          "type": "number"
        }
      },
      {
        "name": "limit",
        "required": false,
        "in": "query",
        "schema": {
          "minimum": 1,
          "maximum": 100,
          "default": 20,
          "type": "number"
        }
      },
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجو در نام، نام خانوادگی، تلفن و کد ملی",
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "schema": {
          "type": "string",
          "enum": [
            "ACTIVE",
            "INACTIVE"
          ]
        }
      },
      {
        "name": "roleId",
        "required": false,
        "in": "query",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "deleted",
        "required": false,
        "in": "query",
        "description": "کنترل نمایش کاربران حذف‌شده؛ include و only علاوه بر users.read به users.restore نیاز دارند.",
        "schema": {
          "default": "exclude",
          "type": "string",
          "enum": [
            "exclude",
            "include",
            "only"
          ]
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "createdAt",
            "firstName",
            "lastName",
            "status"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminUsersId": {
    "path": "/api/v1/admin/users/{id}",
    "method": "get",
    "permissions": [
      "users.read"
    ],
    "query": [],
    "binary": false
  },
  "patchApiV1AdminUsersId": {
    "path": "/api/v1/admin/users/{id}",
    "method": "patch",
    "permissions": [
      "users.update"
    ],
    "query": [],
    "body": {
      "oneOf": [
        {
          "$ref": "#/components/schemas/UpdateUnifiedUserDto"
        },
        {
          "$ref": "#/components/schemas/UpdateUserDto"
        }
      ]
    },
    "binary": false
  },
  "deleteApiV1AdminUsersId": {
    "path": "/api/v1/admin/users/{id}",
    "method": "delete",
    "permissions": [
      "users.delete"
    ],
    "query": [],
    "binary": false
  },
  "patchApiV1AdminUsersIdStatus": {
    "path": "/api/v1/admin/users/{id}/status",
    "method": "patch",
    "permissions": [
      "users.change-status"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/ChangeUserStatusDto"
    },
    "binary": false
  },
  "postApiV1AdminUsersIdRestore": {
    "path": "/api/v1/admin/users/{id}/restore",
    "method": "post",
    "permissions": [
      "users.restore"
    ],
    "query": [],
    "binary": false
  },
  "postApiV1AdminPersonsLookup": {
    "path": "/api/v1/admin/persons/lookup",
    "method": "post",
    "permissions": [
      "persons.read"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/PersonLookupDto"
    },
    "binary": false
  },
  "getApiV1Health": {
    "path": "/api/v1/health",
    "method": "get",
    "permissions": [],
    "query": [],
    "binary": false
  },
  "postApiV1AdminCities": {
    "path": "/api/v1/admin/cities",
    "method": "post",
    "permissions": [
      "cities.create"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/CreateReferenceDto"
    },
    "binary": false
  },
  "getApiV1AdminCities": {
    "path": "/api/v1/admin/cities",
    "method": "get",
    "permissions": [
      "cities.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجوی بخشی از نام؛ فاصله‌ها یکسان و بزرگی حروف نادیده گرفته می‌شود.",
        "schema": {
          "maxLength": 120,
          "example": "تهران",
          "type": "string"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فقط true یا false؛ false به معنای غیرفعال است.",
        "schema": {
          "example": false,
          "type": "boolean"
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف پارامتر برای همهٔ سطوح.",
        "schema": {
          "example": "null",
          "type": "string"
        }
      },
      {
        "name": "hierarchical",
        "required": false,
        "in": "query",
        "description": "ساخت جنگل فقط از نتایج فیلترشده/صفحه؛ فرزند با والد خارج از نتیجه، ریشهٔ نتیجه است.",
        "schema": {
          "default": false,
          "type": "boolean"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار با شناسه به عنوان معیار دوم",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "createdAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      },
      {
        "name": "page",
        "required": false,
        "in": "query",
        "description": "شمارهٔ صفحهٔ رکوردها پیش از ساخت جنگل",
        "schema": {
          "minimum": 1,
          "default": 1,
          "type": "number"
        }
      },
      {
        "name": "limit",
        "required": false,
        "in": "query",
        "description": "حداکثر تعداد رکورد، شامل فرزندان داخل صفحه",
        "schema": {
          "minimum": 1,
          "maximum": 100,
          "default": 20,
          "type": "number"
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminCitiesAll": {
    "path": "/api/v1/admin/cities/all",
    "method": "get",
    "permissions": [
      "cities.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجوی بخشی از نام؛ فاصله‌ها یکسان و بزرگی حروف نادیده گرفته می‌شود.",
        "schema": {
          "maxLength": 120,
          "example": "تهران",
          "type": "string"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فقط true یا false؛ false به معنای غیرفعال است.",
        "schema": {
          "example": false,
          "type": "boolean"
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف پارامتر برای همهٔ سطوح.",
        "schema": {
          "example": "null",
          "type": "string"
        }
      },
      {
        "name": "hierarchical",
        "required": false,
        "in": "query",
        "description": "ساخت جنگل فقط از نتایج فیلترشده/صفحه؛ فرزند با والد خارج از نتیجه، ریشهٔ نتیجه است.",
        "schema": {
          "default": false,
          "type": "boolean"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار با شناسه به عنوان معیار دوم",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "createdAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminCitiesId": {
    "path": "/api/v1/admin/cities/{id}",
    "method": "get",
    "permissions": [
      "cities.read"
    ],
    "query": [],
    "binary": false
  },
  "patchApiV1AdminCitiesId": {
    "path": "/api/v1/admin/cities/{id}",
    "method": "patch",
    "permissions": [
      "cities.update"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/UpdateReferenceDto"
    },
    "binary": false
  },
  "deleteApiV1AdminCitiesId": {
    "path": "/api/v1/admin/cities/{id}",
    "method": "delete",
    "permissions": [
      "cities.delete"
    ],
    "query": [],
    "binary": false
  },
  "postApiV1AdminUnits": {
    "path": "/api/v1/admin/units",
    "method": "post",
    "permissions": [
      "units.create"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/CreateReferenceDto"
    },
    "binary": false
  },
  "getApiV1AdminUnits": {
    "path": "/api/v1/admin/units",
    "method": "get",
    "permissions": [
      "units.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجوی بخشی از نام؛ فاصله‌ها یکسان و بزرگی حروف نادیده گرفته می‌شود.",
        "schema": {
          "maxLength": 120,
          "example": "تهران",
          "type": "string"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فقط true یا false؛ false به معنای غیرفعال است.",
        "schema": {
          "example": false,
          "type": "boolean"
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف پارامتر برای همهٔ سطوح.",
        "schema": {
          "example": "null",
          "type": "string"
        }
      },
      {
        "name": "hierarchical",
        "required": false,
        "in": "query",
        "description": "ساخت جنگل فقط از نتایج فیلترشده/صفحه؛ فرزند با والد خارج از نتیجه، ریشهٔ نتیجه است.",
        "schema": {
          "default": false,
          "type": "boolean"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار با شناسه به عنوان معیار دوم",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "createdAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      },
      {
        "name": "page",
        "required": false,
        "in": "query",
        "description": "شمارهٔ صفحهٔ رکوردها پیش از ساخت جنگل",
        "schema": {
          "minimum": 1,
          "default": 1,
          "type": "number"
        }
      },
      {
        "name": "limit",
        "required": false,
        "in": "query",
        "description": "حداکثر تعداد رکورد، شامل فرزندان داخل صفحه",
        "schema": {
          "minimum": 1,
          "maximum": 100,
          "default": 20,
          "type": "number"
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminUnitsAll": {
    "path": "/api/v1/admin/units/all",
    "method": "get",
    "permissions": [
      "units.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجوی بخشی از نام؛ فاصله‌ها یکسان و بزرگی حروف نادیده گرفته می‌شود.",
        "schema": {
          "maxLength": 120,
          "example": "تهران",
          "type": "string"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فقط true یا false؛ false به معنای غیرفعال است.",
        "schema": {
          "example": false,
          "type": "boolean"
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف پارامتر برای همهٔ سطوح.",
        "schema": {
          "example": "null",
          "type": "string"
        }
      },
      {
        "name": "hierarchical",
        "required": false,
        "in": "query",
        "description": "ساخت جنگل فقط از نتایج فیلترشده/صفحه؛ فرزند با والد خارج از نتیجه، ریشهٔ نتیجه است.",
        "schema": {
          "default": false,
          "type": "boolean"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار با شناسه به عنوان معیار دوم",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "createdAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminUnitsId": {
    "path": "/api/v1/admin/units/{id}",
    "method": "get",
    "permissions": [
      "units.read"
    ],
    "query": [],
    "binary": false
  },
  "patchApiV1AdminUnitsId": {
    "path": "/api/v1/admin/units/{id}",
    "method": "patch",
    "permissions": [
      "units.update"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/UpdateReferenceDto"
    },
    "binary": false
  },
  "deleteApiV1AdminUnitsId": {
    "path": "/api/v1/admin/units/{id}",
    "method": "delete",
    "permissions": [
      "units.delete"
    ],
    "query": [],
    "binary": false
  },
  "postApiV1AdminPositions": {
    "path": "/api/v1/admin/positions",
    "method": "post",
    "permissions": [
      "positions.create"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/CreateReferenceDto"
    },
    "binary": false
  },
  "getApiV1AdminPositions": {
    "path": "/api/v1/admin/positions",
    "method": "get",
    "permissions": [
      "positions.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجوی بخشی از نام؛ فاصله‌ها یکسان و بزرگی حروف نادیده گرفته می‌شود.",
        "schema": {
          "maxLength": 120,
          "example": "تهران",
          "type": "string"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فقط true یا false؛ false به معنای غیرفعال است.",
        "schema": {
          "example": false,
          "type": "boolean"
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف پارامتر برای همهٔ سطوح.",
        "schema": {
          "example": "null",
          "type": "string"
        }
      },
      {
        "name": "hierarchical",
        "required": false,
        "in": "query",
        "description": "ساخت جنگل فقط از نتایج فیلترشده/صفحه؛ فرزند با والد خارج از نتیجه، ریشهٔ نتیجه است.",
        "schema": {
          "default": false,
          "type": "boolean"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار با شناسه به عنوان معیار دوم",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "createdAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      },
      {
        "name": "page",
        "required": false,
        "in": "query",
        "description": "شمارهٔ صفحهٔ رکوردها پیش از ساخت جنگل",
        "schema": {
          "minimum": 1,
          "default": 1,
          "type": "number"
        }
      },
      {
        "name": "limit",
        "required": false,
        "in": "query",
        "description": "حداکثر تعداد رکورد، شامل فرزندان داخل صفحه",
        "schema": {
          "minimum": 1,
          "maximum": 100,
          "default": 20,
          "type": "number"
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminPositionsAll": {
    "path": "/api/v1/admin/positions/all",
    "method": "get",
    "permissions": [
      "positions.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجوی بخشی از نام؛ فاصله‌ها یکسان و بزرگی حروف نادیده گرفته می‌شود.",
        "schema": {
          "maxLength": 120,
          "example": "تهران",
          "type": "string"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فقط true یا false؛ false به معنای غیرفعال است.",
        "schema": {
          "example": false,
          "type": "boolean"
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف پارامتر برای همهٔ سطوح.",
        "schema": {
          "example": "null",
          "type": "string"
        }
      },
      {
        "name": "hierarchical",
        "required": false,
        "in": "query",
        "description": "ساخت جنگل فقط از نتایج فیلترشده/صفحه؛ فرزند با والد خارج از نتیجه، ریشهٔ نتیجه است.",
        "schema": {
          "default": false,
          "type": "boolean"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار با شناسه به عنوان معیار دوم",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "createdAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminPositionsId": {
    "path": "/api/v1/admin/positions/{id}",
    "method": "get",
    "permissions": [
      "positions.read"
    ],
    "query": [],
    "binary": false
  },
  "patchApiV1AdminPositionsId": {
    "path": "/api/v1/admin/positions/{id}",
    "method": "patch",
    "permissions": [
      "positions.update"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/UpdateReferenceDto"
    },
    "binary": false
  },
  "deleteApiV1AdminPositionsId": {
    "path": "/api/v1/admin/positions/{id}",
    "method": "delete",
    "permissions": [
      "positions.delete"
    ],
    "query": [],
    "binary": false
  },
  "postApiV1AdminFields": {
    "path": "/api/v1/admin/fields",
    "method": "post",
    "permissions": [
      "fields.create"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/CreateReferenceDto"
    },
    "binary": false
  },
  "getApiV1AdminFields": {
    "path": "/api/v1/admin/fields",
    "method": "get",
    "permissions": [
      "fields.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجوی بخشی از نام؛ فاصله‌ها یکسان و بزرگی حروف نادیده گرفته می‌شود.",
        "schema": {
          "maxLength": 120,
          "example": "تهران",
          "type": "string"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فقط true یا false؛ false به معنای غیرفعال است.",
        "schema": {
          "example": false,
          "type": "boolean"
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف پارامتر برای همهٔ سطوح.",
        "schema": {
          "example": "null",
          "type": "string"
        }
      },
      {
        "name": "hierarchical",
        "required": false,
        "in": "query",
        "description": "ساخت جنگل فقط از نتایج فیلترشده/صفحه؛ فرزند با والد خارج از نتیجه، ریشهٔ نتیجه است.",
        "schema": {
          "default": false,
          "type": "boolean"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار با شناسه به عنوان معیار دوم",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "createdAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      },
      {
        "name": "page",
        "required": false,
        "in": "query",
        "description": "شمارهٔ صفحهٔ رکوردها پیش از ساخت جنگل",
        "schema": {
          "minimum": 1,
          "default": 1,
          "type": "number"
        }
      },
      {
        "name": "limit",
        "required": false,
        "in": "query",
        "description": "حداکثر تعداد رکورد، شامل فرزندان داخل صفحه",
        "schema": {
          "minimum": 1,
          "maximum": 100,
          "default": 20,
          "type": "number"
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminFieldsAll": {
    "path": "/api/v1/admin/fields/all",
    "method": "get",
    "permissions": [
      "fields.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجوی بخشی از نام؛ فاصله‌ها یکسان و بزرگی حروف نادیده گرفته می‌شود.",
        "schema": {
          "maxLength": 120,
          "example": "تهران",
          "type": "string"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فقط true یا false؛ false به معنای غیرفعال است.",
        "schema": {
          "example": false,
          "type": "boolean"
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف پارامتر برای همهٔ سطوح.",
        "schema": {
          "example": "null",
          "type": "string"
        }
      },
      {
        "name": "hierarchical",
        "required": false,
        "in": "query",
        "description": "ساخت جنگل فقط از نتایج فیلترشده/صفحه؛ فرزند با والد خارج از نتیجه، ریشهٔ نتیجه است.",
        "schema": {
          "default": false,
          "type": "boolean"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار با شناسه به عنوان معیار دوم",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "createdAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminFieldsId": {
    "path": "/api/v1/admin/fields/{id}",
    "method": "get",
    "permissions": [
      "fields.read"
    ],
    "query": [],
    "binary": false
  },
  "patchApiV1AdminFieldsId": {
    "path": "/api/v1/admin/fields/{id}",
    "method": "patch",
    "permissions": [
      "fields.update"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/UpdateReferenceDto"
    },
    "binary": false
  },
  "deleteApiV1AdminFieldsId": {
    "path": "/api/v1/admin/fields/{id}",
    "method": "delete",
    "permissions": [
      "fields.delete"
    ],
    "query": [],
    "binary": false
  },
  "postApiV1AdminCompanies": {
    "path": "/api/v1/admin/companies",
    "method": "post",
    "permissions": [
      "companies.create"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/CreateCompanyDto"
    },
    "binary": false
  },
  "getApiV1AdminCompanies": {
    "path": "/api/v1/admin/companies",
    "method": "get",
    "permissions": [
      "companies.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجوی بخشی از نام با یکسان‌سازی فاصله‌ها و بدون حساسیت به بزرگی حروف",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "type",
        "required": false,
        "in": "query",
        "description": "فقط شرکت‌های این نوع",
        "schema": {
          "type": "string",
          "enum": [
            "TYPE_1",
            "TYPE_2",
            "TYPE_3",
            "TYPE_4"
          ]
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فقط رشتهٔ true یا false",
        "schema": {
          "example": false,
          "type": "boolean"
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف برای همهٔ سطوح",
        "schema": {
          "example": "null",
          "type": "string"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار با شناسه به عنوان معیار دوم",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "createdAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      },
      {
        "name": "page",
        "required": false,
        "in": "query",
        "description": "شمارهٔ صفحه",
        "schema": {
          "minimum": 1,
          "default": 1,
          "type": "number"
        }
      },
      {
        "name": "limit",
        "required": false,
        "in": "query",
        "description": "تعداد رکورد در صفحه",
        "schema": {
          "minimum": 1,
          "maximum": 100,
          "default": 20,
          "type": "number"
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminCompaniesAll": {
    "path": "/api/v1/admin/companies/all",
    "method": "get",
    "permissions": [
      "companies.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجوی بخشی از نام با یکسان‌سازی فاصله‌ها و بدون حساسیت به بزرگی حروف",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "type",
        "required": false,
        "in": "query",
        "description": "فقط شرکت‌های این نوع",
        "schema": {
          "type": "string",
          "enum": [
            "TYPE_1",
            "TYPE_2",
            "TYPE_3",
            "TYPE_4"
          ]
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فقط رشتهٔ true یا false",
        "schema": {
          "example": false,
          "type": "boolean"
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف برای همهٔ سطوح",
        "schema": {
          "example": "null",
          "type": "string"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار با شناسه به عنوان معیار دوم",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "createdAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminCompaniesTypeBased": {
    "path": "/api/v1/admin/companies/type-based",
    "method": "get",
    "permissions": [
      "companies.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجوی بخشی از نام با یکسان‌سازی فاصله‌ها و بدون حساسیت به بزرگی حروف",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "type",
        "required": false,
        "in": "query",
        "description": "فقط شرکت‌های این نوع",
        "schema": {
          "type": "string",
          "enum": [
            "TYPE_1",
            "TYPE_2",
            "TYPE_3",
            "TYPE_4"
          ]
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فقط رشتهٔ true یا false",
        "schema": {
          "example": false,
          "type": "boolean"
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف برای همهٔ سطوح",
        "schema": {
          "example": "null",
          "type": "string"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار با شناسه به عنوان معیار دوم",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "name",
            "createdAt"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminCompaniesId": {
    "path": "/api/v1/admin/companies/{id}",
    "method": "get",
    "permissions": [
      "companies.read"
    ],
    "query": [],
    "binary": false
  },
  "patchApiV1AdminCompaniesId": {
    "path": "/api/v1/admin/companies/{id}",
    "method": "patch",
    "permissions": [
      "companies.update"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/UpdateCompanyDto"
    },
    "binary": false
  },
  "deleteApiV1AdminCompaniesId": {
    "path": "/api/v1/admin/companies/{id}",
    "method": "delete",
    "permissions": [
      "companies.delete"
    ],
    "query": [],
    "binary": false
  },
  "postApiV1AdminPersonnel": {
    "path": "/api/v1/admin/personnel",
    "method": "post",
    "permissions": [
      "personnel.create"
    ],
    "query": [],
    "body": {
      "oneOf": [
        {
          "$ref": "#/components/schemas/CreateUnifiedPersonnelDto"
        },
        {
          "$ref": "#/components/schemas/CreatePersonnelDto"
        }
      ]
    },
    "binary": false
  },
  "getApiV1AdminPersonnel": {
    "path": "/api/v1/admin/personnel",
    "method": "get",
    "permissions": [
      "personnel.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجو در کد ملی، نام، نام خانوادگی و کد پرسنلی",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "personId",
        "required": false,
        "in": "query",
        "description": "فیلتر شخص",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "companyId",
        "required": false,
        "in": "query",
        "description": "فیلتر شرکت",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "cityId",
        "required": false,
        "in": "query",
        "description": "فیلتر شهر",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "unitId",
        "required": false,
        "in": "query",
        "description": "فیلتر واحد",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "positionId",
        "required": false,
        "in": "query",
        "description": "فیلتر سمت",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "fieldId",
        "required": false,
        "in": "query",
        "description": "فیلتر رشته",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "nationalCode",
        "required": false,
        "in": "query",
        "description": "بخشی از کد ملی؛ ارقام فارسی نیز پذیرفته می‌شود",
        "schema": {
          "maxLength": 10,
          "type": "string"
        }
      },
      {
        "name": "firstName",
        "required": false,
        "in": "query",
        "description": "بخشی از نام، بدون حساسیت به بزرگی حروف",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "lastName",
        "required": false,
        "in": "query",
        "description": "بخشی از نام خانوادگی",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "personnelCode",
        "required": false,
        "in": "query",
        "description": "بخشی از کد پرسنلی",
        "schema": {
          "maxLength": 50,
          "type": "string"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده",
        "schema": {
          "type": "string",
          "enum": [
            "UNDER_REVIEW",
            "APPROVED",
            "REJECTED"
          ]
        }
      },
      {
        "name": "organizationalStatus",
        "required": false,
        "in": "query",
        "description": "وضعیت مستقل سازمانی؛ UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده",
        "schema": {
          "type": "string",
          "enum": [
            "UNDER_REVIEW",
            "APPROVED",
            "REJECTED"
          ]
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار؛ شناسه معیار دوم صعودی است",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "createdAt",
            "updatedAt",
            "personnelCode",
            "firstName",
            "lastName",
            "nationalCode"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      },
      {
        "name": "page",
        "required": false,
        "in": "query",
        "schema": {
          "minimum": 1,
          "default": 1,
          "type": "number"
        }
      },
      {
        "name": "limit",
        "required": false,
        "in": "query",
        "schema": {
          "minimum": 1,
          "maximum": 100,
          "default": 20,
          "type": "number"
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminPersonnelAll": {
    "path": "/api/v1/admin/personnel/all",
    "method": "get",
    "permissions": [
      "personnel.read"
    ],
    "query": [
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجو در کد ملی، نام، نام خانوادگی و کد پرسنلی",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "personId",
        "required": false,
        "in": "query",
        "description": "فیلتر شخص",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "companyId",
        "required": false,
        "in": "query",
        "description": "فیلتر شرکت",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "cityId",
        "required": false,
        "in": "query",
        "description": "فیلتر شهر",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "unitId",
        "required": false,
        "in": "query",
        "description": "فیلتر واحد",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "positionId",
        "required": false,
        "in": "query",
        "description": "فیلتر سمت",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "fieldId",
        "required": false,
        "in": "query",
        "description": "فیلتر رشته",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "nationalCode",
        "required": false,
        "in": "query",
        "description": "بخشی از کد ملی؛ ارقام فارسی نیز پذیرفته می‌شود",
        "schema": {
          "maxLength": 10,
          "type": "string"
        }
      },
      {
        "name": "firstName",
        "required": false,
        "in": "query",
        "description": "بخشی از نام، بدون حساسیت به بزرگی حروف",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "lastName",
        "required": false,
        "in": "query",
        "description": "بخشی از نام خانوادگی",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "personnelCode",
        "required": false,
        "in": "query",
        "description": "بخشی از کد پرسنلی",
        "schema": {
          "maxLength": 50,
          "type": "string"
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده",
        "schema": {
          "type": "string",
          "enum": [
            "UNDER_REVIEW",
            "APPROVED",
            "REJECTED"
          ]
        }
      },
      {
        "name": "organizationalStatus",
        "required": false,
        "in": "query",
        "description": "وضعیت مستقل سازمانی؛ UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده",
        "schema": {
          "type": "string",
          "enum": [
            "UNDER_REVIEW",
            "APPROVED",
            "REJECTED"
          ]
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی پایدار؛ شناسه معیار دوم صعودی است",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "createdAt",
            "updatedAt",
            "personnelCode",
            "firstName",
            "lastName",
            "nationalCode"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminPersonnelId": {
    "path": "/api/v1/admin/personnel/{id}",
    "method": "get",
    "permissions": [
      "personnel.read"
    ],
    "query": [],
    "binary": false
  },
  "patchApiV1AdminPersonnelId": {
    "path": "/api/v1/admin/personnel/{id}",
    "method": "patch",
    "permissions": [
      "personnel.update"
    ],
    "query": [],
    "body": {
      "oneOf": [
        {
          "$ref": "#/components/schemas/UpdateUnifiedPersonnelDto"
        },
        {
          "$ref": "#/components/schemas/UpdatePersonnelDto"
        }
      ]
    },
    "binary": false
  },
  "deleteApiV1AdminPersonnelId": {
    "path": "/api/v1/admin/personnel/{id}",
    "method": "delete",
    "permissions": [
      "personnel.delete"
    ],
    "query": [],
    "binary": false
  },
  "postApiV1AdminPersonnelCompanions": {
    "path": "/api/v1/admin/personnel-companions",
    "method": "post",
    "permissions": [
      "personnel-companions.create"
    ],
    "query": [],
    "body": {
      "oneOf": [
        {
          "$ref": "#/components/schemas/CreateUnifiedCompanionDto"
        },
        {
          "$ref": "#/components/schemas/CreateCompanionDto"
        }
      ]
    },
    "binary": false
  },
  "getApiV1AdminPersonnelCompanions": {
    "path": "/api/v1/admin/personnel-companions",
    "method": "get",
    "permissions": [
      "personnel-companions.read"
    ],
    "query": [
      {
        "name": "personId",
        "required": false,
        "in": "query",
        "description": "فیلتر شخص همراه",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "cityId",
        "required": false,
        "in": "query",
        "description": "فیلتر شهر",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "relationship",
        "required": false,
        "in": "query",
        "description": "CHILD: فرزند؛ FATHER: پدر؛ MOTHER: مادر؛ SPOUSE: همسر",
        "schema": {
          "type": "string",
          "enum": [
            "CHILD",
            "FATHER",
            "MOTHER",
            "SPOUSE"
          ]
        }
      },
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجو فقط در کد ملی، نام و نام خانوادگی شخص همراه",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "nationalCode",
        "required": false,
        "in": "query",
        "description": "بخشی از کد ملی شخص همراه",
        "schema": {
          "maxLength": 10,
          "type": "string"
        }
      },
      {
        "name": "firstName",
        "required": false,
        "in": "query",
        "description": "بخشی از نام شخص همراه",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "lastName",
        "required": false,
        "in": "query",
        "description": "بخشی از نام خانوادگی شخص همراه",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی مجاز؛ معیار دوم شناسه صعودی",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "createdAt",
            "updatedAt",
            "firstName",
            "lastName",
            "nationalCode",
            "relationship"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      },
      {
        "name": "parentId",
        "required": false,
        "in": "query",
        "description": "فیلتر پرونده پرسنلی والد",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "page",
        "required": false,
        "in": "query",
        "schema": {
          "minimum": 1,
          "default": 1,
          "type": "number"
        }
      },
      {
        "name": "limit",
        "required": false,
        "in": "query",
        "schema": {
          "minimum": 1,
          "maximum": 100,
          "default": 20,
          "type": "number"
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminPersonnelCompanionsAll": {
    "path": "/api/v1/admin/personnel-companions/all",
    "method": "get",
    "permissions": [
      "personnel-companions.read"
    ],
    "query": [
      {
        "name": "personId",
        "required": false,
        "in": "query",
        "description": "فیلتر شخص همراه",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "cityId",
        "required": false,
        "in": "query",
        "description": "فیلتر شهر",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      },
      {
        "name": "relationship",
        "required": false,
        "in": "query",
        "description": "CHILD: فرزند؛ FATHER: پدر؛ MOTHER: مادر؛ SPOUSE: همسر",
        "schema": {
          "type": "string",
          "enum": [
            "CHILD",
            "FATHER",
            "MOTHER",
            "SPOUSE"
          ]
        }
      },
      {
        "name": "search",
        "required": false,
        "in": "query",
        "description": "جستجو فقط در کد ملی، نام و نام خانوادگی شخص همراه",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "nationalCode",
        "required": false,
        "in": "query",
        "description": "بخشی از کد ملی شخص همراه",
        "schema": {
          "maxLength": 10,
          "type": "string"
        }
      },
      {
        "name": "firstName",
        "required": false,
        "in": "query",
        "description": "بخشی از نام شخص همراه",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "lastName",
        "required": false,
        "in": "query",
        "description": "بخشی از نام خانوادگی شخص همراه",
        "schema": {
          "maxLength": 120,
          "type": "string"
        }
      },
      {
        "name": "sortBy",
        "required": false,
        "in": "query",
        "description": "مرتب‌سازی مجاز؛ معیار دوم شناسه صعودی",
        "schema": {
          "default": "createdAt",
          "type": "string",
          "enum": [
            "createdAt",
            "updatedAt",
            "firstName",
            "lastName",
            "nationalCode",
            "relationship"
          ]
        }
      },
      {
        "name": "sortOrder",
        "required": false,
        "in": "query",
        "description": "جهت مرتب‌سازی",
        "schema": {
          "default": "desc",
          "type": "string",
          "enum": [
            "asc",
            "desc"
          ]
        }
      },
      {
        "name": "parentId",
        "required": true,
        "in": "query",
        "description": "الزامی؛ شناسه پرونده پرسنلی موجود و حذف‌نشده. نبودن ۴۰۰ و ناموجود یا حذف‌شده ۴۰۴",
        "schema": {
          "format": "uuid",
          "type": "string"
        }
      }
    ],
    "binary": false
  },
  "getApiV1AdminPersonnelCompanionsId": {
    "path": "/api/v1/admin/personnel-companions/{id}",
    "method": "get",
    "permissions": [
      "personnel-companions.read"
    ],
    "query": [],
    "binary": false
  },
  "patchApiV1AdminPersonnelCompanionsId": {
    "path": "/api/v1/admin/personnel-companions/{id}",
    "method": "patch",
    "permissions": [
      "personnel-companions.update"
    ],
    "query": [],
    "body": {
      "oneOf": [
        {
          "$ref": "#/components/schemas/UpdateUnifiedCompanionDto"
        },
        {
          "$ref": "#/components/schemas/UpdateCompanionDto"
        }
      ]
    },
    "binary": false
  },
  "deleteApiV1AdminPersonnelCompanionsId": {
    "path": "/api/v1/admin/personnel-companions/{id}",
    "method": "delete",
    "permissions": [
      "personnel-companions.delete"
    ],
    "query": [],
    "binary": false
  },
  "postApiV1AdminSmsSend": {
    "path": "/api/v1/admin/sms/send",
    "method": "post",
    "permissions": [
      "sms.send"
    ],
    "query": [],
    "body": {
      "$ref": "#/components/schemas/SendSmsDto"
    },
    "binary": false
  },
  "getApiV1AdminSmsLogs": {
    "path": "/api/v1/admin/sms/logs",
    "method": "get",
    "permissions": [
      "sms.send"
    ],
    "query": [
      {
        "name": "category",
        "required": false,
        "in": "query",
        "description": "فیلتر دسته‌بندی پیامک",
        "schema": {
          "type": "string",
          "enum": [
            "LOGIN",
            "MOBILE_NUMBER_CHANGE",
            "CLUB_ENTRY",
            "POOL_ENTRY",
            "RECREATIONAL_CENTER_ENTRY",
            "SYSTEM_NOTIFICATION"
          ]
        }
      },
      {
        "name": "status",
        "required": false,
        "in": "query",
        "description": "فیلتر وضعیت پیامک",
        "schema": {
          "type": "string",
          "enum": [
            "PENDING",
            "SENDING",
            "SENT",
            "FAILED",
            "UNKNOWN",
            "SKIPPED"
          ]
        }
      },
      {
        "name": "limit",
        "required": false,
        "in": "query",
        "description": "حداکثر تعداد رکورد",
        "schema": {
          "minimum": 1,
          "maximum": 100,
          "default": 50,
          "type": "object"
        }
      }
    ],
    "binary": false
  }
};
export const schemas: Record<string, ContractSchema> = {
  "ApiErrorDetailDto": {
    "type": "object",
    "properties": {
      "field": {
        "type": "string",
        "example": "phoneNumber",
        "description": "فیلدی که اعتبارسنجی آن ناموفق بوده است"
      },
      "message": {
        "type": "string",
        "example": "این فیلد الزامی است.",
        "description": "پیام خطا به زبان فارسی"
      }
    },
    "required": [
      "field",
      "message"
    ]
  },
  "ApiErrorResponseDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": false
      },
      "message": {
        "type": "string",
        "example": "داده‌های ورودی نامعتبر است."
      },
      "errors": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/ApiErrorDetailDto"
        }
      },
      "code": {
        "type": "string",
        "example": "VALIDATION_ERROR"
      },
      "timestamp": {
        "type": "string",
        "example": "2026-01-01T00:00:00.000Z"
      },
      "path": {
        "type": "string",
        "example": "/api/v1/health"
      }
    },
    "required": [
      "success",
      "message",
      "errors",
      "code",
      "timestamp",
      "path"
    ]
  },
  "UserRoleSummaryDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "name": {
        "type": "string",
        "example": "کاربر"
      },
      "slug": {
        "type": "string",
        "example": "user"
      }
    },
    "required": [
      "id",
      "name",
      "slug"
    ]
  },
  "RoleSelectionResponseDto": {
    "type": "object",
    "properties": {
      "requiresRoleSelection": {
        "type": "boolean",
        "enum": [
          true
        ],
        "description": "ورود هنوز تکمیل نشده است؛ حتی برای یک نقش باید انتخاب انجام شود."
      },
      "selectionToken": {
        "type": "string",
        "minLength": 43,
        "maxLength": 43,
        "description": "مجوز محدود انتخاب نقش؛ فقط برای select-role، بدون دسترسی عادی یا نوسازی"
      },
      "roles": {
        "description": "فقط نقش‌های فعلی قابل استفاده؛ بدون مجوزهای نقش‌ها",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/UserRoleSummaryDto"
        }
      },
      "expiresIn": {
        "type": "number",
        "example": 300,
        "description": "عمر مجوز محدود برحسب ثانیه"
      }
    },
    "required": [
      "requiresRoleSelection",
      "selectionToken",
      "roles",
      "expiresIn"
    ]
  },
  "RoleSelectionEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/RoleSelectionResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "IdentifyDto": {
    "type": "object",
    "properties": {
      "nationalCode": {
        "type": "string",
        "example": "0012345679",
        "description": "کد ملی با رقم کنترل معتبر؛ ارقام فارسی نیز پذیرفته می‌شود."
      }
    },
    "required": [
      "nationalCode"
    ]
  },
  "IdentifyResponseDto": {
    "type": "object",
    "properties": {
      "flow": {
        "type": "string",
        "enum": [
          "CONTINUE"
        ],
        "example": "CONTINUE",
        "description": "پاسخ ثابت برای جلوگیری از شناسایی حساب؛ پس از OTP مسیر ادامه تعیین می‌شود."
      },
      "methods": {
        "example": [
          "PASSWORD",
          "OTP"
        ],
        "description": "همیشه یکسان؛ برای حساب بدون رمز از login/otp/request و verify چالش تنظیم رمز دریافت کنید.",
        "type": "array",
        "items": {
          "type": "string"
        }
      }
    },
    "required": [
      "flow",
      "methods"
    ]
  },
  "IdentifyEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/IdentifyResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "OtpRequestResponseDto": {
    "type": "object",
    "properties": {
      "expiresIn": {
        "type": "number",
        "example": 120,
        "description": "اعتبار کد به ثانیه"
      },
      "resendAfter": {
        "type": "number",
        "example": 60,
        "description": "حداقل فاصله ارسال مجدد به ثانیه"
      }
    },
    "required": [
      "expiresIn",
      "resendAfter"
    ]
  },
  "OtpRequestEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/OtpRequestResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "VerifyOtpDto": {
    "type": "object",
    "properties": {
      "nationalCode": {
        "type": "string",
        "example": "0012345679",
        "description": "کد ملی با رقم کنترل معتبر؛ ارقام فارسی نیز پذیرفته می‌شود."
      },
      "code": {
        "type": "string",
        "example": "123456",
        "description": "کد پیامک؛ ۱۲۳۴۵۶ فقط در توسعه با mock معتبر است."
      }
    },
    "required": [
      "nationalCode",
      "code"
    ]
  },
  "ChallengeResponseDto": {
    "type": "object",
    "properties": {
      "challenge": {
        "type": "string",
        "description": "چالش تصادفی یک‌بارمصرف؛ در محل امن نگهداری شود.",
        "minLength": 43,
        "maxLength": 43
      },
      "expiresIn": {
        "type": "number",
        "example": 600,
        "description": "اعتبار مجوز به ثانیه"
      }
    },
    "required": [
      "challenge",
      "expiresIn"
    ]
  },
  "ChallengeEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/ChallengeResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "SetPasswordDto": {
    "type": "object",
    "properties": {
      "nationalCode": {
        "type": "string",
        "example": "0012345679",
        "description": "کد ملی با رقم کنترل معتبر؛ ارقام فارسی نیز پذیرفته می‌شود."
      },
      "challenge": {
        "type": "string",
        "description": "چالش یک‌بارمصرف حاصل از تأیید OTP همین عملیات",
        "minLength": 43,
        "maxLength": 43
      },
      "password": {
        "type": "string",
        "minLength": 8,
        "maxLength": 72,
        "description": "حداقل طبق PASSWORD_MIN_LENGTH؛ حداکثر ۷۲ بایت UTF-8."
      }
    },
    "required": [
      "nationalCode",
      "challenge",
      "password"
    ]
  },
  "TokenResponseDto": {
    "type": "object",
    "properties": {
      "accessToken": {
        "type": "string",
        "description": "توکن کوتاه‌عمر دسترسی؛ Bearer"
      },
      "refreshToken": {
        "type": "string",
        "description": "توکن تازه‌سازی یک‌بارمصرف؛ پس از چرخش جایگزین شود."
      },
      "tokenType": {
        "type": "string",
        "enum": [
          "Bearer"
        ],
        "example": "Bearer"
      },
      "expiresIn": {
        "type": "number",
        "example": 900,
        "description": "اعتبار توکن دسترسی به ثانیه"
      }
    },
    "required": [
      "accessToken",
      "refreshToken",
      "tokenType",
      "expiresIn"
    ]
  },
  "TokenEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/TokenResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "PasswordLoginDto": {
    "type": "object",
    "properties": {
      "nationalCode": {
        "type": "string",
        "example": "0012345679",
        "description": "کد ملی با رقم کنترل معتبر؛ ارقام فارسی نیز پذیرفته می‌شود."
      },
      "password": {
        "type": "string",
        "minLength": 1,
        "maxLength": 72,
        "description": "رمز عبور؛ سقف قطعی ۷۲ بایت UTF-8."
      }
    },
    "required": [
      "nationalCode",
      "password"
    ]
  },
  "MessageEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "type": "object",
        "nullable": true,
        "example": null,
        "additionalProperties": false,
        "description": "این عملیات داده‌ای برنمی‌گرداند."
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "RefreshDto": {
    "type": "object",
    "properties": {
      "refreshToken": {
        "type": "string",
        "description": "توکن تازه‌سازی آخرین بار صادرشده برای همین نشست"
      }
    },
    "required": [
      "refreshToken"
    ],
    "additionalProperties": false
  },
  "UserAvatarDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "url": {
        "type": "string"
      },
      "mimeType": {
        "type": "string",
        "example": "image/png"
      },
      "size": {
        "example": 204800,
        "oneOf": [
          {
            "type": "integer"
          },
          {
            "type": "string",
            "pattern": "^\\d+$"
          }
        ]
      }
    },
    "required": [
      "id",
      "url",
      "mimeType",
      "size"
    ]
  },
  "MeResponseDto": {
    "type": "object",
    "properties": {
      "accountType": {
        "type": "string",
        "enum": [
          "ADMIN"
        ]
      },
      "personId": {
        "type": "string",
        "format": "uuid"
      },
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "firstName": {
        "type": "string",
        "example": "علی"
      },
      "lastName": {
        "type": "string",
        "example": "رضایی"
      },
      "nationalCode": {
        "type": "string",
        "example": "001***5679"
      },
      "phone": {
        "type": "string",
        "example": "0912***4567",
        "nullable": true
      },
      "status": {
        "type": "string",
        "enum": [
          "ACTIVE"
        ]
      },
      "hasPassword": {
        "type": "boolean",
        "example": true
      },
      "activeRole": {
        "$ref": "#/components/schemas/UserRoleSummaryDto"
      },
      "roles": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/UserRoleSummaryDto"
        }
      },
      "sessionId": {
        "type": "string",
        "format": "uuid"
      },
      "permissions": {
        "example": [
          "files.upload"
        ],
        "type": "array",
        "items": {
          "type": "string"
        }
      },
      "avatar": {
        "nullable": true,
        "type": "object",
        "allOf": [
          {
            "$ref": "#/components/schemas/UserAvatarDto"
          }
        ]
      }
    },
    "required": [
      "accountType",
      "personId",
      "id",
      "firstName",
      "lastName",
      "nationalCode",
      "phone",
      "status",
      "hasPassword",
      "activeRole",
      "roles",
      "sessionId",
      "permissions",
      "avatar"
    ]
  },
  "MeEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/MeResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "WebsiteMeResponseDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "accountType": {
        "type": "string",
        "enum": [
          "WEBSITE"
        ]
      },
      "personId": {
        "type": "string",
        "format": "uuid"
      },
      "firstName": {
        "type": "string"
      },
      "lastName": {
        "type": "string"
      },
      "nationalCode": {
        "type": "string"
      },
      "phone": {
        "type": "string",
        "nullable": true
      },
      "status": {
        "type": "string",
        "enum": [
          "ACTIVE"
        ]
      },
      "hasPassword": {
        "type": "boolean"
      }
    },
    "required": [
      "id",
      "accountType",
      "personId",
      "firstName",
      "lastName",
      "nationalCode",
      "phone",
      "status",
      "hasPassword"
    ]
  },
  "WebsiteMeEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/WebsiteMeResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "SelectRoleDto": {
    "type": "object",
    "properties": {
      "roleId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه نقش قابل استفاده و اختصاص‌یافته به همین حساب مدیر"
      },
      "selectionToken": {
        "type": "string",
        "minLength": 43,
        "maxLength": 43,
        "description": "مجوز موقت و یک‌بارمصرف انتخاب نقش؛ توکن دسترسی یا نوسازی نیست."
      }
    },
    "required": [
      "roleId",
      "selectionToken"
    ],
    "additionalProperties": false
  },
  "AuthenticatedAccountDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "personId": {
        "type": "string",
        "format": "uuid"
      },
      "firstName": {
        "type": "string"
      },
      "lastName": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "personId",
      "firstName",
      "lastName"
    ]
  },
  "AuthenticatedResponseDto": {
    "type": "object",
    "properties": {
      "accessToken": {
        "type": "string",
        "description": "توکن کوتاه‌عمر دسترسی؛ Bearer"
      },
      "refreshToken": {
        "type": "string",
        "description": "توکن تازه‌سازی یک‌بارمصرف؛ پس از چرخش جایگزین شود."
      },
      "tokenType": {
        "type": "string",
        "enum": [
          "Bearer"
        ],
        "example": "Bearer"
      },
      "expiresIn": {
        "type": "number",
        "example": 900,
        "description": "اعتبار توکن دسترسی به ثانیه"
      },
      "authenticated": {
        "type": "boolean",
        "enum": [
          true
        ]
      },
      "activeRole": {
        "$ref": "#/components/schemas/UserRoleSummaryDto"
      },
      "permissions": {
        "example": [
          "users.read"
        ],
        "description": "فهرست تازهٔ نامک مجوزهای مؤثر فقط برای نقش انتخاب‌شده",
        "type": "array",
        "items": {
          "type": "string"
        }
      },
      "user": {
        "$ref": "#/components/schemas/AuthenticatedAccountDto"
      }
    },
    "required": [
      "accessToken",
      "refreshToken",
      "tokenType",
      "expiresIn",
      "authenticated",
      "activeRole",
      "permissions",
      "user"
    ]
  },
  "AuthenticatedEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/AuthenticatedResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "AvailableRolesEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/UserRoleSummaryDto"
        }
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "SwitchRoleDto": {
    "type": "object",
    "properties": {
      "roleId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه نقش قابل استفاده و اختصاص‌یافته به همین حساب مدیر"
      }
    },
    "required": [
      "roleId"
    ],
    "additionalProperties": false
  },
  "FileResponseDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "originalName": {
        "type": "string",
        "example": "profile.png"
      },
      "filename": {
        "type": "string",
        "example": "0b1c6f0e-6f1c-4a0e-9d6a-2f6a0e9f8b7c.png"
      },
      "mimeType": {
        "type": "string",
        "example": "image/png"
      },
      "extension": {
        "type": "string",
        "example": "png"
      },
      "size": {
        "example": 204800,
        "description": "حجم به بایت؛ مقدار بزرگ‌تر از عدد امن جاوااسکریپت به‌صورت رشته است.",
        "oneOf": [
          {
            "type": "integer"
          },
          {
            "type": "string",
            "pattern": "^\\d+$"
          }
        ]
      },
      "visibility": {
        "type": "string",
        "enum": [
          "PUBLIC",
          "PRIVATE"
        ]
      },
      "ownerId": {
        "type": "object",
        "format": "uuid",
        "nullable": true
      },
      "url": {
        "type": "string",
        "example": "http://localhost:3000/api/v1/files/public/0b1c6f0e-6f1c-4a0e-9d6a-2f6a0e9f8b7c.png"
      },
      "createdAt": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "originalName",
      "filename",
      "mimeType",
      "extension",
      "size",
      "visibility",
      "url",
      "createdAt"
    ]
  },
  "FileResponseEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/FileResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "CreateRoleDto": {
    "type": "object",
    "properties": {
      "status": {
        "type": "boolean",
        "default": true,
        "description": "وضعیت نقش؛ پیش‌فرض فعال است"
      },
      "name": {
        "type": "string",
        "example": "پشتیبانی",
        "minLength": 2,
        "maxLength": 80
      },
      "slug": {
        "type": "string",
        "example": "support",
        "minLength": 2,
        "maxLength": 80
      },
      "description": {
        "type": "string",
        "example": "دسترسی به تیکت‌های پشتیبانی",
        "maxLength": 255
      }
    },
    "required": [
      "name",
      "slug"
    ]
  },
  "RoleResponseDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "name": {
        "type": "string",
        "example": "مدیر"
      },
      "slug": {
        "type": "string",
        "example": "admin"
      },
      "status": {
        "type": "boolean",
        "example": true,
        "description": "فعال یا غیرفعال بودن نقش برای ورود و دسترسی"
      },
      "description": {
        "type": "object",
        "example": "مدیریت کاربران و فایل‌ها",
        "nullable": true
      },
      "isSystem": {
        "type": "boolean",
        "example": false,
        "description": "نقش سیستمی قابل حذف یا تغییر نامک نیست"
      },
      "createdAt": {
        "type": "string"
      },
      "updatedAt": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "name",
      "slug",
      "status",
      "isSystem",
      "createdAt",
      "updatedAt"
    ]
  },
  "RoleResponseEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/RoleResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "PaginationMetaDto": {
    "type": "object",
    "properties": {
      "page": {
        "type": "number",
        "example": 1
      },
      "limit": {
        "type": "number",
        "example": 20
      },
      "total": {
        "type": "number",
        "example": 42
      },
      "totalPages": {
        "type": "number",
        "example": 3
      }
    },
    "required": [
      "page",
      "limit",
      "total",
      "totalPages"
    ]
  },
  "RoleListResponseDto": {
    "type": "object",
    "properties": {
      "items": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/RoleResponseDto"
        }
      },
      "meta": {
        "$ref": "#/components/schemas/PaginationMetaDto"
      }
    },
    "required": [
      "items",
      "meta"
    ]
  },
  "RoleListResponseEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/RoleListResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "PermissionResponseDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "name": {
        "type": "string",
        "example": "مشاهده کاربران"
      },
      "slug": {
        "type": "string",
        "example": "users.read"
      },
      "description": {
        "type": "object",
        "example": "مشاهده فهرست و جزئیات کاربران",
        "nullable": true
      },
      "createdAt": {
        "type": "string"
      },
      "updatedAt": {
        "type": "string"
      }
    },
    "required": [
      "id",
      "name",
      "slug",
      "createdAt",
      "updatedAt"
    ]
  },
  "RoleDetailResponseDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "name": {
        "type": "string",
        "example": "مدیر"
      },
      "slug": {
        "type": "string",
        "example": "admin"
      },
      "status": {
        "type": "boolean",
        "example": true,
        "description": "فعال یا غیرفعال بودن نقش برای ورود و دسترسی"
      },
      "description": {
        "type": "object",
        "example": "مدیریت کاربران و فایل‌ها",
        "nullable": true
      },
      "isSystem": {
        "type": "boolean",
        "example": false,
        "description": "نقش سیستمی قابل حذف یا تغییر نامک نیست"
      },
      "createdAt": {
        "type": "string"
      },
      "updatedAt": {
        "type": "string"
      },
      "permissions": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/PermissionResponseDto"
        }
      }
    },
    "required": [
      "id",
      "name",
      "slug",
      "status",
      "isSystem",
      "createdAt",
      "updatedAt",
      "permissions"
    ]
  },
  "RoleDetailResponseEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/RoleDetailResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "UpdateRoleDto": {
    "type": "object",
    "properties": {
      "status": {
        "type": "boolean",
        "description": "true برای فعال‌سازی و false برای غیرفعال‌سازی نقش"
      },
      "name": {
        "type": "string",
        "example": "پشتیبانی",
        "minLength": 2,
        "maxLength": 80
      },
      "slug": {
        "type": "string",
        "example": "support",
        "minLength": 2,
        "maxLength": 80
      },
      "description": {
        "type": "string",
        "example": "دسترسی به تیکت‌های پشتیبانی",
        "maxLength": 255
      }
    }
  },
  "RolePermissionsResponseDto": {
    "type": "object",
    "properties": {
      "roleId": {
        "type": "string",
        "format": "uuid"
      },
      "permissions": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/PermissionResponseDto"
        }
      }
    },
    "required": [
      "roleId",
      "permissions"
    ]
  },
  "RolePermissionsResponseEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/RolePermissionsResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "AssignPermissionsDto": {
    "type": "object",
    "properties": {
      "permissionIds": {
        "description": "شناسه دسترسی‌هایی که باید به نقش تخصیص داده شوند",
        "example": [
          "6dd2f7d6-9c86-4e52-8a6f-2d9f9b0d4f11"
        ],
        "type": "array",
        "items": {
          "type": "string"
        }
      }
    },
    "required": [
      "permissionIds"
    ]
  },
  "PermissionListResponseEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/PermissionResponseDto"
        }
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "CreateUserDto": {
    "type": "object",
    "properties": {
      "roleIds": {
        "type": "array",
        "items": {
          "type": "string",
          "format": "uuid"
        },
        "uniqueItems": true,
        "description": "نقش‌های حساب مدیر؛ در ایجاد باید این فهرست یا نام مستعار قدیمی roleId ارسال شود. فهرست خالی با رعایت حفاظت مدیر کل مجاز است."
      },
      "roleId": {
        "type": "string",
        "format": "uuid",
        "deprecated": true,
        "description": "نام مستعار ورودی قدیمی برای فهرست تک‌عضوی؛ با roleIds قابل جمع نیست."
      },
      "firstName": {
        "type": "string",
        "example": "علی",
        "minLength": 2,
        "maxLength": 120
      },
      "lastName": {
        "type": "string",
        "example": "رضایی",
        "minLength": 2,
        "maxLength": 120
      },
      "nationalCode": {
        "type": "string",
        "example": "0012345679",
        "description": "کد ملی ۱۰ رقمی"
      },
      "phone": {
        "type": "string",
        "example": "09121234567",
        "description": "شماره تلفن همراه"
      },
      "status": {
        "type": "string",
        "enum": [
          "ACTIVE",
          "INACTIVE"
        ],
        "default": "ACTIVE"
      }
    },
    "required": [
      "firstName",
      "lastName",
      "nationalCode",
      "phone"
    ],
    "additionalProperties": false,
    "oneOf": [
      {
        "required": [
          "roleIds"
        ],
        "not": {
          "required": [
            "roleId"
          ]
        }
      },
      {
        "required": [
          "roleId"
        ],
        "not": {
          "required": [
            "roleIds"
          ]
        }
      }
    ]
  },
  "UpdateUserDto": {
    "type": "object",
    "properties": {
      "roleIds": {
        "type": "array",
        "items": {
          "type": "string",
          "format": "uuid"
        },
        "uniqueItems": true,
        "description": "نقش‌های حساب مدیر؛ در ایجاد باید این فهرست یا نام مستعار قدیمی roleId ارسال شود. فهرست خالی با رعایت حفاظت مدیر کل مجاز است."
      },
      "roleId": {
        "type": "string",
        "format": "uuid",
        "deprecated": true,
        "description": "نام مستعار ورودی قدیمی برای فهرست تک‌عضوی؛ با roleIds قابل جمع نیست."
      },
      "removeAvatar": {
        "type": "boolean",
        "description": "حذف ارتباط آواتار؛ هم‌زمان با فایل جدید مجاز نیست."
      },
      "firstName": {
        "type": "string",
        "minLength": 2,
        "maxLength": 120
      },
      "lastName": {
        "type": "string",
        "minLength": 2,
        "maxLength": 120
      },
      "nationalCode": {
        "type": "string",
        "example": "0012345679"
      },
      "phone": {
        "type": "string",
        "example": "09121234567"
      }
    },
    "additionalProperties": false,
    "not": {
      "required": [
        "roleId",
        "roleIds"
      ]
    }
  },
  "PersonInputDto": {
    "type": "object",
    "properties": {
      "nationalCode": {
        "type": "string",
        "example": "0012345679",
        "description": "کد ملی معتبر شخص؛ فقط خواندنی"
      },
      "firstName": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "description": "نام"
      },
      "lastName": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "description": "نام خانوادگی"
      },
      "fatherName": {
        "type": "string",
        "nullable": true,
        "maxLength": 120,
        "description": "نام پدر؛ null برای پاک کردن"
      },
      "phone": {
        "type": "string",
        "nullable": true,
        "description": "شماره همراه اختیاری"
      },
      "gender": {
        "type": "string",
        "enum": [
          "MALE",
          "FEMALE",
          "OTHER",
          "NOT_SPECIFIED"
        ],
        "nullable": true,
        "description": "جنسیت اختیاری"
      },
      "birthDate": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "example": "2000-02-29",
        "description": "تاریخ تولد میلادی معتبر بدون ساعت"
      }
    },
    "required": [
      "nationalCode",
      "firstName",
      "lastName"
    ],
    "additionalProperties": false
  },
  "UserInputDto": {
    "type": "object",
    "properties": {
      "roleIds": {
        "type": "array",
        "items": {
          "type": "string",
          "format": "uuid"
        },
        "uniqueItems": true,
        "description": "نقش‌های حساب مدیر؛ در ایجاد باید این فهرست یا نام مستعار قدیمی roleId ارسال شود. فهرست خالی با رعایت حفاظت مدیر کل مجاز است."
      },
      "roleId": {
        "type": "string",
        "format": "uuid",
        "deprecated": true,
        "description": "نام مستعار ورودی قدیمی برای فهرست تک‌عضوی؛ با roleIds قابل جمع نیست."
      },
      "status": {
        "type": "string",
        "enum": [
          "ACTIVE",
          "INACTIVE"
        ],
        "default": "ACTIVE",
        "description": "وضعیت مستقل حساب"
      },
      "avatarFileId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "description": "فایل تصویر فعال متعلق به درخواست‌کننده؛ فقط حساب مدیر"
      }
    },
    "additionalProperties": false,
    "oneOf": [
      {
        "required": [
          "roleIds"
        ],
        "not": {
          "required": [
            "roleId"
          ]
        }
      },
      {
        "required": [
          "roleId"
        ],
        "not": {
          "required": [
            "roleIds"
          ]
        }
      }
    ]
  },
  "CreateUnifiedUserDto": {
    "type": "object",
    "properties": {
      "person": {
        "description": "هویت؛ مقادیر ثبت شده شخص موجود معتبر و بدون تغییر هستند",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonInputDto"
          }
        ]
      },
      "user": {
        "description": "حساب مدیر بدون رمز عبور اولیه",
        "allOf": [
          {
            "$ref": "#/components/schemas/UserInputDto"
          }
        ]
      },
      "personId": {
        "type": "string",
        "format": "uuid",
        "description": "در صورت ارسال باید متعلق به همان کد ملی باشد"
      }
    },
    "required": [
      "person",
      "user"
    ],
    "additionalProperties": false
  },
  "UpdatePersonInputDto": {
    "type": "object",
    "properties": {
      "nationalCode": {
        "type": "string",
        "example": "0012345679",
        "description": "کد ملی معتبر شخص؛ فقط خواندنی"
      },
      "firstName": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "description": "نام"
      },
      "lastName": {
        "type": "string",
        "minLength": 1,
        "maxLength": 120,
        "description": "نام خانوادگی"
      },
      "fatherName": {
        "type": "string",
        "nullable": true,
        "maxLength": 120,
        "description": "نام پدر؛ null برای پاک کردن"
      },
      "phone": {
        "type": "string",
        "nullable": true,
        "description": "شماره همراه اختیاری"
      },
      "gender": {
        "type": "string",
        "enum": [
          "MALE",
          "FEMALE",
          "OTHER",
          "NOT_SPECIFIED"
        ],
        "nullable": true,
        "description": "جنسیت اختیاری"
      },
      "birthDate": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "example": "2000-02-29",
        "description": "تاریخ تولد میلادی معتبر بدون ساعت"
      }
    },
    "additionalProperties": false
  },
  "UpdateUserInputDto": {
    "type": "object",
    "properties": {
      "roleIds": {
        "type": "array",
        "items": {
          "type": "string",
          "format": "uuid"
        },
        "uniqueItems": true,
        "description": "نقش‌های حساب مدیر؛ در ایجاد باید این فهرست یا نام مستعار قدیمی roleId ارسال شود. فهرست خالی با رعایت حفاظت مدیر کل مجاز است."
      },
      "roleId": {
        "type": "string",
        "format": "uuid",
        "deprecated": true,
        "description": "نام مستعار ورودی قدیمی برای فهرست تک‌عضوی؛ با roleIds قابل جمع نیست."
      },
      "status": {
        "type": "string",
        "enum": [
          "ACTIVE",
          "INACTIVE"
        ],
        "default": "ACTIVE",
        "description": "وضعیت مستقل حساب"
      },
      "avatarFileId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "description": "فایل تصویر فعال متعلق به درخواست‌کننده؛ فقط حساب مدیر"
      },
      "removeAvatar": {
        "type": "boolean",
        "description": "حذف تصویر فعلی حساب"
      }
    },
    "additionalProperties": false,
    "not": {
      "required": [
        "roleId",
        "roleIds"
      ]
    }
  },
  "UpdateUnifiedUserDto": {
    "type": "object",
    "properties": {
      "person": {
        "description": "ویرایش هویت مشترک شخص فعلی با persons.update",
        "allOf": [
          {
            "$ref": "#/components/schemas/UpdatePersonInputDto"
          }
        ]
      },
      "user": {
        "description": "تنظیمات مستقل حساب؛ تغییر وضعیت نیازمند users.change-status است",
        "allOf": [
          {
            "$ref": "#/components/schemas/UpdateUserInputDto"
          }
        ]
      }
    },
    "additionalProperties": false,
    "anyOf": [
      {
        "required": [
          "person"
        ]
      },
      {
        "required": [
          "user"
        ]
      }
    ]
  },
  "PersonResponseDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شخص"
      },
      "firstName": {
        "type": "string",
        "description": "نام واقعی ثبت شده"
      },
      "lastName": {
        "type": "string",
        "description": "نام خانوادگی واقعی ثبت شده"
      },
      "nationalCode": {
        "type": "string",
        "description": "کد ملی کامل"
      },
      "fatherName": {
        "type": "string",
        "nullable": true,
        "description": "نام پدر"
      },
      "phone": {
        "type": "string",
        "nullable": true,
        "description": "شماره همراه کامل"
      },
      "gender": {
        "type": "string",
        "enum": [
          "MALE",
          "FEMALE",
          "OTHER",
          "NOT_SPECIFIED"
        ],
        "nullable": true,
        "description": "جنسیت"
      },
      "birthDate": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "تاریخ تولد بدون ساعت"
      }
    },
    "required": [
      "id",
      "firstName",
      "lastName",
      "nationalCode",
      "fatherName",
      "phone",
      "gender",
      "birthDate"
    ]
  },
  "UserResponseDto": {
    "type": "object",
    "properties": {
      "person": {
        "description": "هویت کامل واقعی از منبع مشترک Person؛ نام‌های مسطح برای سازگاری حفظ می‌شوند",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonResponseDto"
          }
        ]
      },
      "hasPassword": {
        "type": "boolean",
        "description": "آیا کاربر قبلاً رمز عبور تنظیم کرده است؟",
        "example": false
      },
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "firstName": {
        "type": "string",
        "example": "علی"
      },
      "lastName": {
        "type": "string",
        "example": "رضایی"
      },
      "nationalCode": {
        "type": "string",
        "example": "001****679",
        "description": "کد ملی ماسک‌شده"
      },
      "phone": {
        "type": "string",
        "nullable": true,
        "example": "0912***4567",
        "description": "تلفن ماسک‌شده"
      },
      "status": {
        "type": "string",
        "enum": [
          "ACTIVE",
          "INACTIVE"
        ]
      },
      "roles": {
        "description": "نقش‌های تخصیص‌یافته قابل استفاده؛ نقش فعال فقط به نشست مربوط است.",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/UserRoleSummaryDto"
        }
      },
      "avatar": {
        "nullable": true,
        "type": "object",
        "allOf": [
          {
            "$ref": "#/components/schemas/UserAvatarDto"
          }
        ]
      },
      "createdAt": {
        "type": "string"
      },
      "updatedAt": {
        "type": "string"
      },
      "deletedAt": {
        "type": "object",
        "nullable": true,
        "description": "زمان حذف نرم"
      }
    },
    "required": [
      "person",
      "hasPassword",
      "id",
      "firstName",
      "lastName",
      "nationalCode",
      "phone",
      "status",
      "roles",
      "createdAt",
      "updatedAt"
    ]
  },
  "UserResponseEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/UserResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "UserListResponseDto": {
    "type": "object",
    "properties": {
      "items": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/UserResponseDto"
        }
      },
      "meta": {
        "$ref": "#/components/schemas/PaginationMetaDto"
      }
    },
    "required": [
      "items",
      "meta"
    ]
  },
  "UserListResponseEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/UserListResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "ChangeUserStatusDto": {
    "type": "object",
    "properties": {
      "status": {
        "type": "string",
        "enum": [
          "ACTIVE",
          "INACTIVE"
        ],
        "example": "INACTIVE"
      }
    },
    "required": [
      "status"
    ]
  },
  "PersonLookupDto": {
    "type": "object",
    "properties": {
      "nationalCode": {
        "type": "string",
        "example": "0012345679",
        "description": "کد ملی معتبر شخص؛ فقط خواندنی"
      }
    },
    "required": [
      "nationalCode"
    ],
    "additionalProperties": false
  },
  "PersonLookupResponseDto": {
    "type": "object",
    "properties": {
      "exists": {
        "type": "boolean",
        "description": "وجود شخص حذف نشده"
      },
      "person": {
        "nullable": true,
        "description": "هویت ثبت شده یا null",
        "type": "object",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonResponseDto"
          }
        ]
      }
    },
    "required": [
      "exists",
      "person"
    ]
  },
  "PersonLookupEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/PersonLookupResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "HealthDatabaseDto": {
    "type": "object",
    "properties": {
      "status": {
        "type": "string",
        "enum": [
          "up",
          "down"
        ],
        "example": "up"
      },
      "latencyMs": {
        "type": "number",
        "example": 3,
        "description": "زمان رفت‌وبرگشت درخواست پایگاه داده به میلی‌ثانیه"
      }
    },
    "required": [
      "status",
      "latencyMs"
    ]
  },
  "HealthDataDto": {
    "type": "object",
    "properties": {
      "status": {
        "type": "string",
        "example": "ok"
      },
      "uptime": {
        "type": "number",
        "example": 1234,
        "description": "مدت فعالیت فرآیند به ثانیه"
      },
      "timestamp": {
        "type": "string",
        "example": "2026-01-01T00:00:00.000Z"
      },
      "version": {
        "type": "string",
        "example": "1.0.0"
      },
      "database": {
        "$ref": "#/components/schemas/HealthDatabaseDto"
      }
    },
    "required": [
      "status",
      "uptime",
      "timestamp",
      "version",
      "database"
    ]
  },
  "HealthResponseDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "سرویس در وضعیت سالم است."
      },
      "data": {
        "$ref": "#/components/schemas/HealthDataDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "CreateReferenceDto": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "example": "تهران",
        "minLength": 1,
        "maxLength": 120,
        "description": "نام غیرخالی؛ فاصله‌های اضافی حذف می‌شوند. نام در هر والد حتی پس از حذف نرم رزرو است."
      },
      "parentId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "default": null,
        "description": "والد حذف‌نشده از همین مجموعه؛ null برای ریشه"
      },
      "status": {
        "type": "boolean",
        "default": true,
        "description": "وضعیت؛ مقدار JSON بولی. فرزند فعال نیاز به والد فعال دارد."
      }
    },
    "required": [
      "name"
    ]
  },
  "ReferenceResponseDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "description": "شناسهٔ رکورد"
      },
      "name": {
        "type": "string",
        "example": "تهران",
        "description": "نام یکسان‌شده"
      },
      "parentId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "description": "شناسهٔ والد؛ هیچ رابطه یا محتوای والد در پاسخ وارد نمی‌شود."
      },
      "status": {
        "type": "boolean",
        "example": true,
        "description": "وضعیت فعال بودن"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time",
        "description": "زمان ایجاد به UTC"
      },
      "updatedAt": {
        "type": "string",
        "format": "date-time",
        "description": "زمان آخرین ویرایش به UTC"
      },
      "children": {
        "description": "فقط با hierarchical=true؛ فرزندان داخل همان نتیجه، با عمق دلخواه",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/ReferenceResponseDto"
        }
      }
    },
    "required": [
      "id",
      "name",
      "parentId",
      "status",
      "createdAt",
      "updatedAt"
    ]
  },
  "ReferenceResponseEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/ReferenceResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "ReferenceListResponseDto": {
    "type": "object",
    "properties": {
      "items": {
        "description": "رکوردها یا ریشه‌های جنگل همان صفحه",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/ReferenceResponseDto"
        }
      },
      "meta": {
        "description": "شمارش کل رکوردهای منطبق پیش از صفحه‌بندی/ساخت جنگل",
        "allOf": [
          {
            "$ref": "#/components/schemas/PaginationMetaDto"
          }
        ]
      }
    },
    "required": [
      "items",
      "meta"
    ]
  },
  "ReferenceListResponseEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/ReferenceListResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "ReferenceAllResponseDto": {
    "type": "object",
    "properties": {
      "items": {
        "description": "تمام نتایج؛ هیچ صفحه‌بندی یا محدودیت تعداد اعمال نمی‌شود.",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/ReferenceResponseDto"
        }
      }
    },
    "required": [
      "items"
    ]
  },
  "ReferenceAllResponseEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/ReferenceAllResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "UpdateReferenceDto": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string",
        "example": "تهران",
        "minLength": 1,
        "maxLength": 120,
        "description": "نام جدید؛ مقدار null یا نام خالی مجاز نیست."
      },
      "parentId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "description": "والد جدید از همین مجموعه؛ null برای انتقال به ریشه؛ خود یا زیرمجموعه مجاز نیست."
      },
      "status": {
        "type": "boolean",
        "description": "وضعیت جدید؛ غیرفعال کردن رکورد با فرزند فعال ممنوع است."
      }
    }
  },
  "CreateCompanyDto": {
    "type": "object",
    "properties": {
      "phone": {
        "type": "string",
        "nullable": true,
        "description": "تلفن همراه با اعتبارسنجی و یکسان‌سازی استاندارد پروژه؛ null برای پاک کردن",
        "example": "09121234567"
      },
      "status": {
        "type": "boolean",
        "default": true,
        "description": "وضعیت شرکت؛ مقدار JSON بولی و مستقل از وضعیت والد"
      },
      "representatives": {
        "uniqueItems": true,
        "description": "شناسهٔ کاربران حذف‌نشده؛ تکرار ممنوع، [] پاک کردن همه؛ نبود در PATCH حفظ همهٔ تخصیص‌ها",
        "type": "array",
        "items": {
          "type": "string",
          "format": "uuid"
        }
      },
      "name": {
        "type": "string",
        "example": "شرکت نمونه",
        "minLength": 1,
        "maxLength": 120,
        "description": "نام الزامی و غیرخالی؛ فاصله‌ها یکسان می‌شوند، نام یکتا نیست"
      },
      "type": {
        "type": "string",
        "enum": [
          "TYPE_1",
          "TYPE_2",
          "TYPE_3",
          "TYPE_4"
        ],
        "description": "نوع شرکت؛ نوع یک ریشه و سایر انواع دارای والد هستند"
      },
      "parentId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "description": "نوع یک فقط null یا حذف فیلد؛ سایر انواع UUID شرکت والد حذف‌نشده، بدون ترتیب اجباری انواع"
      }
    },
    "required": [
      "name",
      "type"
    ]
  },
  "CompanyBasicDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "example": "01900000-0000-4000-8000-000000000001",
        "description": "شناسهٔ شرکت"
      },
      "name": {
        "type": "string",
        "example": "شرکت نمونه",
        "description": "نام شرکت"
      },
      "type": {
        "type": "string",
        "enum": [
          "TYPE_1",
          "TYPE_2",
          "TYPE_3",
          "TYPE_4"
        ],
        "example": "TYPE_1",
        "description": "نوع شرکت"
      },
      "parentId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسهٔ والد"
      },
      "phone": {
        "type": "string",
        "nullable": true,
        "example": null,
        "description": "تلفن همراه شرکت"
      },
      "status": {
        "type": "boolean",
        "example": true,
        "description": "وضعیت شرکت"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time",
        "description": "زمان ایجاد به UTC"
      },
      "updatedAt": {
        "type": "string",
        "format": "date-time",
        "description": "زمان ویرایش به UTC"
      },
      "deletedAt": {
        "type": "string",
        "format": "date-time",
        "nullable": true,
        "example": null,
        "description": "زمان حذف نرم؛ در نتایج عادی null"
      }
    },
    "required": [
      "id",
      "name",
      "type",
      "parentId",
      "phone",
      "status",
      "createdAt",
      "updatedAt",
      "deletedAt"
    ]
  },
  "CompanyRepresentativeDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "description": "شناسهٔ کاربر"
      },
      "firstName": {
        "type": "string",
        "example": "علی",
        "description": "نام کاربر"
      },
      "lastName": {
        "type": "string",
        "example": "رضایی",
        "description": "نام خانوادگی کاربر"
      }
    },
    "required": [
      "id",
      "firstName",
      "lastName"
    ]
  },
  "CompanyResponseDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "example": "01900000-0000-4000-8000-000000000001",
        "description": "شناسهٔ شرکت"
      },
      "name": {
        "type": "string",
        "example": "شرکت نمونه",
        "description": "نام شرکت"
      },
      "type": {
        "type": "string",
        "enum": [
          "TYPE_1",
          "TYPE_2",
          "TYPE_3",
          "TYPE_4"
        ],
        "example": "TYPE_1",
        "description": "نوع شرکت"
      },
      "parentId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسهٔ والد"
      },
      "phone": {
        "type": "string",
        "nullable": true,
        "example": null,
        "description": "تلفن همراه شرکت"
      },
      "status": {
        "type": "boolean",
        "example": true,
        "description": "وضعیت شرکت"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time",
        "description": "زمان ایجاد به UTC"
      },
      "updatedAt": {
        "type": "string",
        "format": "date-time",
        "description": "زمان ویرایش به UTC"
      },
      "deletedAt": {
        "type": "string",
        "format": "date-time",
        "nullable": true,
        "example": null,
        "description": "زمان حذف نرم؛ در نتایج عادی null"
      },
      "parent": {
        "nullable": true,
        "description": "اطلاعات پایهٔ والد حذف‌نشده؛ بدون والد بازگشتی، فرزندان یا نمایندگان",
        "type": "object",
        "allOf": [
          {
            "$ref": "#/components/schemas/CompanyBasicDto"
          }
        ]
      },
      "representatives": {
        "description": "نمایندگان حذف‌نشده از پیوندهای حذف‌نشده؛ فقط شناسه و نام، بدون اطلاعات محرمانه",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/CompanyRepresentativeDto"
        }
      }
    },
    "required": [
      "id",
      "name",
      "type",
      "parentId",
      "phone",
      "status",
      "createdAt",
      "updatedAt",
      "deletedAt",
      "parent",
      "representatives"
    ]
  },
  "CompanyEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/CompanyResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "CompanyListDto": {
    "type": "object",
    "properties": {
      "items": {
        "description": "شرکت‌های همان صفحه به صورت تخت",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/CompanyResponseDto"
        }
      },
      "meta": {
        "$ref": "#/components/schemas/PaginationMetaDto"
      }
    },
    "required": [
      "items",
      "meta"
    ]
  },
  "CompanyListEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/CompanyListDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "CompanyAllEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "description": "آرایهٔ تخت و نامحدود نتایج؛ بدون items، meta یا children",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/CompanyResponseDto"
        }
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "CompanyTypeBasedDto": {
    "type": "object",
    "properties": {
      "1": {
        "description": "تمام شرکت‌های TYPE_1؛ همیشه حاضر، حتی خالی",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/CompanyResponseDto"
        }
      },
      "2": {
        "description": "تمام شرکت‌های TYPE_2؛ همیشه حاضر، حتی خالی",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/CompanyResponseDto"
        }
      },
      "3": {
        "description": "تمام شرکت‌های TYPE_3؛ همیشه حاضر، حتی خالی",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/CompanyResponseDto"
        }
      },
      "4": {
        "description": "تمام شرکت‌های TYPE_4؛ همیشه حاضر، حتی خالی",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/CompanyResponseDto"
        }
      }
    },
    "required": [
      "1",
      "2",
      "3",
      "4"
    ],
    "additionalProperties": false
  },
  "CompanyTypeBasedEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/CompanyTypeBasedDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "UpdateCompanyDto": {
    "type": "object",
    "properties": {
      "phone": {
        "type": "string",
        "nullable": true,
        "description": "تلفن همراه با اعتبارسنجی و یکسان‌سازی استاندارد پروژه؛ null برای پاک کردن",
        "example": "09121234567"
      },
      "status": {
        "type": "boolean",
        "default": true,
        "description": "وضعیت شرکت؛ مقدار JSON بولی و مستقل از وضعیت والد"
      },
      "representatives": {
        "uniqueItems": true,
        "description": "شناسهٔ کاربران حذف‌نشده؛ تکرار ممنوع، [] پاک کردن همه؛ نبود در PATCH حفظ همهٔ تخصیص‌ها",
        "type": "array",
        "items": {
          "type": "string",
          "format": "uuid"
        }
      },
      "name": {
        "type": "string",
        "example": "شرکت نمونه",
        "minLength": 1,
        "maxLength": 120,
        "description": "نام جدید؛ null و متن خالی ممنوع"
      },
      "type": {
        "type": "string",
        "enum": [
          "TYPE_1",
          "TYPE_2",
          "TYPE_3",
          "TYPE_4"
        ],
        "description": "نوع جدید؛ رابطهٔ مؤثر با والد فعلی نیز بررسی می‌شود و والد خودکار پاک نمی‌شود"
      },
      "parentId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "description": "والد جدید؛ رابطه با نوع مؤثر بررسی می‌شود، حذف فیلد والد فعلی را حفظ می‌کند"
      }
    }
  },
  "CreatePersonnelDto": {
    "type": "object",
    "properties": {
      "cityId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه شهر فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "unitId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه واحد فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "positionId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه سمت فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "fieldId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه رشته فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "status": {
        "type": "string",
        "enum": [
          "UNDER_REVIEW",
          "APPROVED",
          "REJECTED"
        ],
        "default": "UNDER_REVIEW",
        "description": "وضعیت پرسنلی مستقل؛ UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده"
      },
      "organizationalStatus": {
        "type": "string",
        "enum": [
          "UNDER_REVIEW",
          "APPROVED",
          "REJECTED"
        ],
        "default": "UNDER_REVIEW",
        "description": "وضعیت سازمانی مستقل؛ UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده"
      },
      "companyId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شرکت حذف‌نشده؛ فعال بودن شرکت الزامی نیست"
      },
      "personnelCode": {
        "type": "string",
        "minLength": 1,
        "maxLength": 50,
        "example": "EMP-001",
        "description": "کد پرسنلی پس از حذف فاصله ابتدا و انتها؛ در هر شرکت یکتا، حتی پس از حذف نرم"
      },
      "personId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شخص موجود و حذف‌نشده؛ هویت جدید ایجاد یا ویرایش نمی‌شود"
      }
    },
    "required": [
      "companyId",
      "personnelCode",
      "personId"
    ],
    "additionalProperties": false
  },
  "UpdatePersonnelDto": {
    "type": "object",
    "properties": {
      "cityId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه شهر فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "unitId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه واحد فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "positionId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه سمت فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "fieldId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه رشته فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "status": {
        "type": "string",
        "enum": [
          "UNDER_REVIEW",
          "APPROVED",
          "REJECTED"
        ],
        "default": "UNDER_REVIEW",
        "description": "وضعیت پرسنلی مستقل؛ UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده"
      },
      "organizationalStatus": {
        "type": "string",
        "enum": [
          "UNDER_REVIEW",
          "APPROVED",
          "REJECTED"
        ],
        "default": "UNDER_REVIEW",
        "description": "وضعیت سازمانی مستقل؛ UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده"
      },
      "companyId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شرکت حذف‌نشده؛ فعال بودن شرکت الزامی نیست"
      },
      "personnelCode": {
        "type": "string",
        "minLength": 1,
        "maxLength": 50,
        "example": "EMP-001",
        "description": "کد پرسنلی پس از حذف فاصله ابتدا و انتها؛ در هر شرکت یکتا، حتی پس از حذف نرم"
      }
    },
    "additionalProperties": false
  },
  "PersonnelInputDto": {
    "type": "object",
    "properties": {
      "cityId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه شهر فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "unitId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه واحد فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "positionId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه سمت فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "fieldId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شناسه رشته فعال و حذف‌نشده؛ null برای پاک کردن ارتباط"
      },
      "status": {
        "type": "string",
        "enum": [
          "UNDER_REVIEW",
          "APPROVED",
          "REJECTED"
        ],
        "default": "UNDER_REVIEW",
        "description": "وضعیت پرسنلی مستقل؛ UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده"
      },
      "organizationalStatus": {
        "type": "string",
        "enum": [
          "UNDER_REVIEW",
          "APPROVED",
          "REJECTED"
        ],
        "default": "UNDER_REVIEW",
        "description": "وضعیت سازمانی مستقل؛ UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده"
      },
      "companyId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شرکت حذف‌نشده؛ فعال بودن شرکت الزامی نیست"
      },
      "personnelCode": {
        "type": "string",
        "minLength": 1,
        "maxLength": 50,
        "example": "EMP-001",
        "description": "کد پرسنلی پس از حذف فاصله ابتدا و انتها؛ در هر شرکت یکتا، حتی پس از حذف نرم"
      }
    },
    "required": [
      "companyId",
      "personnelCode"
    ],
    "additionalProperties": false
  },
  "CreateUnifiedPersonnelDto": {
    "type": "object",
    "properties": {
      "person": {
        "description": "هویت؛ شخص موجود بدون تغییر استفاده می‌شود",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonInputDto"
          }
        ]
      },
      "personnel": {
        "description": "اطلاعات پرونده پرسنلی",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonnelInputDto"
          }
        ]
      },
      "personId": {
        "type": "string",
        "format": "uuid",
        "description": "در صورت ارسال باید با کد ملی همان شخص مطابقت داشته باشد"
      }
    },
    "required": [
      "person",
      "personnel"
    ],
    "additionalProperties": false
  },
  "UpdateUnifiedPersonnelDto": {
    "type": "object",
    "properties": {
      "person": {
        "description": "ویرایش هویت مشترک؛ نیازمند persons.update",
        "allOf": [
          {
            "$ref": "#/components/schemas/UpdatePersonInputDto"
          }
        ]
      },
      "personnel": {
        "description": "ویرایش مستقل پرونده",
        "allOf": [
          {
            "$ref": "#/components/schemas/UpdatePersonnelDto"
          }
        ]
      }
    },
    "additionalProperties": false,
    "anyOf": [
      {
        "required": [
          "person"
        ]
      },
      {
        "required": [
          "personnel"
        ]
      }
    ]
  },
  "PersonnelPersonDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شخص"
      },
      "firstName": {
        "type": "string",
        "description": "نام"
      },
      "lastName": {
        "type": "string",
        "description": "نام خانوادگی"
      },
      "nationalCode": {
        "type": "string",
        "example": "0012345679",
        "description": "کد ملی؛ فقط برای مدیر مجاز و بدون پوشاندن ارقام"
      },
      "phone": {
        "type": "string",
        "nullable": true,
        "example": null,
        "description": "شماره همراه؛ فقط برای مدیر مجاز"
      },
      "fatherName": {
        "type": "string",
        "nullable": true,
        "description": "نام پدر"
      },
      "gender": {
        "type": "string",
        "enum": [
          "MALE",
          "FEMALE",
          "OTHER",
          "NOT_SPECIFIED"
        ],
        "nullable": true,
        "description": "جنسیت"
      },
      "birthDate": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "تاریخ تولد"
      }
    },
    "required": [
      "id",
      "firstName",
      "lastName",
      "nationalCode",
      "phone",
      "fatherName",
      "gender",
      "birthDate"
    ]
  },
  "PersonnelCompanyDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه مرجع"
      },
      "name": {
        "type": "string",
        "description": "نام مرجع"
      },
      "type": {
        "type": "string",
        "enum": [
          "TYPE_1",
          "TYPE_2",
          "TYPE_3",
          "TYPE_4"
        ],
        "description": "نوع شرکت"
      }
    },
    "required": [
      "id",
      "name",
      "type"
    ]
  },
  "PersonnelReferenceDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه مرجع"
      },
      "name": {
        "type": "string",
        "description": "نام مرجع"
      }
    },
    "required": [
      "id",
      "name"
    ]
  },
  "PersonnelResponseDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه پرونده پرسنلی"
      },
      "personId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شخص"
      },
      "companyId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شرکت"
      },
      "personnelCode": {
        "type": "string",
        "example": "EMP-001",
        "description": "کد پرسنلی"
      },
      "cityId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "description": "شناسه شهر ذخیره‌شده"
      },
      "unitId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "description": "شناسه واحد ذخیره‌شده"
      },
      "positionId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "description": "شناسه سمت ذخیره‌شده"
      },
      "fieldId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "description": "شناسه رشته ذخیره‌شده"
      },
      "status": {
        "type": "string",
        "enum": [
          "UNDER_REVIEW",
          "APPROVED",
          "REJECTED"
        ],
        "description": "UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده"
      },
      "organizationalStatus": {
        "type": "string",
        "enum": [
          "UNDER_REVIEW",
          "APPROVED",
          "REJECTED"
        ],
        "description": "مستقل از وضعیت پرسنلی؛ UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time",
        "description": "زمان ایجاد به UTC"
      },
      "updatedAt": {
        "type": "string",
        "format": "date-time",
        "description": "زمان آخرین ویرایش به UTC"
      },
      "person": {
        "description": "هویت شخص حذف‌نشده",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonnelPersonDto"
          }
        ]
      },
      "company": {
        "description": "شرکت حذف‌نشده، حتی اگر غیرفعال باشد",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonnelCompanyDto"
          }
        ]
      },
      "city": {
        "nullable": true,
        "description": "شهر؛ مرجع حذف‌شده نمایش داده نمی‌شود",
        "type": "object",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonnelReferenceDto"
          }
        ]
      },
      "unit": {
        "nullable": true,
        "description": "واحد؛ ارتباط با مرجع غیرفعال حفظ می‌شود",
        "type": "object",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonnelReferenceDto"
          }
        ]
      },
      "position": {
        "nullable": true,
        "description": "سمت",
        "type": "object",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonnelReferenceDto"
          }
        ]
      },
      "field": {
        "nullable": true,
        "description": "رشته",
        "type": "object",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonnelReferenceDto"
          }
        ]
      }
    },
    "required": [
      "id",
      "personId",
      "companyId",
      "personnelCode",
      "cityId",
      "unitId",
      "positionId",
      "fieldId",
      "status",
      "organizationalStatus",
      "createdAt",
      "updatedAt",
      "person",
      "company",
      "city",
      "unit",
      "position",
      "field"
    ]
  },
  "PersonnelEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/PersonnelResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "PersonnelListDto": {
    "type": "object",
    "properties": {
      "items": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/PersonnelResponseDto"
        }
      },
      "meta": {
        "$ref": "#/components/schemas/PaginationMetaDto"
      }
    },
    "required": [
      "items",
      "meta"
    ]
  },
  "PersonnelListEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/PersonnelListDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "PersonnelAllEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "description": "تمام نتایج بدون صفحه‌بندی یا سقف پنهان",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/PersonnelResponseDto"
        }
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "CreateCompanionDto": {
    "type": "object",
    "properties": {
      "parentId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه پرونده پرسنلی موجود و حذف‌نشده؛ تایید وضعیت والد لازم نیست"
      },
      "cityId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شهر فعال و حذف‌نشده؛ null برای حذف ارتباط"
      },
      "relationship": {
        "type": "string",
        "enum": [
          "CHILD",
          "FATHER",
          "MOTHER",
          "SPOUSE"
        ],
        "example": "CHILD",
        "description": "CHILD: فرزند؛ FATHER: پدر؛ MOTHER: مادر؛ SPOUSE: همسر"
      },
      "personId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شخص موجود برای قرارداد قدیمی انتخاب شخص"
      }
    },
    "required": [
      "parentId",
      "relationship",
      "personId"
    ],
    "additionalProperties": false
  },
  "UpdateCompanionDto": {
    "type": "object",
    "properties": {
      "parentId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه پرونده پرسنلی موجود و حذف‌نشده؛ تایید وضعیت والد لازم نیست"
      },
      "cityId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شهر فعال و حذف‌نشده؛ null برای حذف ارتباط"
      },
      "relationship": {
        "type": "string",
        "enum": [
          "CHILD",
          "FATHER",
          "MOTHER",
          "SPOUSE"
        ],
        "example": "CHILD",
        "description": "CHILD: فرزند؛ FATHER: پدر؛ MOTHER: مادر؛ SPOUSE: همسر"
      }
    },
    "additionalProperties": false
  },
  "PersonnelCompanionInputDto": {
    "type": "object",
    "properties": {
      "parentId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه پرونده پرسنلی موجود و حذف‌نشده؛ تایید وضعیت والد لازم نیست"
      },
      "cityId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "example": null,
        "description": "شهر فعال و حذف‌نشده؛ null برای حذف ارتباط"
      },
      "relationship": {
        "type": "string",
        "enum": [
          "CHILD",
          "FATHER",
          "MOTHER",
          "SPOUSE"
        ],
        "example": "CHILD",
        "description": "CHILD: فرزند؛ FATHER: پدر؛ MOTHER: مادر؛ SPOUSE: همسر"
      }
    },
    "required": [
      "parentId",
      "relationship"
    ],
    "additionalProperties": false
  },
  "CreateUnifiedCompanionDto": {
    "type": "object",
    "properties": {
      "person": {
        "description": "هویت مشترک شخص همراه",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonInputDto"
          }
        ]
      },
      "companion": {
        "description": "اطلاعات همراه",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonnelCompanionInputDto"
          }
        ]
      },
      "personId": {
        "type": "string",
        "format": "uuid",
        "description": "باید با کد ملی ارسالی مطابق باشد"
      }
    },
    "required": [
      "person",
      "companion"
    ],
    "additionalProperties": false
  },
  "UpdateUnifiedCompanionDto": {
    "type": "object",
    "properties": {
      "person": {
        "description": "ویرایش شخص فعلی؛ تغییر اتصال شخص مجاز نیست",
        "allOf": [
          {
            "$ref": "#/components/schemas/UpdatePersonInputDto"
          }
        ]
      },
      "companion": {
        "description": "ویرایش مستقل اطلاعات همراه",
        "allOf": [
          {
            "$ref": "#/components/schemas/UpdateCompanionDto"
          }
        ]
      }
    },
    "additionalProperties": false,
    "anyOf": [
      {
        "required": [
          "person"
        ]
      },
      {
        "required": [
          "companion"
        ]
      }
    ]
  },
  "CompanionPersonDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شخص"
      },
      "firstName": {
        "type": "string",
        "description": "نام"
      },
      "lastName": {
        "type": "string",
        "description": "نام خانوادگی"
      },
      "nationalCode": {
        "type": "string",
        "example": "0012345679",
        "description": "کد ملی؛ فقط برای مدیر مجاز و بدون پوشاندن ارقام"
      },
      "phone": {
        "type": "string",
        "nullable": true,
        "example": null,
        "description": "شماره همراه؛ فقط برای مدیر مجاز"
      },
      "fatherName": {
        "type": "string",
        "nullable": true,
        "description": "نام پدر"
      },
      "gender": {
        "type": "string",
        "enum": [
          "MALE",
          "FEMALE",
          "OTHER",
          "NOT_SPECIFIED"
        ],
        "nullable": true,
        "description": "جنسیت"
      },
      "birthDate": {
        "type": "string",
        "format": "date",
        "nullable": true,
        "description": "تاریخ تولد"
      }
    },
    "required": [
      "id",
      "firstName",
      "lastName",
      "nationalCode",
      "phone",
      "fatherName",
      "gender",
      "birthDate"
    ]
  },
  "CompanionParentDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه پرونده پرسنلی والد"
      },
      "personnelCode": {
        "type": "string",
        "description": "کد پرسنلی والد"
      },
      "companyId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شرکت والد"
      }
    },
    "required": [
      "id",
      "personnelCode",
      "companyId"
    ]
  },
  "CompanionResponseDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه همراه"
      },
      "parentId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه پرونده والد، نه شناسه شخص"
      },
      "personId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسه شخص همراه"
      },
      "cityId": {
        "type": "string",
        "format": "uuid",
        "nullable": true,
        "description": "شناسه ذخیره‌شده شهر"
      },
      "relationship": {
        "type": "string",
        "enum": [
          "CHILD",
          "FATHER",
          "MOTHER",
          "SPOUSE"
        ],
        "description": "CHILD: فرزند؛ FATHER: پدر؛ MOTHER: مادر؛ SPOUSE: همسر"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time",
        "description": "زمان ایجاد به UTC"
      },
      "updatedAt": {
        "type": "string",
        "format": "date-time",
        "description": "زمان ویرایش به UTC"
      },
      "person": {
        "description": "اطلاعات هویتی فقط برای مدیر دارای مجوز؛ بدون پوشاندن کد ملی و تلفن",
        "allOf": [
          {
            "$ref": "#/components/schemas/CompanionPersonDto"
          }
        ]
      },
      "parent": {
        "description": "اطلاعات پایه پرونده والد",
        "allOf": [
          {
            "$ref": "#/components/schemas/CompanionParentDto"
          }
        ]
      },
      "city": {
        "nullable": true,
        "description": "شهر؛ جزئیات شهر حذف‌شده null است",
        "type": "object",
        "allOf": [
          {
            "$ref": "#/components/schemas/PersonnelReferenceDto"
          }
        ]
      }
    },
    "required": [
      "id",
      "parentId",
      "personId",
      "cityId",
      "relationship",
      "createdAt",
      "updatedAt",
      "person",
      "parent",
      "city"
    ]
  },
  "CompanionEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/CompanionResponseDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "CompanionListDto": {
    "type": "object",
    "properties": {
      "items": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/CompanionResponseDto"
        }
      },
      "meta": {
        "$ref": "#/components/schemas/PaginationMetaDto"
      }
    },
    "required": [
      "items",
      "meta"
    ]
  },
  "CompanionListEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "$ref": "#/components/schemas/CompanionListDto"
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "CompanionAllEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "description": "تمام همراهان والد الزامی؛ بدون سقف یا صفحه‌بندی",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/CompanionResponseDto"
        }
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "SmsCategory": {
    "type": "string",
    "enum": [
      "LOGIN",
      "MOBILE_NUMBER_CHANGE",
      "CLUB_ENTRY",
      "POOL_ENTRY",
      "RECREATIONAL_CENTER_ENTRY",
      "SYSTEM_NOTIFICATION"
    ],
    "description": "دسته‌بندی الزامی پیامک: ورود، تغییر موبایل، ورود باشگاه، استخر، مرکز تفریحی یا اعلان سامانه."
  },
  "SmsAccountType": {
    "type": "string",
    "enum": [
      "ADMIN",
      "WEBSITE"
    ],
    "description": "نوع حساب گیرندگان؛ شناسه‌های مدیر و وب‌سایت مستقل‌اند و جستجوی ضمنی بین دو نوع انجام نمی‌شود."
  },
  "SendSmsDto": {
    "type": "object",
    "properties": {
      "userIds": {
        "minItems": 1,
        "maxItems": 100,
        "uniqueItems": true,
        "description": "شناسهٔ حساب‌های حذف‌نشده؛ شماره فقط از شخص مرتبط خوانده می‌شود. نتیجهٔ هر گیرنده مستقل است.",
        "example": [
          "6b9f68cb-b162-49e5-b05c-c64b04dcddc3"
        ],
        "type": "array",
        "items": {
          "type": "string",
          "format": "uuid"
        }
      },
      "message": {
        "type": "string",
        "description": "متن پیامک؛ فقط هنگام ارسال در حافظه است و هرگز در لاگ یا پایگاه داده ذخیره نمی‌شود.",
        "minLength": 1,
        "maxLength": 1800,
        "example": "ورود شما به مجموعه ثبت شد."
      },
      "category": {
        "description": "دسته‌بندی الزامی پیامک: ورود، تغییر موبایل، ورود باشگاه، استخر، مرکز تفریحی یا اعلان سامانه.",
        "example": "SYSTEM_NOTIFICATION",
        "allOf": [
          {
            "$ref": "#/components/schemas/SmsCategory"
          }
        ]
      },
      "accountType": {
        "default": "ADMIN",
        "description": "نوع حساب گیرندگان؛ شناسه‌های مدیر و وب‌سایت مستقل‌اند و جستجوی ضمنی بین دو نوع انجام نمی‌شود.",
        "example": "ADMIN",
        "allOf": [
          {
            "$ref": "#/components/schemas/SmsAccountType"
          }
        ]
      }
    },
    "required": [
      "userIds",
      "message",
      "category"
    ]
  },
  "SmsStatus": {
    "type": "string",
    "enum": [
      "PENDING",
      "SENDING",
      "SENT",
      "FAILED",
      "UNKNOWN",
      "SKIPPED"
    ],
    "description": "SENT فقط پذیرش درگاه است؛ UNKNOWN یا SENDING ممکن است پذیرفته شده باشد و نباید خودکار تکرار شود."
  },
  "SmsRecipientResultDto": {
    "type": "object",
    "properties": {
      "userId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسهٔ حساب درخواست‌شده"
      },
      "logId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسهٔ سابقهٔ پیامک"
      },
      "status": {
        "description": "SENT فقط پذیرش درگاه است؛ UNKNOWN یا SENDING ممکن است پذیرفته شده باشد و نباید خودکار تکرار شود.",
        "allOf": [
          {
            "$ref": "#/components/schemas/SmsStatus"
          }
        ]
      },
      "errorCode": {
        "type": "string",
        "nullable": true,
        "description": "کد امن و ثابت نتیجه؛ متن خام درگاه برگردانده نمی‌شود.",
        "example": null
      },
      "message": {
        "type": "string",
        "description": "توضیح فارسی نتیجهٔ همین گیرنده",
        "example": "پیامک توسط درگاه پذیرفته شد؛ تحویل به گوشی تأیید نشده است."
      },
      "attempts": {
        "type": "number",
        "description": "تعداد تلاش‌های ثبت‌شده",
        "example": 1
      },
      "provider": {
        "type": "string",
        "nullable": true,
        "description": "نام ارائه‌دهندهٔ آخرین تلاش",
        "example": "kavenegar"
      },
      "providerMessageId": {
        "type": "string",
        "nullable": true,
        "description": "شناسهٔ پذیرش درگاه؛ رسید تحویل نیست.",
        "example": "8792343"
      }
    },
    "required": [
      "userId",
      "logId",
      "status",
      "errorCode",
      "message",
      "attempts"
    ]
  },
  "SmsSendResultDto": {
    "type": "object",
    "properties": {
      "batchId": {
        "type": "string",
        "format": "uuid",
        "description": "شناسهٔ پایدار درخواست گروهی"
      },
      "replayed": {
        "type": "boolean",
        "description": "آیا پاسخ از سابقهٔ همان کلید بازخوانی شده است؟",
        "example": false
      },
      "state": {
        "type": "string",
        "enum": [
          "COMPLETED",
          "PROCESSING",
          "INTERRUPTED"
        ],
        "description": "وضعیت پردازش درخواست؛ درخواست قطع‌شده هرگز خودکار ادامه پیدا نمی‌کند.",
        "example": "COMPLETED"
      },
      "total": {
        "type": "number",
        "description": "تعداد کل گیرندگان",
        "example": 2
      },
      "accepted": {
        "type": "number",
        "description": "تعداد پذیرش‌های قطعی درگاه",
        "example": 1
      },
      "failed": {
        "type": "number",
        "description": "تعداد رد یا خطای قطعی",
        "example": 1
      },
      "uncertain": {
        "type": "number",
        "description": "تعداد نتایج نامطمئن یا در حال ارسال",
        "example": 0
      },
      "skipped": {
        "type": "number",
        "description": "تعداد گیرندگان کنارگذاشته‌شده",
        "example": 0
      },
      "partialSuccess": {
        "type": "boolean",
        "description": "آیا بخشی از گیرندگان پذیرفته شده و بخشی پذیرفته نشده‌اند؟",
        "example": true
      },
      "results": {
        "description": "نتیجهٔ همهٔ گیرندگان به ترتیب ورودی",
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SmsRecipientResultDto"
        }
      }
    },
    "required": [
      "batchId",
      "replayed",
      "state",
      "total",
      "accepted",
      "failed",
      "uncertain",
      "skipped",
      "partialSuccess",
      "results"
    ]
  },
  "SmsSendEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "description": "موفقیت پوش پاسخ فقط به معنای پردازش درخواست است؛ نتیجهٔ ارسال هر گیرنده در این داده است.",
        "allOf": [
          {
            "$ref": "#/components/schemas/SmsSendResultDto"
          }
        ]
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  },
  "SmsLogResponseDto": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "batchId": {
        "type": "string",
        "format": "uuid"
      },
      "requestedUserId": {
        "type": "string",
        "format": "uuid"
      },
      "category": {
        "type": "string",
        "enum": [
          "LOGIN",
          "MOBILE_NUMBER_CHANGE",
          "CLUB_ENTRY",
          "POOL_ENTRY",
          "RECREATIONAL_CENTER_ENTRY",
          "SYSTEM_NOTIFICATION"
        ]
      },
      "status": {
        "type": "string",
        "enum": [
          "PENDING",
          "SENDING",
          "SENT",
          "FAILED",
          "UNKNOWN",
          "SKIPPED"
        ]
      },
      "phone": {
        "type": "object",
        "nullable": true,
        "description": "شماره برای رعایت حریم خصوصی ماسک شده است.",
        "example": "0912****4567"
      },
      "errorCode": {
        "type": "object",
        "nullable": true,
        "example": "INVALID_PHONE"
      },
      "attempts": {
        "type": "number",
        "description": "تعداد تلاش‌های provider"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    },
    "required": [
      "id",
      "batchId",
      "requestedUserId",
      "category",
      "status",
      "phone",
      "errorCode",
      "attempts",
      "createdAt"
    ]
  },
  "SmsLogListEnvelopeDto": {
    "type": "object",
    "properties": {
      "success": {
        "type": "boolean",
        "example": true
      },
      "message": {
        "type": "string",
        "example": "عملیات با موفقیت انجام شد."
      },
      "data": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SmsLogResponseDto"
        }
      }
    },
    "required": [
      "success",
      "message",
      "data"
    ]
  }
};
export const contractHash = '37716f4c0d8f9e073c4db44baac7243e5667bcf8abe4470d039a8f0c92a3608e';
