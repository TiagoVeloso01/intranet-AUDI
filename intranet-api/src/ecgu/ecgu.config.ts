export interface EndpointCfg {
  endpoint: string;
  ordenarPor: string;
  colunas: string;
  extras?: Record<string, string>;
}

export interface EtapaCfg {
  chave: string;
  nome: string;
  ordem: number;
  endpoint: EndpointCfg;
  /** Para endpoints compartilhados (ex.: relatório preliminar e final). */
  filtro?: (itemBruto: any) => boolean;
}

const COLUNAS_BASE =
  'id,situacao,estado,atividade,titulo,idTarefaAssociada,tituloTarefaAssociada,dtPrevisaoInicio,dtPrevisaoFim,dtRealizadaInicio,dtRealizadaFim,prioridade,tags,exportarPara';

/** Parâmetros que se repetem em todas as chamadas (iguais aos do Power BI). */
export const PARAMS_COMUNS: Record<string, string> = {
  direcaoOrdenacao: 'DESC',
  incluirUnidadesInferioresUaig: 'false',
  apenasAbertas: 'false',
  apenasAtrasadas: 'false',
  exibirColunaPendencias: 'false',
  contarRegistros: 'false',
  apenasModificadasNosUltimos30Dias: 'false',
  pendenciasParaUsuarioLogado: 'false',
  pendenciasParaUnidadesEquipesUsuarioLogado: 'false',
  mostrarTarefaBloqueadaPgd: 'true',
};

export const AUDITORIA: EndpointCfg = {
  endpoint: '/api/auth/planejamento/auditoria',
  ordenarPor: 'id',
  extras: {
    incluirUnidadesEnvolvidasInferiores: 'false',
    incluirUnidadesAuditadasInferiores: 'false',
    semTarefaAssociada: 'false',
  },
  colunas:
    'id,situacao,estado,atividade,titulo,idTarefaAssociada,tituloTarefaAssociada,dtPrevisaoInicio,dtPrevisaoFim,dtRealizadaInicio,dtRealizadaFim,prioridade,tags,exportarPara,agendas,localidades,duracaoMeses,homemHora,etapa,gerentes,linhaAcao,objetivo,origemDemanda,processoTrabalho,pessoasJuridicasExaminadas,tipo,objetosAuditoria,unidadesEnvolvidas,unidadesAuditadas,coordenadorEquipe,equipeAuditoria,dadosGerenciais,recursoFinanceiro,recursoFinanceiroSomatorio,valorIndicadorSomatorio,quantidade,supervisores',
};

const RELATORIO: EndpointCfg = {
  endpoint: '/api/auth/relatorioauditoria/relatorio',
  ordenarPor: 'dataUltimaModificacao',
  colunas: COLUNAS_BASE + ',dataUltimaModificacao',
};

const ehPreliminar = (b: any) => semPrefixo(b?.atividade).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === 'RELATORIO PRELIMINAR';

/** O e-CGU devolve "[UAIG] Auditoria"; o Power BI remove o prefixo. */
export function semPrefixo(atividade: unknown): string {
  return String(atividade ?? '').replace(/^\[UAIG\]\s*/, '').trim();
}

/** As etapas, na ordem do fluxo. Para incluir os monitoramentos depois, basta mais uma linha. */
export const ETAPAS: EtapaCfg[] = [
  {
    chave: 'analise_preliminar', nome: 'Análise preliminar', ordem: 1,
    endpoint: { endpoint: '/api/auth/execucao/analise-preliminar', ordenarPor: 'dataUltimaModificacao', colunas: COLUNAS_BASE + ',dataUltimaModificacao,autorUltimaModificacao' },
  },
  {
    chave: 'matriz_planejamento', nome: 'Matriz de planejamento', ordem: 2,
    endpoint: { endpoint: '/api/auth/execucao/matriz-planejamento', ordenarPor: 'id', colunas: COLUNAS_BASE },
  },
  {
    chave: 'escopo_auditoria', nome: 'Escopo de auditoria', ordem: 3,
    endpoint: { endpoint: '/api/auth/escopo/escopo-auditoria', ordenarPor: 'id', colunas: COLUNAS_BASE + ',total,totalAvaliado' },
  },
  {
    chave: 'analise_auditoria', nome: 'Análise de auditoria', ordem: 4,
    endpoint: { endpoint: '/api/auth/execucao/analise-auditoria', ordenarPor: 'dataUltimaModificacao', colunas: COLUNAS_BASE + ',dataUltimaModificacao,autorUltimaModificacao' },
  },
  { chave: 'relatorio_preliminar', nome: 'Relatório preliminar', ordem: 5, endpoint: RELATORIO, filtro: ehPreliminar },
  { chave: 'relatorio_final', nome: 'Relatório final', ordem: 6, endpoint: RELATORIO, filtro: (b) => !ehPreliminar(b) },
  {
    chave: 'achados', nome: 'Achados de auditoria', ordem: 7,
    endpoint: { endpoint: '/api/auth/execucao/achado-auditoria', ordenarPor: 'id', colunas: COLUNAS_BASE },
  },
];
