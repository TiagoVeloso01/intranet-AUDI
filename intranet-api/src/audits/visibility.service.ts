import { Injectable } from '@nestjs/common';
import { norm, toNomes } from '../common/normalize';

export type Funcao = 'equipe' | 'supervisor' | 'diretor' | 'auditor_geral' | 'admin';
export type Papel = 'equipe' | 'supervisor';

export interface UsuarioCtx {
  rf: string;
  nome: string;
  funcao: string;
  unidade?: string | null;
}

export interface AuditoriaEcgu {
  id: number;
  unidadeResponsavel?: string | null;
  unidadesEnvolvidas?: unknown;
  equipeAuditoria?: unknown;
  supervisores?: unknown;
  [k: string]: unknown;
}

export interface RecomendacaoEcgu {
  tags?: unknown;
  [k: string]: unknown;
}

@Injectable()
export class VisibilityService {
  /** Em quais papéis o usuário aparece nesta auditoria (pode ser vazio, um ou os dois). */
  papeis(user: UsuarioCtx, auditoria: AuditoriaEcgu): Papel[] {
    const nome = norm(user.nome);
    const papeis: Papel[] = [];
    if (toNomes(auditoria.supervisores).includes(nome)) papeis.push('supervisor');
    if (toNomes(auditoria.equipeAuditoria).includes(nome)) papeis.push('equipe');
    return papeis;
  }

  /** Diretor: a unidade dele é a responsável ou está entre as unidades envolvidas da auditoria. */
  private unidadeDoDiretor(user: UsuarioCtx, a: AuditoriaEcgu): boolean {
    if (!user.unidade) return false;
    const minha = norm(user.unidade);
    return norm(a.unidadeResponsavel) === minha || toNomes(a.unidadesEnvolvidas).includes(minha);
  }

  /** Equipe e supervisor: veem as auditorias em que o nome aparece (supervisores ou equipe), de qualquer divisão. */
  /** Regra de visibilidade da auditoria. "papeis" só informa o vínculo direto (para mostrar na tela). */
  auditoria(user: UsuarioCtx, auditoria: AuditoriaEcgu): { visivel: boolean; papeis: Papel[] } {
    const papeis = this.papeis(user, auditoria);
    switch (user.funcao as Funcao) {
      case 'admin':
      case 'auditor_geral':
        return { visivel: true, papeis };
      case 'diretor':
        return { visivel: this.unidadeDoDiretor(user, auditoria), papeis };
      default:
        return { visivel: papeis.length > 0, papeis };
    }
  }

  /** RFs que aparecem entre chaves em "tags", ex.: "{8437378}". O resto das tags é ignorado. */
  rfsDasTags(tags: unknown): string[] {
    const texto = Array.isArray(tags) ? tags.join(',') : String(tags ?? '');
    return [...texto.matchAll(/\{(\d+)\}/g)].map((m) => m[1]);
  }

  /**
   * Recomendação: visível se o usuário vê a auditoria mãe OU se o RF dele está nas tags.
   * No segundo caso (acessoSomenteRecomendacao = true) ele vê só a recomendação, não a auditoria.
   */
  recomendacao(
    user: UsuarioCtx,
    recomendacao: RecomendacaoEcgu,
    auditoriaMaeVisivel: boolean,
  ): { visivel: boolean; acessoSomenteRecomendacao: boolean } {
    if (auditoriaMaeVisivel) return { visivel: true, acessoSomenteRecomendacao: false };
    const porRf = this.rfsDasTags(recomendacao.tags).includes(String(user.rf).trim());
    return { visivel: porRf, acessoSomenteRecomendacao: porRf };
  }
}
