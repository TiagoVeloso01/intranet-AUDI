import 'reflect-metadata';
import { strict as assert } from 'assert';
import * as bcrypt from 'bcryptjs';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { LoginDto } from '../src/auth/auth.dto';
import { UNIDADES } from '../src/users/unidades';
import { AtualizarUsuarioDto, CriarUsuarioDto, RedefinirSenhaDto } from '../src/users/users.dto';
import { UsersService } from '../src/users/users.service';

// Banco falso em memória, só para testar a lógica do serviço
const dados: any[] = [];
const filtrar = (obj: any, select?: Record<string, boolean>) =>
  select ? Object.fromEntries(Object.keys(select).filter((k) => select[k]).map((k) => [k, obj[k]])) : obj;
const prisma: any = {
  usuario: {
    findUnique: async ({ where }: any) => dados.find((u) => (where.rf ? u.rf === where.rf : u.id === where.id)) ?? null,
    create: async ({ data, select }: any) => {
      const u = { id: dados.length + 1, ultimoLogin: null, criadoEm: new Date(), ...data };
      dados.push(u);
      return filtrar(u, select);
    },
    update: async ({ where, data, select }: any) => {
      const u = dados.find((x) => x.id === where.id);
      Object.assign(u, data);
      return filtrar(u, select);
    },
  },
};
const svc = new UsersService(prisma);
const erros = (cls: any, obj: any): string[] =>
  validateSync(plainToInstance(cls, obj), { whitelist: true, forbidNonWhitelisted: true }).flatMap((e) =>
    Object.values(e.constraints ?? {}),
  );
const nomeDe = (sigla: string) => UNIDADES.find((u) => u.sigla === sigla)!.nome;
const DHM = nomeDe('DHM');
const DDS = nomeDe('DDS');

