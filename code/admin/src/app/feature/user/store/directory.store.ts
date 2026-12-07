import { inject } from '@angular/core';
import type { CompanionResponseDto, PersonnelResponseDto, UserResponseDto } from '../../../core/api/generated-contracts';
import { CompanionsApiService, type CompanionsQuery } from '../../../core/service/companions-api.service';
import { PersonnelApiService, type PersonnelQuery } from '../../../core/service/personnel-api.service';
import { UsersApiService, type UsersQuery } from '../../../core/service/users-api.service';
import { directoryStore } from '../../../core/store/directory-store';

export const UsersDirectoryStore = directoryStore<UserResponseDto, UsersQuery>(() => inject(UsersApiService));
export const PersonnelDirectoryStore = directoryStore<PersonnelResponseDto, PersonnelQuery>(() => inject(PersonnelApiService));
export const CompanionsDirectoryStore = directoryStore<CompanionResponseDto, CompanionsQuery>(() => inject(CompanionsApiService));
