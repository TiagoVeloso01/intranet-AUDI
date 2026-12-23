/**
 * Diretorias (divisões). O "nome" é o texto salvo no banco e comparado com o e-CGU
 * (maiúscula e acento não importam na comparação). A "sigla" é só para exibição.
 */
export const UNIDADES = [
  { sigla: 'DDG', nome: 'DIVISAO DE AUDITORIA DE DESENVOLVIMENTO ECONOMICO, URBANO E GESTAO' },
  { sigla: 'DHM', nome: 'DIVISAO DE AUDITORIA DE DESENVOLVIMENTO HUMANO E MEIO AMBIENTE' },
  { sigla: 'DDS', nome: 'DIVISAO DE AUDITORIA DE DESENVOLVIMENTO SOCIAL' },
  { sigla: 'DDU', nome: 'DIVISAO DE AUDITORIA DE OBRAS E SERVICOS DE ENGENHARIA' },
  { sigla: 'DCMR', nome: 'DIVISAO DE AUDITORIA CONTABIL E MONITORAMENTO DE RECOMENDACOES' },
  { sigla: 'DEA', nome: 'DIVISÃO ESPECIAL DE APURAÇÃO' },
  { sigla: 'AUDI', nome: 'COORDENADORIA DE AUDITORIA GERAL' },
];

export const NOMES_UNIDADES: string[] = UNIDADES.map((u) => u.nome);
