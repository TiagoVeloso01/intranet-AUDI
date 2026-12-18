import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { mensagemDeErro } from '../../core/erros';

function senhasIguais(g: AbstractControl): ValidationErrors | null {
  return g.get('novaSenha')?.value === g.get('confirmar')?.value ? null : { diferentes: true };
}

@Component({
  selector: 'app-trocar-senha',
  imports: [ReactiveFormsModule],
  template: `
    <main class="centro">
      <form class="cartao" [formGroup]="form" (ngSubmit)="salvar()">
        <h1>Trocar senha</h1>
        @if (auth.deveTrocarSenha()) {
          <p class="sub">Sua senha é provisória. Defina uma nova senha para continuar.</p>
        }

        <label for="atual">Senha atual</label>
        <input id="atual" type="password" formControlName="senhaAtual" autocomplete="current-password" />

        <label for="nova">Nova senha (mínimo 10 caracteres)</label>
        <input id="nova" type="password" formControlName="novaSenha" autocomplete="new-password" />

        <label for="conf">Repita a nova senha</label>
        <input id="conf" type="password" formControlName="confirmar" autocomplete="new-password" />

        @if (form.errors?.['diferentes'] && form.controls.confirmar.dirty) {
          <p class="erro">As senhas não são iguais.</p>
        }
        @if (erro()) {
          <p class="erro" role="alert">{{ erro() }}</p>
        }

        <button type="submit" [disabled]="form.invalid || carregando()">
          {{ carregando() ? 'Salvando...' : 'Salvar nova senha' }}
        </button>
        <button type="button" class="link" (click)="auth.logout()">Sair</button>
      </form>
    </main>
  `,
})
export class TrocarSenhaComponent {
  auth = inject(AuthService);
  private router = inject(Router);

  carregando = signal(false);
  erro = signal('');

  form = inject(FormBuilder).nonNullable.group(
    {
      senhaAtual: ['', Validators.required],
      novaSenha: ['', [Validators.required, Validators.minLength(10)]],
      confirmar: ['', Validators.required],
    },
    { validators: senhasIguais },
  );

  salvar() {
    if (this.form.invalid) return;
    this.carregando.set(true);
    this.erro.set('');
    const { senhaAtual, novaSenha } = this.form.getRawValue();
    this.auth.trocarSenha(senhaAtual, novaSenha).subscribe({
      next: () => void this.router.navigate(['/']),
      error: (e) => {
        this.erro.set(mensagemDeErro(e));
        this.carregando.set(false);
      },
    });
  }
}
