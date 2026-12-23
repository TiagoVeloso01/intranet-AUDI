import { strict as assert } from 'assert';
import { VisibilityService } from '../src/audits/visibility.service';

const v = new VisibilityService();
const aud = {
  id: 1,
  unidadeResponsavel: 'DIVISAO DE AUDITORIA DE EXEMPLO',
  supervisores: 'Maria Supervisora Teste',
  equipeAuditoria: 'JOAO EXEMPLO DA SILVA,CARLOS FICTICIO SOUZA,ANA MODELO LIMA',
};
const u = (nome: string, funcao: string, unidade?: string) => ({ rf: '1', nome, funcao, unidade });

// Equipe e supervisor: papel diferente por auditoria
assert.deepEqual(v.auditoria(u('João Exemplo da Silva', 'equipe'), aud), { visivel: true, papeis: ['equipe'] });
assert.deepEqual(v.auditoria(u('MARIA SUPERVISORA TESTE', 'equipe'), aud), { visivel: true, papeis: ['supervisor'] });
// Mesmo nome nos dois campos: mostra os dois papéis
assert.deepEqual(
  v.auditoria(u('Ana', 'equipe'), { ...aud, supervisores: 'ANA', equipeAuditoria: ['ANA', 'JOAO'] }).papeis,
  ['supervisor', 'equipe'],
);
// Quem não está na auditoria não vê
assert.equal(v.auditoria(u('Fulano de Tal', 'equipe'), aud).visivel, false);
// Aceita lista de objetos
assert.equal(v.auditoria(u('JOAO', 'equipe'), { ...aud, equipeAuditoria: [{ nome: 'João' }] }).visivel, true);
// Diretor: só a sua unidade (ignora acento)
assert.equal(v.auditoria(u('D', 'diretor', 'Divisão de Auditoria de Exemplo'), aud).visivel, true);
assert.equal(v.auditoria(u('D', 'diretor', 'DIVISAO DE OUTRA AREA'), aud).visivel, false);
assert.equal(v.auditoria(u('D', 'diretor'), aud).visivel, false);
// Diretor: unidade vinda de unidadesEnvolvidas (sem unidadeResponsavel)
const soEnvolvidas = { id: 2, unidadeResponsavel: null, unidadesEnvolvidas: ['DIVISAO DE AUDITORIA DE EXEMPLO'] };
assert.equal(v.auditoria(u('D', 'diretor', 'Divisão de Auditoria de Exemplo'), soEnvolvidas).visivel, true);
assert.equal(v.auditoria(u('D', 'diretor', 'DIVISAO DE OUTRA AREA'), soEnvolvidas).visivel, false);
// Supervisor (perfil): vê a auditoria em que é supervisor, mesmo de outra divisão
const sup = { rf: '5', nome: 'Maria Supervisora Teste', funcao: 'supervisor', unidade: 'DIVISAO DE OUTRA AREA' };
assert.deepEqual(v.auditoria(sup, aud), { visivel: true, papeis: ['supervisor'] });
assert.equal(v.auditoria({ ...sup, nome: 'Fulano de Tal' }, aud).visivel, false);
// Geral e admin veem tudo
assert.equal(v.auditoria(u('X', 'auditor_geral'), aud).visivel, true);
assert.equal(v.auditoria(u('X', 'admin'), aud).visivel, true);

// Recomendações: RF só entre chaves, resto das tags ignorado
const tags = '11^08^2026, 11~09~2026, 30%06%2021, Concordância, OS 134/2017, alta, {8437378}';
assert.deepEqual(v.rfsDasTags(tags), ['8437378']);
const rec = { tags };
const outro = { rf: '8437378', nome: 'Outro', funcao: 'equipe' };
assert.deepEqual(v.recomendacao(outro, rec, false), { visivel: true, acessoSomenteRecomendacao: true });
assert.deepEqual(v.recomendacao({ ...outro, rf: '999' }, rec, false), { visivel: false, acessoSomenteRecomendacao: false });
assert.deepEqual(v.recomendacao({ ...outro, rf: '999' }, rec, true), { visivel: true, acessoSomenteRecomendacao: false });

// Lista (array): nome com vírgula não é quebrado
assert.equal(v.auditoria(u('SILVA, JOAO', 'equipe'), { ...aud, equipeAuditoria: ['SILVA, JOAO'] }).visivel, true);

console.log('Todas as regras de visibilidade passaram.');
