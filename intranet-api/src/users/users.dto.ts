import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, Matches, MinLength, ValidateIf } from 'class-validator';
import { NOMES_UNIDADES } from './unidades';

export const FUNCOES = ['equipe', 'supervisor', 'diretor', 'auditor_geral', 'admin'] as const;

const aparar = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
// Campo em branco no formulário = campo não enviado
const limpar = ({ value }: { value: unknown }) => {
  const v = typeof value === 'string' ? value.trim() : value;
  return v === '' ? undefined : v;
};

const RF_7_NUMEROS = /^\d{7}$/;
const MSG_RF = { message: 'O RF deve ter exatamente 7 números' };
const MSG_UNIDADE = { message: 'Selecione uma diretoria válida' };

// Na edição só se valida o que foi enviado, mas o que for enviado nunca pode ser nulo nem vazio
const enviado = (campo: string) => (o: any) => o[campo] !== undefined;

/** Todos os campos são obrigatórios. A senha provisória, se não vier, é gerada pelo sistema. */
export class CriarUsuarioDto {
  @Transform(aparar) @IsString() @Matches(RF_7_NUMEROS, MSG_RF) rf!: string;
  @Transform(aparar) @IsString() @MinLength(3, { message: 'O nome deve ter pelo menos 3 caracteres' }) nome!: string;
  @IsIn(FUNCOES, { message: 'Selecione um perfil válido' }) funcao!: (typeof FUNCOES)[number];
  @Transform(aparar) @IsIn(NOMES_UNIDADES, MSG_UNIDADE) unidade!: string;

  // Opcional: se não vier, o sistema gera uma senha provisória
  @Transform(limpar) @IsOptional()
  @IsString() @MinLength(8, { message: 'A senha provisória precisa ter pelo menos 8 caracteres' })
  senhaProvisoria?: string;

  // Padrão: ativo
  @IsOptional() @IsBoolean() ativo?: boolean;
}

export class AtualizarUsuarioDto {
  @ValidateIf(enviado('rf')) @Transform(aparar) @IsString() @Matches(RF_7_NUMEROS, MSG_RF) rf?: string;
  @ValidateIf(enviado('nome')) @Transform(aparar) @IsString() @MinLength(3, { message: 'O nome deve ter pelo menos 3 caracteres' }) nome?: string;
  @ValidateIf(enviado('funcao')) @IsIn(FUNCOES, { message: 'Selecione um perfil válido' }) funcao?: (typeof FUNCOES)[number];
  @ValidateIf(enviado('unidade')) @Transform(aparar) @IsIn(NOMES_UNIDADES, MSG_UNIDADE) unidade?: string;
  @ValidateIf(enviado('ativo')) @IsBoolean() ativo?: boolean;
}

export class RedefinirSenhaDto {
  // Opcional: se não vier, o sistema gera uma senha provisória
  @Transform(limpar) @IsOptional()
  @IsString() @MinLength(8, { message: 'A senha provisória precisa ter pelo menos 8 caracteres' })
  senhaProvisoria?: string;
}
