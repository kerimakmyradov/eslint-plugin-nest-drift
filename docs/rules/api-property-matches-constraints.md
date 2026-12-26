# api-property-matches-constraints

Disallow `@ApiProperty()` bounds that admit values the class-validator decorators reject.

💼 Enabled in `recommended`. 💭 Requires type information.

## Why

Clients are generated from the Swagger document. When it says `minimum: 0` but the property has
`@IsPositive()`, every client believes `0` is a valid amount, and the API answers `400 Bad Request`.
The two drift apart when one of them is edited and the other is not.

## Examples

❌ Incorrect

```ts
class PaymentDto {
  @IsPositive() @ApiProperty({ minimum: 0 }) amount: number;            // 0 is rejected
  @Min(1) @Max(100) @ApiProperty({ minimum: 0, maximum: 1000 }) qty: number;
  @Length(3, 20) @ApiProperty({ minLength: 1, maxLength: 50 }) name: string;
  @ArrayMinSize(1) @ApiProperty({ minItems: 0 }) items: string[];
}
```

✅ Correct

```ts
class PaymentDto {
  @IsPositive() @ApiProperty({ exclusiveMinimum: 0 }) amount: number;    // OpenAPI 3.1
  @IsPositive() @ApiProperty({ minimum: 0, exclusiveMinimum: true }) fee: number; // OpenAPI 3.0
  @IsInt() @IsPositive() @ApiProperty({ minimum: 1 }) count: number;     // docs may be stricter
  @Min(1) @Max(100) @ApiProperty({ minimum: 1, maximum: 100 }) qty: number;
}
```

## Compared bounds

| Swagger | class-validator |
|---|---|
| `minimum`, `exclusiveMinimum` | `@Min(n)`, `@IsPositive()` |
| `maximum`, `exclusiveMaximum` | `@Max(n)`, `@IsNegative()` |
| `minLength`, `maxLength` | `@MinLength(n)`, `@MaxLength(n)`, `@Length(min, max)` |
| `minItems`, `maxItems` | `@ArrayMinSize(n)`, `@ArrayMaxSize(n)` |

The strictest validator wins. Reported only when both sides set the bound and the documented range is
wider; documentation that is stricter than validation is accepted.

## Notes

- A bound that only one side sets is not reported: the Nest CLI plugin (`classValidatorShim`) copies
  bounds from validators into the document.
- Skipped: non-literal values; validators with `each`, `groups` or `always`; properties with
  `@ValidateIf()`; `minimum` / `minLength` on arrays and with `isArray` (they may describe items).

## When not to use it

- The document is post-processed and bounds are rewritten after generation.
