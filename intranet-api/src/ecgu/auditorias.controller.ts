import {
  Controller, Get, Logger, NotFoundException, Param, ParseIntPipe, Post, Query, Req,
  ServiceUnavailableException,
} from '@nestjs/common';
import { VisibilityService } from '../audits/visibility.service';
import { Roles } from '../auth/decorators';
import { norm } from '../common/normalize';
import { ETAPAS } from './ecgu.config';
import { EcguCacheService } from './ecgu-cache.service';

@Controller()
export class AuditoriasController {
  private readonly acessos = new Logger('Acesso');

  constructor(private cache: EcguCacheService, private vis: VisibilityService) {}

  private garantirPronto() {
    if (!this.cache.pronto()) {
      throw new ServiceUnavailableException('Os dados do e-CGU ainda estão sendo carregados. Tente em instantes.');
    }
  }

  @Get('auditorias')
  listar(
    @Req() req: any,
    @Query('busca') busca?: string,
    @Query('situacao') situacao?: string,
    @Query('pagina') pagina = '1',
    @Query('porPagina') porPagina = '20',
  ) {
    this.garantirPronto();
    const pg = Math.max(1, Number(pagina) || 1);
    const por = Math.min(100, Math.max(1, Number(porPagina) || 20));
    const termo = norm(busca);

    const visiveis = this.cache
      .todasAuditorias()
      .map((a) => ({ a, v: this.vis.auditoria(req.user, a as any) }))
      .filter(({ a, v }) => v.visivel
        && (!termo || norm(a.titulo).includes(termo))
        && (!situacao || norm(a.situacao) === norm(situacao)))
      .sort((x, y) => y.a.id - x.a.id);

    return {
      total: visiveis.length,
      pagina: pg,
      porPagina: por,
      atualizadoEm: this.cache.status().atualizadoEm,
      itens: visiveis.slice((pg - 1) * por, pg * por).map(({ a, v }) => ({
        id: a.id, titulo: a.titulo, situacao: a.situacao, etapa: a.etapa, categoria: a.categoria,
        unidadesAuditadas: a.unidadesAuditadas, unidadeResponsavel: a.unidadeResponsavel,
        dtPrevisaoInicio: a.dtPrevisaoInicio, dtPrevisaoFim: a.dtPrevisaoFim,
        papeis: v.papeis,
      })),
    };
  }

  @Get('auditorias/:id')
  detalhe(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    this.garantirPronto();
    const a = this.cache.auditoria(id);
    const v = a && this.vis.auditoria(req.user, a as any);
    // 404 também quando não pode ver: não revela que a auditoria existe
    if (!a || !v?.visivel) throw new NotFoundException('Auditoria não encontrada');

    this.acessos.log(`RF ${req.user.rf} abriu a auditoria ${id}`);
    const itens = this.cache.etapasDe(id);
    return {
      ...a,
      papeis: v.papeis,
      etapas: ETAPAS.map((e) => ({
        chave: e.chave, nome: e.nome, ordem: e.ordem,
        itens: itens.filter((i) => i.etapaChave === e.chave).sort((x, y) => x.id - y.id),
      })),
    };
  }

  @Roles('admin')
  @Get('ecgu/status')
  status() { return this.cache.status(); }

  @Roles('admin')
  @Post('ecgu/atualizar')
  async atualizar() {
    await this.cache.atualizar();
    return this.cache.status();
  }
}
