import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Funcao } from './auth.service';
import { API_URL } from './config';

export interface Unidade {
  sigla: string;
  /** Texto salvo no banco e comparado com o e-CGU. */
  nome: string;
}

export interface UsuarioAdmin {
  id: number;
  rf: string;
  nome: string;
  funcao: Funcao;
  unidade: string | null;
  ativo: boolean;
  deveTrocarSenha: boolean;
  ultimoLogin: string | null;
  criadoEm: string;
}

export interface NovoUsuario {
  rf: string;
  nome: string;
  funcao: Funcao;
  unidade: string;
  senhaProvisoria?: string;
  ativo: boolean;
}

export interface EdicaoUsuario {
  rf: string;
  nome: string;
  funcao: Funcao;
  unidade: string;
  ativo: boolean;
}

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private http = inject(HttpClient);

  listar() {
    return this.http.get<UsuarioAdmin[]>(`${API_URL}/users`);
  }

  unidades() {
    return this.http.get<Unidade[]>(`${API_URL}/unidades`);
  }

  /** Só devolve senhaProvisoria quando foi o sistema que a gerou. */
  criar(dto: NovoUsuario) {
    return this.http.post<UsuarioAdmin & { senhaProvisoria?: string }>(`${API_URL}/users`, dto);
  }

  atualizar(id: number, dto: Partial<EdicaoUsuario>) {
    return this.http.patch<UsuarioAdmin>(`${API_URL}/users/${id}`, dto);
  }

  /** Só devolve senhaProvisoria quando foi o sistema que a gerou. */
  redefinirSenha(id: number, senhaProvisoria?: string) {
    return this.http.post<{ senhaProvisoria?: string }>(
      `${API_URL}/users/${id}/redefinir-senha`,
      senhaProvisoria ? { senhaProvisoria } : {},
    );
  }
}
