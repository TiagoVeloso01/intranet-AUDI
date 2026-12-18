import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AUDITORIA, ETAPAS, EndpointCfg } from './ecgu.config';
import { EcguClient } from './ecgu.client';
import { Auditoria, EtapaItem, mapAuditoria, mapEtapaItem } from './ecgu.mapper';

const CONCORRENCIA = 3;

@Injectable()
export class EcguCacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EcguCacheService.name);
  private auditorias = new Map<number, Auditoria>();
  private etapasPorAuditoria = new Map<number, EtapaItem[]>();
  private timer?: NodeJS.Timeout;
  private estado = {
    atualizadoEm: null as Date | null,
    atualizando: false,
    erro: null as string | null,
    totalAuditorias: 0,
    totalEtapas: 0,
    etapasSemAuditoria: 0,
  };

  constructor(private client: EcguClient, private config: ConfigService) {}

  onModuleInit() {
    void this.atualizar();
    const minutos = Number(this.config.get('ECGU_REFRESH_MINUTES') ?? 20);
    this.timer = setInterval(() => void this.atualizar(), minutos * 60_000);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private get idsOcultos(): Set<number> {
    return new Set(
      String(this.config.get('ECGU_IDS_OCULTOS') ?? '')
        .split(',').map((x) => Number(x.trim())).filter(Number.isFinite),
    );
  }

  /** Busca tudo do e-CGU e troca o cache de uma vez. Se falhar, o cache antigo continua valendo. */
  async atualizar(): Promise<void> {
    if (this.estado.atualizando) return;
    this.estado.atualizando = true;
    try {
      // Um endpoint compartilhado (relatório) é buscado uma vez só
      const endpoints = new Map<string, EndpointCfg>([[AUDITORIA.endpoint, AUDITORIA]]);
      ETAPAS.forEach((e) => endpoints.set(e.endpoint.endpoint, e.endpoint));

      const brutos = new Map<string, any[]>();
      const fila = [...endpoints.values()];
      for (let i = 0; i < fila.length; i += CONCORRENCIA) {
        await Promise.all(
          fila.slice(i, i + CONCORRENCIA).map(async (cfg) => brutos.set(cfg.endpoint, await this.client.buscarTudo(cfg))),
        );
      }

      const ocultos = this.idsOcultos;
      const auditorias = new Map<number, Auditoria>();
      for (const b of brutos.get(AUDITORIA.endpoint) ?? []) {
        const a = mapAuditoria(b);
        if (Number.isFinite(a.id) && !ocultos.has(a.id)) auditorias.set(a.id, a);
      }

      const etapas = new Map<number, EtapaItem[]>();
      let total = 0;
      let semAuditoria = 0;
      for (const cfg of ETAPAS) {
        for (const b of brutos.get(cfg.endpoint.endpoint) ?? []) {
          if (cfg.filtro && !cfg.filtro(b)) continue;
          const item = mapEtapaItem(b, cfg);
          if (!item) { semAuditoria++; continue; }
          if (!auditorias.has(item.idAuditoria)) continue; // auditoria oculta ou inexistente
          total++;
          const lista = etapas.get(item.idAuditoria) ?? [];
          lista.push(item);
          etapas.set(item.idAuditoria, lista);
        }
      }

      this.auditorias = auditorias;
      this.etapasPorAuditoria = etapas;
      this.estado = {
        ...this.estado,
        atualizadoEm: new Date(), erro: null,
        totalAuditorias: auditorias.size, totalEtapas: total, etapasSemAuditoria: semAuditoria,
      };
      this.logger.log(`Cache atualizado: ${auditorias.size} auditorias, ${total} itens de etapas`);
    } catch (e: any) {
      this.estado.erro = String(e?.message ?? e);
      this.logger.error(`Falha ao atualizar o cache: ${this.estado.erro}`);
    } finally {
      this.estado.atualizando = false;
    }
  }

  pronto() { return this.estado.atualizadoEm !== null; }
  status() { return { ...this.estado }; }
  todasAuditorias(): Auditoria[] { return [...this.auditorias.values()]; }
  auditoria(id: number) { return this.auditorias.get(id); }
  etapasDe(id: number): EtapaItem[] { return this.etapasPorAuditoria.get(id) ?? []; }
}
