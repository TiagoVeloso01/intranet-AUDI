import { HttpErrorResponse } from '@angular/common/http';

/** Converte um erro HTTP em uma mensagem amigável para a tela. */
export function mensagemDeErro(e: unknown): string {
  if (!(e instanceof HttpErrorResponse)) return 'Ocorreu um erro inesperado.';
  if (e.status === 0) return 'Não foi possível conectar ao servidor. Verifique se o backend está no ar.';
  if (e.status === 429) return 'Muitas tentativas. Aguarde um minuto e tente de novo.';
  const msg = e.error?.message;
  if (Array.isArray(msg)) return msg.join(' ');
  if (typeof msg === 'string' && msg !== 'TROCA_DE_SENHA_OBRIGATORIA') return msg;
  return 'Ocorreu um erro inesperado. Tente novamente.';
}

export const ROTULO_FUNCAO: Record<string, string> = {
  equipe: 'Equipe',
  supervisor: 'Supervisor',
  diretor: 'Diretor',
  auditor_geral: 'Auditor(a) geral',
  admin: 'Administrador(a)',
};
