import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ROTULO_FUNCAO } from '../core/erros';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topo">
      <strong>Intranet de Auditorias</strong>
      <nav class="menu">
        <a routerLink="/" routerLinkActive="ativo" [routerLinkActiveOptions]="{ exact: true }">Início</a>
        @if (auth.usuario()?.funcao === 'admin') {
          <a routerLink="/admin/usuarios" routerLinkActive="ativo">Usuários</a>
        }
      </nav>
      <span class="espaco"></span>
      @if (auth.usuario(); as u) {
        <span class="quem">{{ u.nome }} · {{ rotulo[u.funcao] }}</span>
      }
      <button type="button" class="secundario" (click)="auth.logout()">Sair</button>
    </header>
    <main class="conteudo"><router-outlet /></main>
  `,
})
export class ShellComponent {
  auth = inject(AuthService);
  rotulo = ROTULO_FUNCAO;
}
