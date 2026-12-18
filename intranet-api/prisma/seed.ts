import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import 'dotenv/config';

const prisma = new PrismaClient();

async function main() {
  const rf = process.env.ADMIN_RF;
  const nome = process.env.ADMIN_NOME;
  const senha = process.env.ADMIN_SENHA_INICIAL;
  if (!rf || !nome || !senha) throw new Error('Defina ADMIN_RF, ADMIN_NOME e ADMIN_SENHA_INICIAL no .env');

  if (await prisma.usuario.findUnique({ where: { rf } })) {
    console.log(`Admin com RF ${rf} já existe, nada a fazer.`);
    return;
  }
  await prisma.usuario.create({
    data: { rf, nome, funcao: 'admin', senhaHash: await bcrypt.hash(senha, 12), deveTrocarSenha: true },
  });
  console.log(`Admin criado (RF ${rf}). A troca de senha será exigida no primeiro acesso.`);
}

main().finally(() => prisma.$disconnect());
