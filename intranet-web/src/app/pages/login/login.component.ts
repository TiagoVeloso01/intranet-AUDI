import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { mensagemDeErro } from '../../core/erros';
import { SomenteNumerosDirective } from '../../core/so-numeros.directive';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, SomenteNumerosDirective],
  template: `
    <main class="centro">
      <form class="cartao" [formGroup]="form" (ngSubmit)="entrar()">
        <h1>Intranet de Auditorias</h1>
        <p class="sub">Entre com o seu RF e a sua senha.</p>

        <label for="rf">RF</label>
        <input id="rf" formControlName="rf" soNumeros maxlength="7" autocomplete="username" inputmode="numeric" />

        <label for="senha">Senha</label>
        <input id="senha" type="password" formControlName="senha" autocomplete="current-password" />

        @if (erro()) {
          <p class="erro" role="alert">{{ erro() }}</p>
        }

        <button type="submit" [disabled]="form.invalid || carregando()">
          {{ carregando() ? 'Entrando...' : 'Entrar' }}
        </button>
      </form>
    </main>
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  carregando = signal(false);
  erro = signal('');

  form = inject(FormBuilder).nonNullable.group({
    rf: ['', [Validators.required, Validators.pattern(/^\d{7}$/)]],
    senha: ['', Validators.required],
  });

  entrar() {
    if (this.form.invalid) return;
    this.carregando.set(true);
    this.erro.set('');
    const { rf, senha } = this.form.getRawValue();
    this.auth.login(rf, senha).subscribe({
      next: (r) => void this.router.navigate([r.deveTrocarSenha ? '/trocar-senha' : '/']),
      error: (e) => {
        this.erro.set(mensagemDeErro(e));
        this.carregando.set(false);
      },
    });
  }
}
