import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EndpointCfg, PARAMS_COMUNS } from './ecgu.config';

const MAX_PAGINAS = 5000;
const TENTATIVAS = 3;

@Injectable()
export class EcguClient {
  private readonly logger = new Logger(EcguClient.name);

  constructor(private config: ConfigService) {}

  protected esperar(ms: number) {
    return new Promise((r) => setTimeout(r, ms));
  }

  private get base() {
    return (this.config.get<string>('ECGU_BASE_URL') ?? 'https://ecgu.cgu.gov.br').replace(/\/$/, '');
  }

  private get tamanhoPagina() {
    return Number(this.config.get('ECGU_PAGE_SIZE') ?? 50);
  }

  /** Uma página. A chave vai só no header e nunca aparece em log ou erro. */
  async buscarPagina(cfg: EndpointCfg, offset: number, tamanho = this.tamanhoPagina): Promise<any[]> {
    const chave = this.config.get<string>('ECGU_API_KEY');
    if (!chave) throw new Error('ECGU_API_KEY não está definida no .env');

    const params = new URLSearchParams({
      ...PARAMS_COMUNS,
      ...(cfg.extras ?? {}),
      colunaOrdenacao: cfg.ordenarPor,
      tamanhoPagina: String(tamanho),
      offset: String(offset),
      colunasSelecionadas: cfg.colunas,
    });
    const url = `${this.base}${cfg.endpoint}?${params}`;

    let ultimoErro: Error = new Error('falha desconhecida');
    for (let t = 1; t <= TENTATIVAS; t++) {
      try {
        const res = await fetch(url, {
          headers: { 'chave-api': chave, Accept: 'application/json' },
          signal: AbortSignal.timeout(30_000),
        });
        if (res.ok) {
          const json: any = await res.json();
          if (!Array.isArray(json?.data)) throw new Error(`Resposta sem "data" em ${cfg.endpoint}`);
          return json.data;
        }
        ultimoErro = new Error(`e-CGU respondeu ${res.status} em ${cfg.endpoint}`);
        // 4xx (exceto 429) não adianta repetir
        if (res.status !== 429 && res.status < 500) throw ultimoErro;
      } catch (e: any) {
        ultimoErro = e;
        if (/respondeu 4\d\d/.test(String(e?.message)) && !/429/.test(String(e?.message))) throw e;
      }
      if (t < TENTATIVAS) await this.esperar(1000 * 2 ** (t - 1));
    }
    throw ultimoErro;
  }

  /**
   * Busca todas as páginas. O offset avança pelo que a API realmente devolveu
   * (se ela limitar o tamanho da página, nenhum registro é pulado). Remove repetidos pelo id.
   */
  async buscarTudo(cfg: EndpointCfg): Promise<any[]> {
    const porId = new Map<number, any>();
    let offset = 0;
    for (let p = 0; p < MAX_PAGINAS; p++) {
      const dados = await this.buscarPagina(cfg, offset);
      if (!dados.length) break;
      for (const d of dados) porId.set(Number(d.id), d);
      offset += dados.length;
    }
    this.logger.log(`${cfg.endpoint}: ${porId.size} registros`);
    return [...porId.values()];
  }
}
