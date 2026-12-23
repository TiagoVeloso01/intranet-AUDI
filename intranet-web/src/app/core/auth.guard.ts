import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Área da intranet: precisa estar logado e já ter trocado a senha provisória. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.logado()) return router.createUrlTree(['/login']);
  if (auth.deveTrocarSenha()) return router.createUrlTree(['/trocar-senha']);
  return true;
};

/** Tela de troca de senha: só precisa estar logado. */
export const logadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.logado() ? true : inject(Router).createUrlTree(['/login']);
};

/** Tela de login: quem já está logado vai para o início. */
export const visitanteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.logado() ? inject(Router).createUrlTree(['/']) : true;
};

/** Telas de administração. (A segurança de verdade está no backend; isto só evita telas que dariam erro.) */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.usuario()?.funcao === 'admin' ? true : inject(Router).createUrlTree(['/']);
};
