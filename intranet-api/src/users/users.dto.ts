import { IsBoolean, IsIn, IsOptional, IsString, MinLength, ValidateIf } from 'class-validator';

export const FUNCOES = ['equipe', 'diretor', 'auditor_geral', 'admin'] as const;

export class CriarUsuarioDto {
  @IsString() @MinLength(1) rf!: string;
  @IsString() @MinLength(3) nome!: string;
  @IsIn(FUNCOES) funcao!: (typeof FUNCOES)[number];

  @ValidateIf((o) => o.funcao === 'diretor')
  @IsString() @MinLength(3)
  unidade?: string;
}

export class AtualizarUsuarioDto {
  @IsOptional() @IsString() @MinLength(3) nome?: string;
  @IsOptional() @IsIn(FUNCOES) funcao?: (typeof FUNCOES)[number];
  @IsOptional() @IsString() unidade?: string;
  @IsOptional() @IsBoolean() ativo?: boolean;
}
