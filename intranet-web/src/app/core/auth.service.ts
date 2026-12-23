import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { API_URL } from './config';

export type Funcao = 'equipe' | 'supervisor' | 'diretor' | 'auditor_geral' | 'admin';

export interface Usuario {
  id: number;
  rf: string;
  nome: string;
  funcao: Funcao;
  unidade: string | null;
}

interface Sessao {
  token: string;
  usuario: Usuario;
  deveTrocarSenha: boolean;
}

interface LoginResposta {
  accessToken: string;
  deveTrocarSenha: boolean;
  usuario: Usuario;
}

interface MeResposta extends Usuario {
  deveTrocarSenha: boolean;
}

// sessionStorage: a sessão acaba quando a aba é fechada (mais seguro para dados de auditoria).
const CHAVE = 'intranet.sessao';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private sessao = signal<Sessao | null>(this.ler());

  readonly usuario = computed(() => this.sessao()?.usuario ?? null);
  readonly logado = computed(() => this.sessao() !== null);
  readonly deveTrocarSenha = computed(() => this.sessao()?.deveTrocarSenha ?? false);

  get token(): string | null {
    return this.sessao()?.token ?? null;
  }

  login(rf: string, senha: string) {
    return this.http.post<LoginResposta>(`${API_URL}/auth/login`, { rf: rf.trim(), senha }).pipe(
      tap((r) => this.guardar({ token: r.accessToken, usuario: r.usuario, deveTrocarSenha: r.deveTrocarSenha })),
    );
  }

  trocarSenha(senhaAtual: string, novaSenha: string) {
    return this.http
      .post(`${API_URL}/auth/trocar-senha`, { senhaAtual, novaSenha })
      .pipe(tap(() => this.atualizar({ deveTrocarSenha: false })));
  }

  /** Pergunta ao backend quem está logado e sincroniza o estado local. */
  me() {
    return this.http.get<MeResposta>(`${API_URL}/auth/me`).pipe(
      tap((m) => {
        const { deveTrocarSenha, ...usuario } = m;
        const atual = this.sessao();
        if (atual) this.guardar({ ...atual, usuario, deveTrocarSenha });
      }),
    );
  }

  marcarTrocaPendente() {
    this.atualizar({ deveTrocarSenha: true });
  }

  logout() {
    sessionStorage.removeItem(CHAVE);
    this.sessao.set(null);
    void this.router.navigate(['/login']);
  }

  private atualizar(parcial: Partial<Sessao>) {
    const atual = this.sessao();
    if (atual) this.guardar({ ...atual, ...parcial });
  }

  private guardar(s: Sessao) {
    sessionStorage.setItem(CHAVE, JSON.stringify(s));
    this.sessao.set(s);
  }

  private ler(): Sessao | null {
    try {
      const bruto = sessionStorage.getItem(CHAVE);
      return bruto ? (JSON.parse(bruto) as Sessao) : null;
    } catch {
      return null;
    }
  }
}
