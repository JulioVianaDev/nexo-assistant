import { IsString, MaxLength, MinLength } from 'class-validator';
import { ACCOUNT_LIMITS } from '@global-types/body-requests/account.body-request';
import { IPutPasswordBodyRequest } from '@global-types/body-requests/auth.body-request';
import { Exact } from '@global-types/helpers/exact';

export class PutPasswordDto implements Exact<
  PutPasswordDto,
  IPutPasswordBodyRequest
> {
  @IsString()
  @MaxLength(ACCOUNT_LIMITS.password.max)
  currentPassword: string;

  @IsString()
  @MinLength(ACCOUNT_LIMITS.password.min)
  @MaxLength(ACCOUNT_LIMITS.password.max)
  newPassword: string;
}
