import { Module } from '@nestjs/common';
import { AssistModule } from '../assist/assist.module';
import { EmployeeModule } from '../employee/employee.module';
import { AccountController } from './controllers/account.controller';
import { AccountService } from './services/account.service';

/** Accounts managed by the administrator. */
@Module({
  imports: [EmployeeModule, AssistModule],
  providers: [AccountService],
  controllers: [AccountController],
})
export class AccountModule {}
