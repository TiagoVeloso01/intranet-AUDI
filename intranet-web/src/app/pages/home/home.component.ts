import { Component, OnInit, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { ROTULO_FUNCAO } from '../../core/erros';

@Component({
  selector: 'app-home',
  template: `
    @if (auth.usuario(); as u) {
      <h1>Olá, {{ u.nome }}</h1>
      <p>Perfil: {{ rotulo[u.funcao] }}@if (u.unidade) { · {{ u.unidade }} }</p>
    }
    <div class="cartao">
      <p>A lista de auditorias será a próxima etapa.</p>
    </div>
  `,
})
export class HomeComponent implements OnInit {
  auth = inject(AuthService);
  rotulo = ROTULO_FUNCAO;

  // Confirma com o backend que o token ainda vale (se não valer, o interceptor leva ao login)
  ngOnInit() {
    this.auth.me().subscribe();
  }
}
