import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Roles } from '../auth/decorators';
import { AtualizarUsuarioDto, CriarUsuarioDto } from './users.dto';
import { UsersService } from './users.service';

@Roles('admin')
@Controller('users')
export class UsersController {
  constructor(private users: UsersService) {}

  @Get() listar() { return this.users.listar(); }
  @Post() criar(@Body() dto: CriarUsuarioDto) { return this.users.criar(dto); }

  @Patch(':id')
  atualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: AtualizarUsuarioDto) {
    return this.users.atualizar(id, dto);
  }

  @Post(':id/redefinir-senha')
  redefinir(@Param('id', ParseIntPipe) id: number) { return this.users.redefinirSenha(id); }
}
