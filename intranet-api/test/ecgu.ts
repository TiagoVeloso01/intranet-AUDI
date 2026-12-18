import { strict as assert } from 'assert';
import { EcguClient } from '../src/ecgu/ecgu.client';
import { AUDITORIA, ETAPAS } from '../src/ecgu/ecgu.config';
import { mapAuditoria, mapEtapaItem } from '../src/ecgu/ecgu.mapper';

async function main() {
  // ---- Cliente: paginação com limite menor que o pedido, repetidos e retentativa ----
  const todos = Array.from({ length: 5 }, (_, i) => ({ id: 100 - i })); // 100..96
  const chamadas: { offset: number; chave: string | null }[] = [];
  let falhouUmaVez = false;
  (globalThis as any).fetch = async (url: string, init: any) => {
    const u = new URL(url);
    const offset = Number(u.searchParams.get('offset'));
    chamadas.push({ offset, chave: init.headers['chave-api'] });
    if (offset === 2 && !falhouUmaVez) { falhouUmaVez = true; return { ok: false, status: 503 }; }
    // A API limita a página a 2 itens, mesmo se pedirem 50. Depois da 1ª página,
    // um registro novo (101) entra no topo da lista e desloca os demais.
    const lista = offset >= 2 ? [{ id: 101 }, ...todos] : todos;
    const data = lista.slice(offset, offset + 2);
    return { ok: true, status: 200, json: async () => ({ data }) };
  };
  const client = new EcguClient({ get: (k: string) => ({ ECGU_API_KEY: 'segredo' } as any)[k] } as any);
  (client as any).esperar = async () => {};
  const res = await client.buscarTudo(AUDITORIA);
  assert.deepEqual(res.map((r) => r.id).sort((a, b) => a - b), [96, 97, 98, 99, 100], 'sem pular nem duplicar');
  assert.ok(chamadas.every((c) => c.chave === 'segredo'), 'chave enviada no header');
  assert.equal(falhouUmaVez, true, 'houve retentativa após 503');

  // Sem chave: erro claro
  const semChave = new EcguClient({ get: () => undefined } as any);
  await assert.rejects(() => semChave.buscarTudo(AUDITORIA), /ECGU_API_KEY/);

  // Erro 4xx não é repetido
  let n401 = 0;
  (globalThis as any).fetch = async () => { n401++; return { ok: false, status: 401 }; };
  await assert.rejects(() => client.buscarTudo(AUDITORIA), /401/);
  assert.equal(n401, 1);

  // ---- Mapper ----
  const a = mapAuditoria({
    id: 1859574, titulo: 'T', linhaAcao: 'Avaliação', homemHora: '960', unidadeResponsavel: 'DIV X',
    supervisores: ['Maria S.'], equipeAuditoria: [{ nome: 'João' }, 'Carlos'], unidadesAuditadas: ['SEGES'],
  });
  assert.equal(a.categoria, 'Avaliação');
  assert.equal(a.homemHora, 960);
  assert.deepEqual(a.equipeAuditoria, ['João', 'Carlos']);
  assert.deepEqual(a.gerentes, []);

  const relPrel = ETAPAS.find((e) => e.chave === 'relatorio_preliminar')!;
  const relFinal = ETAPAS.find((e) => e.chave === 'relatorio_final')!;
  const bP = { id: 5, atividade: '[UAIG] Relatório Preliminar', idTarefaAssociada: '1859574' };
  const bF = { id: 6, atividade: '[UAIG] Relatório Final', idTarefaAssociada: '1859574' };
  assert.ok(relPrel.filtro!(bP) && !relPrel.filtro!(bF));
  assert.ok(relFinal.filtro!(bF) && !relFinal.filtro!(bP));
  const item = mapEtapaItem(bP, relPrel)!;
  assert.equal(item.idAuditoria, 1859574);
  assert.equal(item.atividade, 'Relatório Preliminar');
  assert.equal(mapEtapaItem({ id: 9, idTarefaAssociada: null }, relPrel), null, 'sem auditoria mãe');
  assert.deepEqual(ETAPAS.map((e) => e.ordem), [1, 2, 3, 4, 5, 6, 7]);

  console.log('Todos os testes do módulo e-CGU passaram.');
}
main().catch((e) => { console.error(e); process.exit(1); });
