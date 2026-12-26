# param-pipe-matches-type

Require the pipe on `@Param()`, `@Query()` and `@Body()` to produce the type of the parameter.

💼 Enabled in `recommended`. 💭 Requires type information.

## Why

A pipe decides the runtime value of a route parameter; the TypeScript type is only a promise.
`@Param('id', ParseIntPipe) id: string` receives a number, so `id.trim()` throws and `id === '42'` is
always false. Without a pipe, `@Param('id') id: number` is a string at runtime unless a global
`ValidationPipe({ transform: true })` converts it — `id + 1` is then `"421"`.

## Examples

❌ Incorrect

```ts
@Get(':id')
findOne(
  @Param('id', ParseIntPipe) id: string,
  @Query('active', ParseBoolPipe) active: string,
  @Query('ids', new ParseArrayPipe({ items: Number })) ids: string,
) {}
```

✅ Correct

```ts
@Get(':id')
findOne(
  @Param('id', ParseIntPipe) id: number,
  @Query('active', ParseBoolPipe) active: boolean,
  @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
  @Query('ids', new ParseArrayPipe({ items: Number })) ids: number[],
) {}
```

## Checked pipes

The last pipe decides the value: `ParseIntPipe` and `ParseFloatPipe` → number, `ParseBoolPipe` → boolean,
`ParseUUIDPipe` → string, `ParseArrayPipe` → array, `ParseDatePipe` → `Date`. Pipes are recognised as
`X` or `new X(...)` imported from `@nestjs/common`. Any other last pipe (`ParseEnumPipe`,
`DefaultValuePipe`, `ValidationPipe`, your own pipes) is not checked. An over-wide type such as
`number | string` is accepted.

## Options

```ts
{ checkUnpiped?: boolean } // default false
```

With `checkUnpiped: true`, `@Param('key')` and `@Query('key')` without a pipe must be typed as a string
(`@Query` may also be an array for repeated keys). Enable it when you do not use
`ValidationPipe({ transform: true })`: with it, Nest converts primitive parameters from their declared
type, which the linter cannot see.

## When not to use it

- A custom global pipe or interceptor rewrites parameter values after the built-in pipes.
