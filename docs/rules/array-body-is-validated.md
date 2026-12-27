# array-body-is-validated

Require `ParseArrayPipe({ items })` on `@Body()` / `@Query()` arrays of validated DTOs.

🆕 Not in a config yet: enable `'nest-drift/array-body-is-validated': 'error'`. It joins `recommended` in the next minor release. 💭 Requires type information.

## Why

`ValidationPipe` validates a parameter by its runtime type. For `@Body() items: ItemDto[]` that type is
just `Array`, which `ValidationPipe` skips: none of `ItemDto`'s validators run, and
`[{ "qty": -5 }]` goes straight into your service.

## Examples

❌ Incorrect

```ts
@Post()
create(@Body() items: ItemDto[]) {}

@Post()
update(@Body('lines', new ParseArrayPipe()) lines: ItemDto[]) {}   // no `items`: elements unchecked
```

✅ Correct

```ts
@Post()
create(@Body(new ParseArrayPipe({ items: ItemDto })) items: ItemDto[]) {}

// or a wrapper DTO
class CreateItemsDto {
  @ValidateNested({ each: true }) @Type(() => ItemDto) items: ItemDto[];
}
@Post()
create(@Body() dto: CreateItemsDto) {}
```

## Notes

- Only arrays whose element class (or a base class) has class-validator decorators are checked.
- `ValidationPipe`, `DefaultValuePipe` and `ParseArrayPipe` without `items` do not validate elements.
  Any other pipe (your own) may, so the parameter is skipped.

## When not to use it

- A custom global pipe validates array elements (it is not visible on the parameter).
