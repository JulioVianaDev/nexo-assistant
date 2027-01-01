import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { mainConfig } from './main.config.orm';
import { TenantEntity } from './entities/tenant.entity';
import { TenantsService } from '../tenant/tenant.service';
import { UserEntity } from './entities/user.entity';

@Global()
@Module({
  imports: [
    TypeOrmModule.forRoot(mainConfig),
    TypeOrmModule.forFeature([TenantEntity, UserEntity]),
  ],
  providers: [TenantsService],
  exports: [TenantsService, TypeOrmModule],
})
export class MainModule {}
