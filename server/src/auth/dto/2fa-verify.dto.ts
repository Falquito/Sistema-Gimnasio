// src/auth/dto/2fa-verify.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length } from 'class-validator';

export class TwoFactorVerifyDto {
  @ApiProperty({
    description: 'El código de 6 dígitos enviado por email',
    example: '123456',
  })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6)
  code: string;
}