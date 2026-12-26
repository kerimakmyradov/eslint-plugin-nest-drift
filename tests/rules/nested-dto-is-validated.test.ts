import { nestedDtoIsValidated } from '../../src/rules/nested-dto-is-validated';
import { looseRuleTester, ruleTester } from '../rule-tester';

const MONEY = `
  import { IsPositive, IsString, ValidateNested, IsOptional, IsObject, IsArray, Allow } from 'class-validator';
  import { Type, Exclude, Transform } from 'class-transformer';
  import { ApiProperty } from '@nestjs/swagger';
  class MoneyDto { @IsPositive() value!: number; @IsString() currency!: string; }
`;

ruleTester.run('nested-dto-is-validated', nestedDtoIsValidated, {
  valid: [
    // @ValidateNested present
    `${MONEY} class OrderDto { @IsString() id!: string; @ValidateNested() @Type(() => MoneyDto) price!: MoneyDto; }`,
    // arrays with @ValidateNested({ each: true })
    `${MONEY} class OrderDto { @ValidateNested({ each: true }) @Type(() => MoneyDto) prices!: MoneyDto[]; }`,
    // nested class without validators: nothing to run
    `${MONEY} class Plain { value!: number; }
     class OrderDto { @IsString() id!: string; @Type(() => Plain) plain!: Plain; }`,
    // parent class is not validated (response DTO)
    `${MONEY} class OrderView { @ApiProperty() price!: MoneyDto; }`,
    // custom / composed decorator may apply @ValidateNested itself
    `${MONEY}
     function NestedMoney(): PropertyDecorator { return () => undefined; }
     class OrderDto { @IsString() id!: string; @NestedMoney() price!: MoneyDto; }`,
    // excluded from plainToInstance
    `${MONEY} class OrderDto { @IsString() id!: string; @Exclude() price!: MoneyDto; }`,
    // uncheckable types
    `${MONEY} class OrderDto<T> { @IsString() id!: string; @IsObject() a!: any; @IsObject() b!: unknown; @IsObject() c!: T; }`,
    // primitives, Date, records
    `${MONEY} class OrderDto { @IsString() id!: string; @Type(() => Date) at!: Date; @IsObject() meta!: Record<string, number>; }`,
    // interface (not a class) — class-validator cannot validate it anyway
    `${MONEY} interface Money { value: number } class OrderDto { @IsString() id!: string; @IsObject() price!: Money; }`,
  ],
  invalid: [
    {
      code: `${MONEY} class OrderDto { @IsString() id!: string; @Type(() => MoneyDto) price!: MoneyDto; }`,
      errors: [{ messageId: 'notValidated', data: { property: 'price', nested: 'MoneyDto' } }],
    },
    {
      // the property itself has a validator, but not @ValidateNested
      code: `${MONEY} class OrderDto { @IsObject() @Type(() => MoneyDto) price!: MoneyDto; }`,
      errors: [{ messageId: 'notValidated' }],
    },
    {
      // arrays, Sets, nullable and optional properties
      code: `${MONEY} class OrderDto {
        @IsString() id!: string;
        @IsArray() @Type(() => MoneyDto) prices!: MoneyDto[];
        @IsOptional() @Type(() => MoneyDto) fee?: MoneyDto | null;
        @Allow() refunds!: Set<MoneyDto>;
      }`,
      errors: [
        { messageId: 'notValidated', data: { property: 'prices', nested: 'MoneyDto' } },
        { messageId: 'notValidated', data: { property: 'fee', nested: 'MoneyDto' } },
        { messageId: 'notValidated', data: { property: 'refunds', nested: 'MoneyDto' } },
      ],
    },
    {
      // property without any decorator in a validated class
      code: `${MONEY} class OrderDto { @IsString() id!: string; price!: MoneyDto; }`,
      errors: [{ messageId: 'notValidated' }],
    },
    {
      // validators inherited from a base class
      code: `${MONEY}
        class BaseAmount { @IsPositive() value!: number; }
        class FeeDto extends BaseAmount { note?: string; }
        class OrderDto { @IsString() id!: string; @Type(() => FeeDto) fee!: FeeDto; }`,
      errors: [{ messageId: 'notValidated', data: { property: 'fee', nested: 'FeeDto' } }],
    },
    {
      // @Transform does not validate either
      code: `${MONEY} class OrderDto { @IsString() id!: string; @Transform(({ value }) => value) price!: MoneyDto; }`,
      errors: [{ messageId: 'notValidated' }],
    },
    {
      // nested DTO from another file
      code: `import { IsString } from 'class-validator';
        import { AddressDto } from './dtos';
        class UserDto { @IsString() name!: string; address!: AddressDto; }`,
      errors: [{ messageId: 'notValidated', data: { property: 'address', nested: 'AddressDto' } }],
    },
  ],
});

looseRuleTester.run('nested-dto-is-validated (strict: false)', nestedDtoIsValidated, {
  valid: [`${MONEY} class OrderDto { @ValidateNested() @Type(() => MoneyDto) price: MoneyDto; }`],
  invalid: [
    {
      code: `${MONEY} class OrderDto { @IsString() id: string; @Type(() => MoneyDto) price: MoneyDto | null; }`,
      errors: [{ messageId: 'notValidated' }],
    },
  ],
});
