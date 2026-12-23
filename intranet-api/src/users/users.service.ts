import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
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
    const geradaPeloSistema = !dto.senhaProvisoria;
    const senha = dto.senhaProvisoria ?? this.senhaProvisoria();
    const u = await this.prisma.usuario.create({
      data: {
        rf: dto.rf.trim(),
        nome: dto.nome.trim(),
        funcao: dto.funcao,
        unidade: dto.unidade,
        ativo: dto.ativo ?? true,
        senhaHash: await bcrypt.hash(senha, 12),
        deveTrocarSenha: true, // a senha provisória sempre precisa ser trocada no primeiro acesso
      },
      select: SEM_SENHA,
    });
    // A senha só volta na resposta quando foi o sistema que a gerou (uma única vez)
    return geradaPeloSistema ? { ...u, senhaProvisoria: senha } : u;
  }

  async atualizar(id: number, dto: AtualizarUsuarioDto, solicitanteId?: number) {
    const atual = await this.prisma.usuario.findUnique({ where: { id } });
    if (!atual) throw new NotFoundException('Usuário não encontrado');

    // Evita o admin se trancar para fora do sistema
    if (id === solicitanteId) {
      if (dto.ativo === false) throw new BadRequestException('Você não pode desativar o seu próprio usuário');
      if (dto.funcao && dto.funcao !== 'admin') {
        throw new BadRequestException('Você não pode remover o seu próprio perfil de administrador');
      }
    }
    if (dto.rf && dto.rf !== atual.rf && (await this.prisma.usuario.findUnique({ where: { rf: dto.rf } }))) {
      throw new ConflictException('Já existe usuário com esse RF');
    }
    // Olha o resultado final (o que está salvo + o que mudou)
    const funcaoFinal = dto.funcao ?? atual.funcao;
    const unidadeFinal = dto.unidade ?? atual.unidade;
    // (Usuários antigos sem diretoria ainda podem ser ativados/desativados; o bloqueio vale ao mudar perfil ou diretoria)
    if (funcaoFinal === 'diretor' && !unidadeFinal && (dto.funcao !== undefined || dto.unidade !== undefined)) {
      throw new BadRequestException('O diretor precisa ter uma diretoria');
    }
    return this.prisma.usuario.update({ where: { id }, data: dto, select: SEM_SENHA });
  }

  /** A pessoa perde a senha atual e precisa trocar a provisória no próximo acesso. */
  async redefinirSenha(id: number, senhaDigitada?: string, solicitanteId?: number) {
    await this.existe(id);
    if (id === solicitanteId) {
      throw new BadRequestException('Você não pode redefinir a sua própria senha por aqui');
    }
    const geradaPeloSistema = !senhaDigitada;
    const senha = senhaDigitada ?? this.senhaProvisoria();
    await this.prisma.usuario.update({
      where: { id },
      data: { senhaHash: await bcrypt.hash(senha, 12), deveTrocarSenha: true },
    });
    // A senha só volta na resposta quando foi o sistema que a gerou (uma única vez)
    return geradaPeloSistema ? { senhaProvisoria: senha } : { ok: true };
  }

  private async existe(id: number) {
    if (!(await this.prisma.usuario.findUnique({ where: { id } }))) {
      throw new NotFoundException('Usuário não encontrado');
    }
  }
}
