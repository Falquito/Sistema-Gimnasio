// src/auth/auth.controller.ts
import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { AuthGuard } from '@nestjs/passport';
import { GetUser } from './decorators/get-user.decorator';
import { RawHeaders } from 'src/decorators/raw-header.decorator';
import { UserRoleGuard } from './guards/user-role/user-role.guard';
import { RoleProtected } from './decorators/role-protected.decorator';
import { validRoles } from './interfaces/validRoles';
import { Auth } from './decorators/auth.decorator';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { Usuario } from 'src/entities/entities/Usuario.entity';
import { UsuarioResponse } from './types/loginResponse';
import { TwoFactorVerifyDto } from './dto/2fa-verify.dto';

// --- IMPORTA EL NUEVO DTO ---


@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiResponse({
    status: 201,
    description: 'Usuario Autenticado o 2FA Requerido',
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 401, description: 'Credenciales invalidas' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // --- NUEVO ENDPOINT ---
  @Post('2fa-verify')
  @ApiResponse({
    status: 200,
    description: '2FA verificado, retorna JWT final',
    type: UsuarioResponse,
  })
  @ApiResponse({
    status: 401,
    description: 'Código inválido, expirado o token 2FA incorrecto',
  })
  // Usamos el AuthGuard apuntando a nuestra nueva estrategia 'jwt-2fa'
  @UseGuards(AuthGuard('jwt-2fa'))
  verifyTwoFactor(
    @GetUser() user: Usuario, // Obtenemos el usuario que validó el token temporal
    @Body() dto: TwoFactorVerifyDto,
  ) {
    return this.authService.verifyTwoFactorCode(user, dto.code);
  }

  // ... (tus otros endpoints comentados)
}