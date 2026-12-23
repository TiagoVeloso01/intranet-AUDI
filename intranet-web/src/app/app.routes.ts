import { Routes } from '@angular/router';
import { adminGuard, authGuard, logadoGuard, visitanteGuard } from './core/auth.guard';
import { ShellComponent } from './layout/shell.component';
import { HomeComponent } from './pages/home/home.component';
import { UsuariosComponent } from './pages/admin/usuarios/usuarios.component';
import { LoginComponent } from './pages/login/login.component';
import { TrocarSenhaComponent } from './pages/trocar-senha/trocar-senha.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [visitanteGuard] },
  { path: 'trocar-senha', component: TrocarSenhaComponent, canActivate: [logadoGuard] },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', component: HomeComponent },
      { path: 'admin/usuarios', component: UsuariosComponent, canActivate: [adminGuard] },
    ],
  },
  { path: '**', redirectTo: '' },
];
