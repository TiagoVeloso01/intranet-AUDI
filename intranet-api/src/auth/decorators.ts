import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Rota que o usuário pode acessar mesmo antes de trocar a senha provisória. */
export const ALLOW_PENDING_PASSWORD = 'allowPendingPassword';
export const AllowPendingPassword = () => SetMetadata(ALLOW_PENDING_PASSWORD, true);

export const ROLES = 'roles';
export const Roles = (...funcoes: string[]) => SetMetadata(ROLES, funcoes);
