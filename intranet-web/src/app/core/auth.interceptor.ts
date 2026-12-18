import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { API_URL } from './config';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_URL)) return next(req);

  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token;
  const reqFinal = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(reqFinal).pipe(
    catchError((e: HttpErrorResponse) => {
      const ehLogin = req.url === `${API_URL}/auth/login`;
      // Token inválido ou expirado: volta para o login
      if (e.status === 401 && !ehLogin) auth.logout();
      // Senha provisória ainda não trocada
      if (e.status === 403 && e.error?.message === 'TROCA_DE_SENHA_OBRIGATORIA') {
        auth.marcarTrocaPendente();
        void router.navigate(['/trocar-senha']);
      }
      return throwError(() => e);
    }),
  );
};
