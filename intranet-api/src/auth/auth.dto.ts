import { IsString, Matches, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @Matches(/^\d{7}$/, { message: 'O RF deve ter exatamente 7 números' })
  rf!: string;
  @IsString() senha!: string;
}

export class TrocarSenhaDto {
  @IsString() senhaAtual!: string;

  @IsString()
  @MinLength(10, { message: 'A nova senha precisa ter pelo menos 10 caracteres' })
  novaSenha!: string;
}
