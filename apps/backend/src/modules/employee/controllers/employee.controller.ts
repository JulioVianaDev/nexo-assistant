import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JWTUserType } from '@global-types/entities/user.entity-type';
import { IGetMyEmployeeResponse } from '@global-types/responses/assist-conversation.response';
import { RolesGuard } from 'src/modules/auth/guard/roles.guard';
import { JWTUser } from 'src/modules/auth/guard/user.decorator';
import { EmployeeService } from '../services/employee.service';

@Controller({ path: 'employees', version: '1' })
@ApiTags('Employees')
@ApiBearerAuth('access-token')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class EmployeeController {
  constructor(private readonly employeeService: EmployeeService) {}

  /** Service desk data of the logged user; decides chat or console. */
  @Get('me')
  async getMine(
    @JWTUser() user: JWTUserType,
  ): Promise<IGetMyEmployeeResponse> {
    return this.employeeService.requireEmployee(user.id);
  }
}
