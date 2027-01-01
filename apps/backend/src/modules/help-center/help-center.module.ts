import { Module } from '@nestjs/common';
import { HelpCenterService } from './services/help-center.service';

@Module({
  providers: [HelpCenterService],
  exports: [HelpCenterService],
})
export class HelpCenterModule {}
