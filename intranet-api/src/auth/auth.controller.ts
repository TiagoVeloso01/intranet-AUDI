import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AllowPendingPassword, Public } from './decorators';
import { LoginDto, TrocarSenhaDto } from './auth.dto';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(200)
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.rf, dto.senha);
  }

  @AllowPendingPassword()
  @HttpCode(200)
  @Post('trocar-senha')
  trocarSenha(@Req() req: any, @Body() dto: TrocarSenhaDto) {
    return this.auth.trocarSenha(req.user.id, dto.senhaAtual, dto.novaSenha);
  }

  @AllowPendingPassword()
  @Get('me')
  me(@Req() req: any) {
    const { id, rf, nome, funcao, unidade, deveTrocarSenha } = req.user;
    return { id, rf, nome, funcao, unidade, deveTrocarSenha };
  }
}
