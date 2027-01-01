import { Module } from '@nestjs/common';
import { SeedService } from './services/seed.service';
import { ServiceDeskSeedService } from './services/service-desk-seed.service';
import { TenantsService } from 'src/infra/postgres-databases/tenant/tenant.service';
import { UserModule } from 'src/modules/user/user.module';
import { PostgresDatabaseModule } from 'src/infra/postgres-databases/postgres-database.module';
import { ClsModule } from 'nestjs-cls';

@Module({
  imports: [
    ClsModule.forRoot({
      global: true,
      middleware: { mount: true },
    }),
    PostgresDatabaseModule,
    UserModule,
  ],
  providers: [
    SeedService,
    ServiceDeskSeedService,
    TenantsService,
  ],
  controllers: [],
  exports: [SeedService],
})
export class SeedModule {}
