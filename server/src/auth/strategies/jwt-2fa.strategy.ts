// src/auth/strategies/jwt-2fa.strategy.ts
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Usuario } from 'src/entities/entities/Usuario.entity';

@Injectable()
export class Jwt2faStrategy extends PassportStrategy(Strategy, 'jwt-2fa') {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    configService: ConfigService,
  ) {
    super({
      secretOrKey: configService.get('JWT_SECRET_KEY')!,
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    });
  }

  // Este payload es el del *token temporal*
  async validate(payload: JwtPayload & { isTwoFactorPending: boolean }) {
    // Verificamos que sea un token para 2FA
    if (!payload.isTwoFactorPending) {
      throw new UnauthorizedException('Token inválido para 2FA');
    }

    const { sub: idUsuario } = payload;
    const user = await this.usuarioRepository.findOneBy({ idUsuario });

    if (!user) {
      throw new UnauthorizedException('Token no válido, el usuario no existe');
    }

    // Retornamos el usuario para que el servicio lo reciba
    return user;
  }
}