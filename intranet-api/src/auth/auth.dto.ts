import { IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsString() rf!: string;
  @IsString() senha!: string;
}

export class TrocarSenhaDto {
  @IsString() senhaAtual!: string;

  @IsString()
  @MinLength(10, { message: 'A nova senha precisa ter pelo menos 10 caracteres' })
  novaSenha!: string;
}
