import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { findSessionUser } from 'src/infra/postgres-databases/main/session-user';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  /** Checks the account on every request, so losing access is immediate. */
  async validate(payload: any) {
    const user = await findSessionUser(this.dataSource, payload);
    if (!user) {
      throw new UnauthorizedException('Sua sessão não é mais válida.');
    }
    return {
      id: user.id,
      role: user.role,
      language:
        typeof payload.language === 'string'
          ? payload.language
          : undefined,
    };
  }
}
