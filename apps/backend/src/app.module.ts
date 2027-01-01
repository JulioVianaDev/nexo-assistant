import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AppController } from './app.controller';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { configuration, rootPath } from 'src/config/config';
import * as path from 'path';
import { RedisCacheModule } from 'src/infra/redis';
import { CommonModule } from './modules/common/common.module';
import { ClsModule } from 'nestjs-cls';
import { PostgresDatabaseModule } from './infra/postgres-databases/postgres-database.module';
import { TenantClsSetupService } from './infra/postgres-databases/tenant/tenant-cls-setup.service';
import { RequestLanguageInterceptor } from './modules/common/interceptors/request-language.interceptor';
import { SocketModule } from './modules/socket/socket.module';
import { SeedModule } from './modules/seed/seed.module';
import { AccountModule } from './modules/account/account.module';
import { AssistModule } from './modules/assist/assist.module';
import { EmployeeModule } from './modules/employee/employee.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // config.ts already loads root .env (without variable expansion).
      // Nest's default expandVariables breaks keys that contain `$`
      ignoreEnvFile: true,
      expandVariables: false,
      load: [configuration],
      envFilePath: path.resolve(rootPath, '.env'),
    }),
    RedisCacheModule,
    PostgresDatabaseModule,
    ClsModule.forRootAsync({
      global: true,
      imports: [PostgresDatabaseModule],
      useFactory: (tenantClsSetup: TenantClsSetupService) => ({
        middleware: {
          mount: true,
          setup: async (cls, req, _res) => {
            await tenantClsSetup.applyTenantFromJwt(cls, req);
          },
        },
      }),
      inject: [TenantClsSetupService],
    }),
    CommonModule,
    UserModule,
    AuthModule,
    EmployeeModule,
    AssistModule,
    AccountModule,
    SeedModule,
    SocketModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: RequestLanguageInterceptor },
  ],
})
export class AppModule {}
