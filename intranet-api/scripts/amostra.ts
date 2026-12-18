/**
 * Busca 1 registro de cada endpoint do e-CGU e salva em amostra/ (ignorado pelo Git).
 * Serve para conferir o formato real dos campos. CONTÉM DADOS REAIS: não envie sem anonimizar.
 */
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'fs';
import { EcguClient } from '../src/ecgu/ecgu.client';
import { AUDITORIA, ETAPAS } from '../src/ecgu/ecgu.config';

async function main() {
  const client = new EcguClient({ get: (k: string) => process.env[k] } as any);
  mkdirSync('amostra', { recursive: true });

  const auds = await client.buscarPagina(AUDITORIA, 0, 5);
  writeFileSync('amostra/auditorias.json', JSON.stringify(auds, null, 2));
  console.log(`Auditorias: ${auds.length} registros de amostra`);
  const a = auds[0];
  if (a) {
    console.log('Campos que chegaram:', Object.keys(a).join(', '));
    for (const campo of ['unidadeResponsavel', 'supervisores', 'equipeAuditoria', 'gerentes', 'coordenadorEquipe', 'unidadesAuditadas']) {
      const v = a[campo];
      const tipo = v == null ? 'AUSENTE/NULO' : Array.isArray(v) ? `lista de ${v.length > 0 ? typeof v[0] : 'vazia'}` : typeof v;
      console.log(`  ${campo}: ${tipo}`);
    }
  }

  const vistos = new Set<string>();
  for (const e of ETAPAS) {
    if (vistos.has(e.endpoint.endpoint)) continue;
    vistos.add(e.endpoint.endpoint);
    const itens = await client.buscarPagina(e.endpoint, 0, 3);
    writeFileSync(`amostra/${e.chave}.json`, JSON.stringify(itens, null, 2));
    console.log(`${e.nome}: ${itens.length} registros de amostra`);
  }
  console.log('Arquivos salvos na pasta amostra/');
}
main().catch((e) => { console.error('Erro:', e.message); process.exit(1); });
