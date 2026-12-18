import { Module } from '@nestjs/common';
import { AuditoriasController } from './auditorias.controller';
import { EcguCacheService } from './ecgu-cache.service';
import { EcguClient } from './ecgu.client';

@Module({ controllers: [AuditoriasController], providers: [EcguClient, EcguCacheService] })
export class EcguModule {}
