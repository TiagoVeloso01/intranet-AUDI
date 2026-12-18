import { ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { ALLOW_PENDING_PASSWORD, IS_PUBLIC } from './decorators';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const alvos = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, alvos)) return true;

    const ok = (await super.canActivate(ctx)) as boolean;
    if (!ok) return false;

    const user = ctx.switchToHttp().getRequest().user;
    const liberada = this.reflector.getAllAndOverride<boolean>(ALLOW_PENDING_PASSWORD, alvos);
    if (user.deveTrocarSenha && !liberada) {
      throw new ForbiddenException('TROCA_DE_SENHA_OBRIGATORIA');
    }
    return true;
  }
}
