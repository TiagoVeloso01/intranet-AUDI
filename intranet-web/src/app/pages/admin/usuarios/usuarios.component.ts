import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService, Funcao } from '../../../core/auth.service';
import { ROTULO_FUNCAO, mensagemDeErro } from '../../../core/erros';
import { SomenteNumerosDirective } from '../../../core/so-numeros.directive';
import { NovoUsuario, Unidade, UsuarioAdmin, UsuariosService } from '../../../core/usuarios.service';

const semAcento = (s: string | null) =>
  (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();

@Component({
  selector: 'app-usuarios',
  imports: [ReactiveFormsModule, DatePipe, SomenteNumerosDirective],
  template: `
    <h1>Usuários</h1>

    <form class="cartao" [formGroup]="form" (ngSubmit)="salvar()">
      <h2>{{ editandoId() === null ? 'Novo usuário' : 'Editar usuário' }}</h2>
      <div class="grade">
        <div>
          <label for="rf">RF</label>
          <input id="rf" formControlName="rf" soNumeros maxlength="7" inputmode="numeric" autocomplete="off" />
          <small [class.erro]="form.controls.rf.dirty && form.controls.rf.invalid">Sete digítos.</small>
        </div>
        <div>
          <label for="nome">Nome (igual ao do e-CGU)</label>
          <input id="nome" formControlName="nome" autocomplete="off" />
        </div>
        <div>
          <label for="funcao">Perfil</label>
          <select id="funcao" formControlName="funcao">
            @for (f of funcoes; track f[0]) {
              <option [value]="f[0]">{{ f[1] }}</option>
            }
          </select>
        </div>
        <div>
          <label for="unidade">Diretoria</label>
          <select id="unidade" formControlName="unidade">
            <option value="" disabled>Selecione...</option>
            @for (d of unidades(); track d.sigla) {
              <option [value]="d.nome" [attr.title]="d.nome">{{ d.sigla }}</option>
            }
          </select>
        </div>
        @if (editandoId() === null) {
          <div>
            <label for="senha">Senha provisória</label>
            <input id="senha" formControlName="senhaProvisoria" autocomplete="off" />
            <small>Mínimo de 8 caracteres. Em branco: o sistema gera uma.</small>
          </div>
        }
        <div class="alinha-fim">
          <label class="inline"><input type="checkbox" formControlName="ativo" /> Usuário ativo</label>
        </div>
      </div>

      @if (erro()) {
        <p class="erro" role="alert">{{ erro() }}</p>
      }
      @if (aviso(); as a) {
        <p class="aviso" role="status">
          {{ a.texto }}
          @if (a.senha) { <strong class="senha">{{ a.senha }}</strong> }
        </p>
      }

      <div class="acoes">
        <button type="submit" [disabled]="form.invalid || salvando()">
          @if (editandoId() === null) { {{ salvando() ? 'Criando...' : 'Criar usuário' }} }
          @else { {{ salvando() ? 'Salvando...' : 'Salvar alterações' }} }
        </button>
        @if (editandoId() !== null) {
          <button type="button" class="secundario" (click)="cancelar()">Cancelar</button>
        }
      </div>
    </form>

    <div class="cartao">
      <h2>Usuários cadastrados</h2>
      <div class="filtro">
        <label for="filtro">Diretoria</label>
        <select id="filtro" [value]="filtroUnidade()" (change)="filtrar($event)">
          <option value="">Todas</option>
          @for (d of unidades(); track d.sigla) {
            <option [value]="d.nome" [attr.title]="d.nome">{{ d.sigla }}</option>
          }
          <option value="__sem__">Sem diretoria</option>
        </select>
        <span class="sub">{{ visiveis().length }} de {{ usuarios().length }} usuários</span>
      </div>
      @if (erroLista()) {
        <p class="erro" role="alert">{{ erroLista() }}</p>
      }
      @if (redefinindo(); as r) {
        <div class="painel" id="painel-senha">
          <h3>Redefinir a senha de {{ r.nome }}</h3>
          <p class="sub">A senha atual deixa de valer e a pessoa terá de criar uma nova no próximo acesso.</p>
          <label for="novaSenha">Nova senha provisória</label>
          <input id="novaSenha" [formControl]="novaSenha" autocomplete="off" />
          <small>Mínimo de 8 caracteres. Em branco: o sistema gera uma.</small>
          @if (erroSenha()) {
            <p class="erro" role="alert">{{ erroSenha() }}</p>
          }
          <div class="acoes">
            <button type="button" (click)="confirmarRedefinicao()" [disabled]="novaSenha.invalid || salvandoSenha()">
              {{ salvandoSenha() ? 'Redefinindo...' : 'Redefinir senha' }}
            </button>
            <button type="button" class="secundario" (click)="cancelarRedefinicao()">Cancelar</button>
          </div>
        </div>
      }
      @if (avisoSenha(); as a) {
        <p class="aviso" role="status">
          {{ a.texto }}
          @if (a.senha) { <strong class="senha">{{ a.senha }}</strong> }
        </p>
      }
      @if (carregando()) {
        <p class="sub">Carregando...</p>
      } @else {
        <div class="rolagem">
          <table>
            <thead>
              <tr>
                <th>RF</th><th>Nome</th><th>Perfil</th><th>Diretoria</th>
                <th>Situação</th><th>Último acesso</th><th></th>
              </tr>
            </thead>
            <tbody>
              @for (u of visiveis(); track u.id) {
                <tr [class.inativo]="!u.ativo" [class.editando]="u.id === editandoId()">
                  <td>{{ u.rf }}</td>
                  <td>{{ u.nome }}</td>
                  <td>{{ rotulo[u.funcao] }}</td>
                  <td [attr.title]="u.unidade">{{ sigla(u.unidade) }}</td>
                  <td>
                    <span class="etiqueta" [class.off]="!u.ativo">{{ u.ativo ? 'Ativo' : 'Inativo' }}</span>
                    @if (u.deveTrocarSenha) { <span class="etiqueta pend">Senha provisória</span> }
                  </td>
                  <td>{{ u.ultimoLogin ? (u.ultimoLogin | date: 'dd/MM/yyyy HH:mm') : 'Nunca' }}</td>
                  <td>
                    <button type="button" class="secundario" (click)="editar(u)">Editar</button>
                    <button type="button" class="secundario" (click)="abrirRedefinicao(u)" [disabled]="u.id === meuId()"
                      [attr.title]="u.id === meuId() ? 'Você não pode redefinir a sua própria senha por aqui' : null">
                      Redefinir senha
                    </button>
                    <button type="button" class="secundario" (click)="alternar(u)" [disabled]="u.id === meuId()">
                      {{ u.ativo ? 'Desativar' : 'Ativar' }}
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7">{{ filtroUnidade() ? 'Nenhum usuário nesta diretoria.' : 'Nenhum usuário cadastrado.' }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class UsuariosComponent implements OnInit {
  private api = inject(UsuariosService);
  auth = inject(AuthService);
  rotulo = ROTULO_FUNCAO;
  funcoes = Object.entries(ROTULO_FUNCAO);

  unidades = signal<Unidade[]>([]);
  usuarios = signal<UsuarioAdmin[]>([]);
  editandoId = signal<number | null>(null);
  filtroUnidade = signal(''); // '' = todas, '__sem__' = usuários sem diretoria, ou o nome da diretoria
  visiveis = computed(() => {
    const f = this.filtroUnidade();
    const lista = this.usuarios();
    if (!f) return lista;
    if (f === '__sem__') return lista.filter((u) => !u.unidade);
    return lista.filter((u) => semAcento(u.unidade) === semAcento(f));
  });
  carregando = signal(true);
  salvando = signal(false);
  erro = signal('');
  erroLista = signal('');
  aviso = signal<{ texto: string; senha?: string } | null>(null);
  // Redefinição de senha
  redefinindo = signal<UsuarioAdmin | null>(null);
  salvandoSenha = signal(false);
  erroSenha = signal('');
  avisoSenha = signal<{ texto: string; senha?: string } | null>(null);
  novaSenha = new FormControl('', { nonNullable: true, validators: [Validators.minLength(8)] });

  private valoresIniciais = {
    rf: '', nome: '', funcao: 'equipe' as Funcao, unidade: '', senhaProvisoria: '', ativo: true,
  };

  form = inject(FormBuilder).nonNullable.group({
    rf: ['', [Validators.required, Validators.pattern(/^\d{7}$/)]],
    nome: ['', [Validators.required, Validators.minLength(3)]],
    funcao: ['equipe' as Funcao, Validators.required],
    unidade: ['', Validators.required],
    senhaProvisoria: ['', Validators.minLength(8)],
    ativo: [true],
  });

  ngOnInit() {
    this.carregar();
    this.api.unidades().subscribe({
      next: (l) => this.unidades.set(l),
      error: (e) => this.erroLista.set(mensagemDeErro(e)),
    });
  }

  filtrar(evento: Event) {
    this.filtroUnidade.set((evento.target as HTMLSelectElement).value);
  }

  meuId() {
    return this.auth.usuario()?.id;
  }

  /** Mostra a sigla; se o texto não estiver na lista, mostra o texto como está. */
  sigla(nome: string | null): string {
    if (!nome) return '—';
    return this.unidades().find((u) => u.nome === nome)?.sigla ?? nome;
  }

  carregar() {
    this.api.listar().subscribe({
      next: (l) => {
        this.usuarios.set(l);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erroLista.set(mensagemDeErro(e));
        this.carregando.set(false);
      },
    });
  }

  salvar() {
    if (this.form.invalid) return;
    if (this.editandoId() === null) this.criar();
    else this.atualizar();
  }

  private criar() {
    const v = this.form.getRawValue();
    const corpo: NovoUsuario = { rf: v.rf.trim(), nome: v.nome.trim(), funcao: v.funcao, unidade: v.unidade, ativo: v.ativo };
    if (v.senhaProvisoria) corpo.senhaProvisoria = v.senhaProvisoria;

    this.iniciar();
    this.api.criar(corpo).subscribe({
      next: (r) => {
        this.aviso.set(
          r.senhaProvisoria
            ? { texto: `Usuário ${r.nome} criado. Senha provisória gerada (anote, ela não aparece de novo):`, senha: r.senhaProvisoria }
            : { texto: `Usuário ${r.nome} criado com a senha provisória que você definiu.` },
        );
        this.form.reset(this.valoresIniciais);
        this.salvando.set(false);
        this.carregar();
      },
      error: (e) => this.falhar(e),
    });
  }

  private atualizar() {
    const id = this.editandoId()!;
    const v = this.form.getRawValue(); // inclui campos desabilitados (valores não mudam)
    this.iniciar();
    this.api
      .atualizar(id, { rf: v.rf.trim(), nome: v.nome.trim(), funcao: v.funcao, unidade: v.unidade, ativo: v.ativo })
      .subscribe({
        next: (r) => {
          this.aviso.set({ texto: `Usuário ${r.nome} atualizado.` });
          this.encerrarEdicao();
          this.salvando.set(false);
          this.carregar();
          if (id === this.meuId()) this.auth.me().subscribe(); // atualiza o nome no topo
        },
        error: (e) => this.falhar(e),
      });
  }

  editar(u: UsuarioAdmin) {
    this.erro.set('');
    this.aviso.set(null);
    this.habilitarTudo();
    this.editandoId.set(u.id);
    this.form.reset({
      rf: u.rf, nome: u.nome, funcao: u.funcao, unidade: u.unidade ?? '', senhaProvisoria: '', ativo: u.ativo,
    });
    this.form.controls.senhaProvisoria.disable();
    // O admin não pode se desativar nem tirar o próprio perfil de administrador
    if (u.id === this.meuId()) {
      this.form.controls.funcao.disable();
      this.form.controls.ativo.disable();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelar() {
    this.erro.set('');
    this.encerrarEdicao();
  }

  alternar(u: UsuarioAdmin) {
    this.erroLista.set('');
    this.api.atualizar(u.id, { ativo: !u.ativo }).subscribe({
      next: () => this.carregar(),
      error: (e) => this.erroLista.set(mensagemDeErro(e)),
    });
  }

  abrirRedefinicao(u: UsuarioAdmin) {
    this.novaSenha.reset('');
    this.erroSenha.set('');
    this.avisoSenha.set(null);
    this.redefinindo.set(u);
    // Leva a tela até o painel, que fica acima da tabela
    setTimeout(() => document.getElementById('painel-senha')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  cancelarRedefinicao() {
    this.redefinindo.set(null);
    this.erroSenha.set('');
  }

  confirmarRedefinicao() {
    const u = this.redefinindo();
    if (!u || this.novaSenha.invalid) return;
    this.salvandoSenha.set(true);
    this.erroSenha.set('');
    this.api.redefinirSenha(u.id, this.novaSenha.value).subscribe({
      next: (r) => {
        this.avisoSenha.set(
          r.senhaProvisoria
            ? { texto: `Senha de ${u.nome} redefinida. Senha provisória gerada (anote, ela não aparece de novo):`, senha: r.senhaProvisoria }
            : { texto: `Senha de ${u.nome} redefinida com a senha provisória que você definiu.` },
        );
        this.redefinindo.set(null);
        this.salvandoSenha.set(false);
        this.carregar(); // atualiza a etiqueta "Senha provisória"
      },
      error: (e) => {
        this.erroSenha.set(mensagemDeErro(e));
        this.salvandoSenha.set(false);
      },
    });
  }

  private iniciar() {
    this.salvando.set(true);
    this.erro.set('');
    this.aviso.set(null);
  }

  private falhar(e: unknown) {
    this.erro.set(mensagemDeErro(e));
    this.salvando.set(false);
  }

  private habilitarTudo() {
    Object.values(this.form.controls).forEach((c) => c.enable());
  }

  private encerrarEdicao() {
    this.editandoId.set(null);
    this.habilitarTudo();
    this.form.reset(this.valoresIniciais);
  }
}
