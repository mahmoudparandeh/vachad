import type { PersonInputDto, PersonResponseDto, UserResponseDto } from '../api/generated-contracts';

/** Presentation form shared by the original account and representative editors. */
export interface UserFormValue {
  person?: PersonResponseDto;
  identity?: PersonInputDto;
  avatarFileId?: string | null;
  id?: UserResponseDto['id'] | number;
  name: PersonResponseDto['firstName'];
  lastName: PersonResponseDto['lastName'];
  mobileNumber: string;
  avatar: string | null;
  nationalId: PersonResponseDto['nationalCode'];
  isAdmin: boolean | null;
  roleIds: Array<string | number>;
}
export const EMPTY_USER_FORM: UserFormValue = { name: '', lastName: '', mobileNumber: '', nationalId: '', avatar: null, isAdmin: true, roleIds: [] };
