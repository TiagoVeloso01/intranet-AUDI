import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService, private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  // Lê o usuário do banco a cada requisição: se for desativado, perde o acesso na hora.
  async validate(payload: { sub: number }) {
    const u = await this.prisma.usuario.findUnique({ where: { id: payload.sub } });
    if (!u || !u.ativo) throw new UnauthorizedException();
    const { senhaHash, ...seguro } = u;
    return seguro;
  }
}
