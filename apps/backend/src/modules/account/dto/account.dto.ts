import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  ACCOUNT_LIMITS,
  IPostAccountBodyRequest,
  IPutAccountPasswordBodyRequest,
} from '@global-types/body-requests/account.body-request';
import {
  EMPLOYEE_KINDS,
  EmployeeKind,
} from '@global-types/entities/employee.entity-type';
import { Exact } from '@global-types/helpers/exact';

const NOT_BLANK = /\S/;

export class PostAccountDto implements Exact<
  PostAccountDto,
  IPostAccountBodyRequest
> {
  @IsString()
  @Matches(NOT_BLANK)
  @MaxLength(ACCOUNT_LIMITS.text.max)
  name: string;

  @IsEmail()
  @MaxLength(ACCOUNT_LIMITS.email.max)
  email: string;

  @IsString()
  @MinLength(ACCOUNT_LIMITS.password.min)
  @MaxLength(ACCOUNT_LIMITS.password.max)
  password: string;

  @IsIn(EMPLOYEE_KINDS)
  kind: EmployeeKind;

  @IsString()
  @Matches(NOT_BLANK)
  @MaxLength(ACCOUNT_LIMITS.text.max)
  department: string;

  /** Required for analysts; the service checks it. */
  @IsOptional()
  @IsString()
  @MaxLength(ACCOUNT_LIMITS.text.max)
  supportTeam: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(ACCOUNT_LIMITS.text.max)
  deviceOs: string | null;
}

export class PutAccountPasswordDto implements Exact<
  PutAccountPasswordDto,
  IPutAccountPasswordBodyRequest
> {
  @IsString()
  @MinLength(ACCOUNT_LIMITS.password.min)
  @MaxLength(ACCOUNT_LIMITS.password.max)
  password: string;
}
