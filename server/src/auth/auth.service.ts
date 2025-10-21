// src/auth/auth.service.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { InjectRepository } from '@nestjs/typeorm';
import { Usuario } from 'src/entities/entities/Usuario.entity';
import { Repository } from 'typeorm';
import { Profesionales } from 'src/entities/entities/Profesionales.entity';
import { Recepcionista } from 'src/entities/entities/Recepcionista.entity';

// ¡NUEVA IMPORTACIÓN!
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    private readonly configService: ConfigService, // <-- ¡INYECTA ESTO!
  ) {}

  async login(dto: LoginDto) {
    const { email, password } = dto;

    const user = await this.usuarioRepository.findOne({
      where: { email },
      relations: ['profesionales', 'recepcionistas', 'gerentes'],
    });
    if (!user) throw new UnauthorizedException('Usuario no encontrado');

    const match = await bcrypt.compare(password, user.contraseA!);
    if (!match) throw new UnauthorizedException('Contraseña invalida');

    // 1. Generar código de 6 dígitos
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    // 2. Hashear y guardar el código en el usuario
    user.twoFactorCode = await bcrypt.hash(code, 10);
    user.twoFactorExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutos
    await this.usuarioRepository.save(user);

    // 3. Crear un payload temporal
    const tempPayload = {
      sub: user.idUsuario,
      isTwoFactorPending: true, // Marca especial
    };

    // 4. Firmar el token temporal
    const tempToken = this.jwtService.sign(tempPayload, { expiresIn: '5m' });

    // 5. Enviar el código por email
    try {
      await this.sendTwoFactorEmail(user.email!, code);
    } catch (error) {
      console.error('Error enviando email 2FA:', error);
      throw new Error('Error al enviar el código de verificación.');
    }

    // 6. Devolver solo el token temporal
    return {
      message: '2FA Requerido. Revisa tu email para el código.',
      tempToken: tempToken,
    };
  }

  // --- NUEVO MÉTODO PARA VERIFICAR EL 2FA ---
  async verifyTwoFactorCode(user: Usuario, providedCode: string) {
    // 1. Validar que el código exista y no haya expirado
    if (!user.twoFactorCode || !user.twoFactorExpiry) {
      throw new UnauthorizedException('No hay un código 2FA pendiente');
    }

    if (user.twoFactorExpiry < new Date()) {
      // Limpiamos el código expirado
      user.twoFactorCode = null;
      user.twoFactorExpiry = null;
      await this.usuarioRepository.save(user);
      throw new UnauthorizedException('El código 2FA ha expirado');
    }

    // 2. Comparar el código proveído con el hash en la BD
    const match = await bcrypt.compare(providedCode, user.twoFactorCode);
    if (!match) {
      throw new UnauthorizedException('Código 2FA inválido');
    }

    // 3. Limpiar el código para que no se reutilice
    user.twoFactorCode = null;
    user.twoFactorExpiry = null;
    await this.usuarioRepository.save(user);

    // 4. ¡Éxito! Ahora generamos el JWT final.
    // Necesitamos recargar las relaciones que no vinieron del Guard
    const userWithRelations = await this.usuarioRepository.findOne({
      where: { idUsuario: user.idUsuario },
      relations: ['profesionales', 'recepcionistas', 'gerentes'],
    });

    if (!userWithRelations)
      throw new UnauthorizedException('Usuario no encontrado post-2FA');

    let nombre = '';
    if (userWithRelations.rol === 'medico') {
      nombre = userWithRelations.profesionales?.[0]?.nombreProfesional ?? '';
    } else if (userWithRelations.rol === 'gerente') {
      nombre = userWithRelations.gerentes?.[0]?.nombreGerente ?? '';
    } else if (userWithRelations.rol === 'recepcionista') {
      nombre = userWithRelations.recepcionistas?.[0]?.nombreRecepcionista ?? '';
    }

    const professionalId =
      userWithRelations.rol === 'medico'
        ? userWithRelations.profesionales?.[0]?.idProfesionales ?? null
        : null;

    const payload: JwtPayload = {
      sub: userWithRelations.idUsuario,
      rol: userWithRelations.rol!,
      nombre,
      professionalId,
      idProfesional: professionalId!,
    };

    // Devolvemos la respuesta final con el token
    return {
      token: this.getJwtToken(payload),
      user: {
        id: userWithRelations.idUsuario,
        email: userWithRelations.email,
        rol: userWithRelations.rol,
        nombre,
        professionalId,
      },
    };
  }

  // src/auth/auth.service.ts

  // --- MÉTODO DE EMAIL MEJORADO Y CORREGIDO ---
  private async sendTwoFactorEmail(userEmail: string, code: string) {
    const transporter = nodemailer.createTransport({
      host: this.configService.get('EMAIL_HOST'),
      port: 465,
      secure: true,
      auth: {
        user: this.configService.get('EMAIL_USER'),
        pass: this.configService.get('EMAIL_PASS'),
      },
    });

    const info = await transporter.sendMail({
      from: `"NeuroSalud" <${this.configService.get('EMAIL_USER')}>`,
      to: userEmail,
      subject: 'Tu código de verificación 2FA',
      html: `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Código de Verificación</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
    <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; border-collapse: collapse;">
        <!-- Encabezado Verde -->
        <tr>
            <td align="center" bgcolor="#10b981" style="padding: 30px 0;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px;">NeuroSalud</h1>
            </td>
        </tr>
        <!-- Contenido Principal -->
        <tr>
            <td bgcolor="#ffffff" style="padding: 40px 30px;">
                <h2 style="color: #333333; font-size: 22px; margin-top: 0;">Confirmación de Identidad</h2>
                <p style="color: #555555; font-size: 16px; line-height: 1.5;">
                    Hola,
                </p>
                <p style="color: #555555; font-size: 16px; line-height: 1.5;">
                    Usa el siguiente código para completar tu inicio de sesión.
                </p>
                
                <!-- El Código -->
                <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 30px 0;">
                    <tr>
                        <td align="center" style="background-color: #f0fdf4; border: 1px dashed #a7f3d0; padding: 15px; border-radius: 8px;">
                            <span style="font-size: 36px; color: #059669; letter-spacing: 5px; font-weight: bold;">
                                ${code}
                            </span>
                        </td>
                    </tr>
                </table>
                
                <p style="color: #777777; font-size: 14px; text-align: center;">
                    Este código expirará en 5 minutos.
                </p>
            </td>
        </tr>
        <!-- Pie de página -->
        <tr>
            <td bgcolor="#f4f4f4" style="padding: 20px 30px; text-align: center;">
                <p style="color: #999999; font-size: 12px; margin: 0;">
                    © ${new Date().getFullYear()} NeuroSalud. Todos los derechos reservados.
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
      `,
    });

    console.log('Email 2FA enviado exitosamente a:', userEmail);
  }

  private getJwtToken(payload: JwtPayload) {
    return this.jwtService.sign(payload);
  }

  async refresh(token: string) {
    try {
      // Verificamos y reutilizamos el payload actual
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);

      // Volvemos a firmar con el MISMO payload
      const newAccessToken = await this.jwtService.signAsync(
        {
          sub: payload.sub,
          rol: payload.rol,
          nombre: payload.nombre,
          professionalId: payload.professionalId ?? null,
        } as JwtPayload,
        { expiresIn: '1h' },
      );

      return { accessToken: newAccessToken };
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private async hashPassword(plainPassword: string): Promise<string> {
    const saltRounds = 10;
    const salt = await bcrypt.genSalt(saltRounds);
    const hashed = await bcrypt.hash(plainPassword, salt);
    return hashed;
  }
}