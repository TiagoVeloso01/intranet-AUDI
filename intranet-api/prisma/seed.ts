import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import 'dotenv/config';
import { UNIDADES } from '../src/users/unidades';

const prisma = new PrismaClient();

async function main() {
  const rf = process.env.ADMIN_RF;
  const nome = process.env.ADMIN_NOME;
  const senha = process.env.ADMIN_SENHA_INICIAL;
  if (rf && !/^\d{7}$/.test(rf)) throw new Error('ADMIN_RF deve ter exatamente 7 números');
  const sigla = process.env.ADMIN_UNIDADE;
  if (!rf || !nome || !senha || !sigla) {
    throw new Error('Defina ADMIN_RF, ADMIN_NOME, ADMIN_SENHA_INICIAL e ADMIN_UNIDADE no .env');
  }
  const unidade = UNIDADES.find((u) => u.sigla === sigla);
  if (!unidade) throw new Error(`ADMIN_UNIDADE deve ser uma sigla da lista: ${UNIDADES.map((u) => u.sigla).join(', ')}`);

  if (await prisma.usuario.findUnique({ where: { rf } })) {
    console.log(`Admin com RF ${rf} já existe, nada a fazer.`);
    return;
  }
  await prisma.usuario.create({
    data: { rf, nome, funcao: 'admin', unidade: unidade.nome, senhaHash: await bcrypt.hash(senha, 12), deveTrocarSenha: true },
  });
  console.log(`Admin criado (RF ${rf}). A troca de senha será exigida no primeiro acesso.`);
}

main().finally(() => prisma.$disconnect());
