import { toLista } from '../common/normalize';
import { EtapaCfg, semPrefixo } from './ecgu.config';

export interface Auditoria {
  id: number;
  titulo: string;
  situacao: string | null;
  estado: string | null;
  etapa: string | null;
  categoria: string | null;
  objetivo: string | null;
  origemDemanda: string | null;
  tipo: string | null;
  homemHora: number | null;
  duracaoMeses: number | null;
  dtPrevisaoInicio: string | null;
  dtPrevisaoFim: string | null;
  dtRealizadaInicio: string | null;
  dtRealizadaFim: string | null;
  unidadeResponsavel: string | null;
  unidadesAuditadas: string[];
  unidadesEnvolvidas: string[];
  gerentes: string[];
  supervisores: string[];
  coordenadorEquipe: string[];
  equipeAuditoria: string[];
}

export interface EtapaItem {
  id: number;
  idAuditoria: number;
  etapaChave: string;
  atividade: string;
  titulo: string | null;
  situacao: string | null;
  estado: string | null;
  dtPrevisaoInicio: string | null;
  dtPrevisaoFim: string | null;
  dtRealizadaInicio: string | null;
  dtRealizadaFim: string | null;
  dataUltimaModificacao: string | null;
  total: number | null;
  totalAvaliado: number | null;
}

const s = (v: unknown): string | null => (v == null || v === '' ? null : String(v));
const n = (v: unknown): number | null => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));

export function mapAuditoria(b: any): Auditoria {
  return {
    id: Number(b.id),
    titulo: String(b.titulo ?? ''),
    situacao: s(b.situacao),
    estado: s(b.estado),
    etapa: s(b.etapa),
    categoria: s(b.linhaAcao ?? b.categoria),
    objetivo: s(b.objetivo),
    origemDemanda: s(b.origemDemanda),
    tipo: s(b.tipo),
    homemHora: n(b.homemHora),
    duracaoMeses: n(b.duracaoMeses),
    dtPrevisaoInicio: s(b.dtPrevisaoInicio),
    dtPrevisaoFim: s(b.dtPrevisaoFim),
    dtRealizadaInicio: s(b.dtRealizadaInicio),
    dtRealizadaFim: s(b.dtRealizadaFim),
    unidadeResponsavel: s(b.unidadeResponsavel),
    unidadesAuditadas: toLista(b.unidadesAuditadas),
    unidadesEnvolvidas: toLista(b.unidadesEnvolvidas),
    gerentes: toLista(b.gerentes),
    supervisores: toLista(b.supervisores),
    coordenadorEquipe: toLista(b.coordenadorEquipe),
    equipeAuditoria: toLista(b.equipeAuditoria),
  };
}

/** Devolve null se o item não aponta para nenhuma auditoria. */
export function mapEtapaItem(b: any, etapa: EtapaCfg): EtapaItem | null {
  const idAuditoria = Number(b.idTarefaAssociada);
  if (!Number.isFinite(idAuditoria) || idAuditoria <= 0) return null;
  return {
    id: Number(b.id),
    idAuditoria,
    etapaChave: etapa.chave,
    atividade: semPrefixo(b.atividade),
    titulo: s(b.titulo),
    situacao: s(b.situacao),
    estado: s(b.estado),
    dtPrevisaoInicio: s(b.dtPrevisaoInicio),
    dtPrevisaoFim: s(b.dtPrevisaoFim),
    dtRealizadaInicio: s(b.dtRealizadaInicio),
    dtRealizadaFim: s(b.dtRealizadaFim),
    dataUltimaModificacao: s(b.dataUltimaModificacao),
    total: n(b.total),
    totalAvaliado: n(b.totalAvaliado),
  };
}
