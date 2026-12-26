# nested-dto-is-validated

Require `@ValidateNested()` on properties that hold a validated DTO.

💼 Enabled in `recommended`. 💭 Requires type information.

## Why

class-validator only descends into a nested object when the property has `@ValidateNested()`.
Without it, every validator of the nested class is skipped — `@IsPositive()` on `MoneyDto.value`
never runs, and `{ "price": { "value": -100 } }` passes validation. `@Type()` alone only decides
which class `plainToInstance` creates; it does not validate anything.

## Examples

❌ Incorrect

```ts
class MoneyDto {
  @IsPositive() value: number;
  @IsString() currency: string;
}

class CreateOrderDto {
  @IsString() customerId: string;
  @Type(() => MoneyDto) price: MoneyDto;          // MoneyDto's validators never run
  @IsArray() @Type(() => MoneyDto) fees: MoneyDto[];
}
```

✅ Correct

```ts
class CreateOrderDto {
  @IsString() customerId: string;
  @ValidateNested() @Type(() => MoneyDto) price: MoneyDto;
  @ValidateNested({ each: true }) @Type(() => MoneyDto) fees: MoneyDto[];
}
```

## Notes

- Only classes that are validated themselves are checked: at least one property of the class has a
  class-validator decorator.
- A nested type counts when its class (or a base class) has class-validator decorators. Arrays, `Set`
  and `Map` are checked by element; `null` and `undefined` are ignored.
- Silent when the property has `@Exclude()`, or any decorator that is not from class-validator,
  class-transformer or `@nestjs/swagger` (a composed decorator may apply `@ValidateNested()` itself).
- Whether `@Type()` is present is checked by `@darraghor/eslint-plugin-nestjs-typed`
  (`validated-non-primitive-property-needs-type-decorator`).

## When not to use it

- Nested objects are validated somewhere else on purpose (a custom pipe validates them separately).
  Disable the rule on that property with a comment that says where.
