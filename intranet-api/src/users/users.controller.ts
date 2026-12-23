import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { Roles } from '../auth/decorators';
import { AtualizarUsuarioDto, CriarUsuarioDto, RedefinirSenhaDto } from './users.dto';
import { UsersService } from './users.service';

@Roles('admin')
@Controller('users')
export class UsersController {
  constructor(private users: UsersService) {}

  @Get() listar() { return this.users.listar(); }
  @Post() criar(@Body() dto: CriarUsuarioDto) { return this.users.criar(dto); }

  @Patch(':id')
  atualizar(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Body() dto: AtualizarUsuarioDto) {
    return this.users.atualizar(id, dto, req.user.id);
  }

  @Post(':id/redefinir-senha')
  redefinir(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Body() dto: RedefinirSenhaDto) {
    return this.users.redefinirSenha(id, dto.senhaProvisoria, req.user.id);
  }
}
