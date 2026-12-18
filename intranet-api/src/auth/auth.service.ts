import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

// Hash falso, para o tempo de resposta ser parecido quando o RF não existe
const HASH_FALSO = bcrypt.hashSync('nao-existe', 12);

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async login(rf: string, senha: string) {
    const u = await this.prisma.usuario.findUnique({ where: { rf: rf.trim() } });
    const ok = await bcrypt.compare(senha, u?.senhaHash ?? HASH_FALSO);
    if (!u || !u.ativo || !ok) throw new UnauthorizedException('RF ou senha inválidos');

    await this.prisma.usuario.update({ where: { id: u.id }, data: { ultimoLogin: new Date() } });
    return {
      accessToken: await this.jwt.signAsync({ sub: u.id, rf: u.rf }),
      deveTrocarSenha: u.deveTrocarSenha,
      usuario: { id: u.id, rf: u.rf, nome: u.nome, funcao: u.funcao, unidade: u.unidade },
    };
  }

  async trocarSenha(userId: number, senhaAtual: string, novaSenha: string) {
    const u = await this.prisma.usuario.findUniqueOrThrow({ where: { id: userId } });
    if (!(await bcrypt.compare(senhaAtual, u.senhaHash))) {
      throw new BadRequestException('Senha atual incorreta');
    }
    if (senhaAtual === novaSenha) throw new BadRequestException('A nova senha deve ser diferente da atual');
    await this.prisma.usuario.update({
      where: { id: userId },
      data: { senhaHash: await bcrypt.hash(novaSenha, 12), deveTrocarSenha: false },
    });
    return { ok: true };
  }
}