async function main() {
  // Senha provisória digitada pelo admin
  const a: any = await svc.criar({ rf: '111', nome: 'Pessoa Um', funcao: 'equipe', unidade: DHM, senhaProvisoria: 'Provisoria1' });
  assert.equal(a.senhaProvisoria, undefined, 'não repete a senha que o admin digitou');
  assert.equal(a.ativo, true, 'ativo por padrão');
  assert.equal(a.unidade, DHM);
  assert.equal(a.senhaHash, undefined);
  assert.ok(await bcrypt.compare('Provisoria1', dados[0].senhaHash));
  assert.equal(dados[0].deveTrocarSenha, true);

  // Sem senha: o sistema gera e devolve uma vez. Perfil supervisor é aceito.
  const b: any = await svc.criar({ rf: '222', nome: 'Pessoa Dois', funcao: 'supervisor', unidade: DDS });
  assert.equal(b.senhaProvisoria.length, 12);
  assert.equal(b.funcao, 'supervisor');
  assert.ok(await bcrypt.compare(b.senhaProvisoria, dados[1].senhaHash));

  // Criar já inativo
  const c: any = await svc.criar({ rf: '333', nome: 'Diretor Tres', funcao: 'diretor', unidade: DHM, ativo: false });
  assert.equal(c.ativo, false);

  // RF repetido
  await assert.rejects(() => svc.criar({ rf: '111', nome: 'Outro', funcao: 'equipe', unidade: DHM }), ConflictException);

  // O admin (id 1 aqui) não pode se desativar nem se rebaixar, mas pode mexer nos outros
  await assert.rejects(() => svc.atualizar(1, { ativo: false }, 1), BadRequestException);
  await assert.rejects(() => svc.atualizar(1, { funcao: 'equipe' }, 1), BadRequestException);
  const d: any = await svc.atualizar(2, { ativo: false }, 1);
  assert.equal(d.ativo, false);

  // Editar: RF repetido, trocar RF e diretoria
  await assert.rejects(() => svc.atualizar(2, { rf: '111' }, 1), ConflictException);
  const e1: any = await svc.atualizar(2, { rf: '2222222', unidade: DHM, funcao: 'diretor' }, 1);
  assert.equal(e1.rf, '2222222');
  assert.equal(e1.unidade, DHM);

  // Usuário antigo, criado quando a diretoria era opcional (sem diretoria)
  dados.push({ id: 99, rf: '999', nome: 'Antigo', funcao: 'equipe', unidade: null, ativo: true, deveTrocarSenha: false, ultimoLogin: null, criadoEm: new Date() });
  assert.equal(((await svc.atualizar(99, { ativo: false }, 1)) as any).ativo, false, 'ainda dá para desativar');
  await assert.rejects(() => svc.atualizar(99, { funcao: 'diretor' }, 1), BadRequestException);
  assert.equal(((await svc.atualizar(99, { unidade: DDS }, 1)) as any).unidade, DDS);

  // Validação dos dados recebidos: tudo obrigatório, RF até 7 caracteres, diretoria da lista
  const base = { rf: '1234567', nome: 'Fulano de Tal', funcao: 'equipe', unidade: DHM };
  assert.deepEqual(erros(CriarUsuarioDto, base), []);
  assert.deepEqual(erros(CriarUsuarioDto, { ...base, funcao: 'supervisor' }), []);
  assert.ok(erros(CriarUsuarioDto, { ...base, funcao: 'qualquer' }).length > 0);
  assert.ok(erros(CriarUsuarioDto, { ...base, rf: '12345678' }).some((m) => m.includes('exatamente 7')));
  for (const funcao of ['equipe', 'supervisor', 'diretor', 'auditor_geral', 'admin']) {
    const { unidade, ...semUnidade } = { ...base, funcao };
    assert.ok(erros(CriarUsuarioDto, semUnidade).length > 0, `${funcao} sem diretoria`);
    assert.ok(erros(CriarUsuarioDto, { ...semUnidade, unidade: '' }).length > 0, `${funcao} com diretoria vazia`);
    assert.ok(erros(CriarUsuarioDto, { ...semUnidade, unidade: null }).length > 0, `${funcao} com diretoria nula`);
  }
  assert.ok(erros(CriarUsuarioDto, { ...base, unidade: 'QUALQUER COISA' }).length > 0, 'fora da lista');
  assert.deepEqual(erros(CriarUsuarioDto, { ...base, unidade: nomeDe('AUDI') }), [], 'nova coordenadoria');
  assert.deepEqual(erros(CriarUsuarioDto, { ...base, senhaProvisoria: '' }), []);
  assert.ok(erros(CriarUsuarioDto, { ...base, senhaProvisoria: 'curta' }).length > 0);
  assert.ok(erros(CriarUsuarioDto, { ...base, nome: null }).length > 0);

  assert.deepEqual(erros(AtualizarUsuarioDto, {}), [], 'nada a mudar');
  assert.deepEqual(erros(AtualizarUsuarioDto, { unidade: DDS, ativo: false }), []);
  assert.ok(erros(AtualizarUsuarioDto, { unidade: '' }).length > 0, 'não limpa a diretoria');
  assert.ok(erros(AtualizarUsuarioDto, { unidade: null }).length > 0, 'não anula a diretoria');
  assert.ok(erros(AtualizarUsuarioDto, { nome: null }).length > 0);
  assert.ok(erros(AtualizarUsuarioDto, { rf: null }).length > 0);
  assert.ok(erros(AtualizarUsuarioDto, { rf: '12345678' }).some((m) => m.includes('exatamente 7')));
  assert.deepEqual(erros(LoginDto, { rf: '1234567', senha: 'x' }), []);
  assert.ok(erros(LoginDto, { rf: '12345678', senha: 'x' }).some((m) => m.includes('exatamente 7')));

  // Redefinir senha: gerada pelo sistema, digitada pelo admin, e proteções
  dados[1].deveTrocarSenha = false;
  const hashAntigo = dados[1].senhaHash;
  const r1: any = await svc.redefinirSenha(2, undefined, 1);
  assert.equal(r1.senhaProvisoria.length, 12);
  assert.ok(await bcrypt.compare(r1.senhaProvisoria, dados[1].senhaHash));
  assert.notEqual(dados[1].senhaHash, hashAntigo);
  assert.equal(dados[1].deveTrocarSenha, true, 'obriga a trocar no próximo acesso');
  const r2: any = await svc.redefinirSenha(2, 'MinhaProvisoria9', 1);
  assert.equal(r2.senhaProvisoria, undefined, 'não repete a senha que o admin digitou');
  assert.ok(await bcrypt.compare('MinhaProvisoria9', dados[1].senhaHash));
  await assert.rejects(() => svc.redefinirSenha(1, undefined, 1), BadRequestException, 'não a própria senha');
  await assert.rejects(() => svc.redefinirSenha(12345, undefined, 1), NotFoundException);
  assert.deepEqual(erros(RedefinirSenhaDto, {}), []);
  assert.deepEqual(erros(RedefinirSenhaDto, { senhaProvisoria: '' }), []);
  assert.ok(erros(RedefinirSenhaDto, { senhaProvisoria: 'curta' }).length > 0);

  // RF: exatamente 7 números (menos ou mais é recusado, no cadastro, na edição e no login)
  for (const rf of ['123456', '1', '12345678', '']) {
    assert.ok(erros(CriarUsuarioDto, { ...base, rf }).some((m) => m.includes('exatamente 7')), `cadastro com "${rf}"`);
    assert.ok(erros(LoginDto, { rf, senha: 'x' }).length > 0, `login com "${rf}"`);
  }
  assert.ok(erros(AtualizarUsuarioDto, { rf: '123456' }).some((m) => m.includes('exatamente 7')));
  assert.deepEqual(erros(AtualizarUsuarioDto, { rf: '1234567' }), []);

  // RF: somente números
  assert.ok(erros(CriarUsuarioDto, { ...base, rf: '12A4567' }).some((m) => m.includes('exatamente 7')));
  assert.ok(erros(CriarUsuarioDto, { ...base, rf: '123 456' }).some((m) => m.includes('exatamente 7')));
  assert.ok(erros(CriarUsuarioDto, { ...base, rf: '-12345' }).some((m) => m.includes('exatamente 7')));
  assert.deepEqual(erros(CriarUsuarioDto, { ...base, rf: '0012345' }), [], 'zeros à esquerda valem');
  assert.ok(erros(AtualizarUsuarioDto, { rf: 'ABC1234' }).some((m) => m.includes('exatamente 7')));
  assert.ok(erros(LoginDto, { rf: 'abc1234', senha: 'x' }).some((m) => m.includes('exatamente 7')));

  console.log('Todos os testes de usuários passaram.');
}
main().catch((e) => { console.error(e); process.exit(1); });
