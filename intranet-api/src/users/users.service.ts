import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarUsuarioDto, CriarUsuarioDto } from './users.dto';

const SEM_SENHA = {
  id: true, rf: true, nome: true, funcao: true, unidade: true, ativo: true,
  deveTrocarSenha: true, ultimoLogin: true, criadoEm: true,
} as const;

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  private senhaProvisoria() {
    return randomBytes(9).toString('base64url'); // 12 caracteres
  }

  listar() {
    return this.prisma.usuario.findMany({ select: SEM_SENHA, orderBy: { nome: 'asc' } });
  }

  async criar(dto: CriarUsuarioDto) {
    if (await this.prisma.usuario.findUnique({ where: { rf: dto.rf.trim() } })) {
      throw new ConflictException('Já existe usuário com esse RF');
    }
    const senha = this.senhaProvisoria();
    const u = await this.prisma.usuario.create({
      data: {
        rf: dto.rf.trim(),
        nome: dto.nome.trim(),
        funcao: dto.funcao,
        unidade: dto.funcao === 'diretor' ? dto.unidade?.trim() : null,
        senhaHash: await bcrypt.hash(senha, 12),
        deveTrocarSenha: true,
      },
      select: SEM_SENHA,
    });
    // A senha provisória só aparece aqui, uma vez
    return { ...u, senhaProvisoria: senha };
  }

  async atualizar(id: number, dto: AtualizarUsuarioDto) {
    await this.existe(id);
    return this.prisma.usuario.update({ where: { id }, data: dto, select: SEM_SENHA });
  }

  async redefinirSenha(id: number) {
    await this.existe(id);
    const senha = this.senhaProvisoria();
    await this.prisma.usuario.update({
      where: { id },
      data: { senhaHash: await bcrypt.hash(senha, 12), deveTrocarSenha: true },
    });
    return { senhaProvisoria: senha };
  }

  private async existe(id: number) {
    if (!(await this.prisma.usuario.findUnique({ where: { id } }))) {
      throw new NotFoundException('Usuário não encontrado');
    }
  }
}
