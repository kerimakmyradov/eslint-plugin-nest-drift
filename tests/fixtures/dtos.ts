// DTOs declared in another file than the plainToInstance() call.
import { Exclude, Expose } from 'class-transformer';
import { IsString } from 'class-validator';

export class PaymentDto {
  id!: string;
  amount!: number;
}

@Exclude()
export class ExposedPaymentDto {
  @Expose() id!: string;
  @Expose() amount!: number;
  @Expose() accountId!: string;
  internal!: string;
}

@Exclude()
export class BaseResponseDto {
  @Expose() id!: string;
}

// A validated DTO used as a nested property from another file.

export class AddressDto {
  @IsString() city!: string;
}
