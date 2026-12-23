import { Module } from '@nestjs/common';
import { UnidadesController } from './unidades.controller';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({ controllers: [UsersController, UnidadesController], providers: [UsersService] })
export class UsersModule {}
