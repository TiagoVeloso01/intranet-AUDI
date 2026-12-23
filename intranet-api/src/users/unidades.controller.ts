import { Controller, Get } from '@nestjs/common';
import { UNIDADES } from './unidades';

@Controller('unidades')
export class UnidadesController {
  /** Qualquer usuário logado pode consultar a lista. */
  @Get()
  listar() {
    return UNIDADES;
  }
}
