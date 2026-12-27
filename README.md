# eslint-plugin-nest-drift

[![npm](https://img.shields.io/npm/v/eslint-plugin-nest-drift)](https://www.npmjs.com/package/eslint-plugin-nest-drift)
[![CI](https://github.com/kerimakmyradov/eslint-plugin-nest-drift/actions/workflows/ci.yml/badge.svg)](https://github.com/kerimakmyradov/eslint-plugin-nest-drift/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/eslint-plugin-nest-drift)](LICENSE)

ESLint rules that catch **drift between decorators and TypeScript types** in NestJS DTOs, controllers and TypeORM entities.

```ts
class CreatePaymentDto {
  @IsString()           // ← validates a string…
  amount: number;       // ← …but the type says number. TypeScript is fine with it. This plugin is not.
}
```

TypeScript never looks inside `class-validator`, `class-transformer` or `@nestjs/swagger` decorators.
When a type changes and a decorator does not, the code compiles and the bug shows up at runtime —
rejected requests, unvalidated data, or a Swagger document that lies to every client generated from it.

## Install

```bash
npm i -D eslint-plugin-nest-drift
```

Requires Node 20.19+, ESLint 8.57+, 9 or 10, TypeScript 5.4 – 6.0 and
[typed linting](https://typescript-eslint.io/getting-started/typed-linting).
CI checks the built plugin on Node 20.19, 20, 22, 24 and 26 and on ESLint 8.57, 9 and 10.
TypeScript 7 is supported once typescript-eslint supports it.

**Flat config (ESLint 9+):**

```js
// eslint.config.mjs
import tseslint from 'typescript-eslint';
import nestDrift from 'eslint-plugin-nest-drift';

export default [
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  nestDrift.configs.recommended,
];
```

**Legacy `.eslintrc` (ESLint 8.57):**

```json
{
  "parser": "@typescript-eslint/parser",
  "parserOptions": { "project": "./tsconfig.json" },
  "extends": ["plugin:nest-drift/legacy-recommended"]
}
```

**Stricter checks:** use `nestDrift.configs.strict` (flat) or `plugin:nest-drift/legacy-strict`
(`.eslintrc`) to also enable the opt-in rules and checks.

**Versioning:** patch releases never change what `recommended` and `strict` report. New rules and checks
ship enabled by hand (🆕 below) and join the configs in the next minor release.

Errors appear in your editor through the standard ESLint extension and fail CI through `eslint .`.

## Rules

💼 in `recommended` and `strict` · 🔒 in `strict` only · 🆕 new in a patch release: enable it by hand, it joins the configs in the next minor · 💭 requires type information

| Rule | Catches | 💼 | 💭 |
|---|---|---|---|
| [validator-matches-type](docs/rules/validator-matches-type.md) | `@IsString()` on `number`, `@IsInt()` on `bigint`, `@IsDateString()` on `Date` | 💼 | 💭 |
| [enum-matches-type](docs/rules/enum-matches-type.md) | `@IsEnum(Status)` on `Currency`, `@IsIn()` values outside the type | 💼 | 💭 |
| [nested-type-matches](docs/rules/nested-type-matches.md) | `@Type(() => Foo)` on `Bar[]`, `@Type(() => Number)` on `string` | 💼 | 💭 |
| [each-matches-array](docs/rules/each-matches-array.md) | array validated without `{ each: true }`, `each` on a scalar | 💼 | 💭 |
| [api-property-matches-type](docs/rules/api-property-matches-type.md) | `@ApiProperty({ type: Number })` on `string`, wrong `enum`, `isArray` on a scalar | 💼 | 💭 |
| [nullable-matches-type](docs/rules/nullable-matches-type.md) | `string \| null` rejected by validators or undocumented in Swagger | 💼 | 💭 |
| [guard-discriminant-matches-type](docs/rules/guard-discriminant-matches-type.md) | `x.kind === Kind.Square` in a guard that promises a type without that `kind` | 💼 | 💭 |
| [guard-in-check-matches-type](docs/rules/guard-in-check-matches-type.md) | `'k' in x` / `!('k' in x)` contradicting the guarded type, or checks that narrow nothing | 💼 | 💭 |
| [guard-covers-required-properties](docs/rules/guard-covers-required-properties.md) | a guard on `unknown` that never checks some required property | 🔒 | 💭 |
| [column-matches-type](docs/rules/column-matches-type.md) | `@Column('decimal') amount: number` (read as string), `date` on `Date`, `nullable: true` without `\| null` | 💼 | 💭 |
| [plain-to-instance-matches-source](docs/rules/plain-to-instance-matches-source.md) | `plainToInstance(Dto, entity)` copying a `string` into a `number` field; exposed fields the entity lacks (🔒) | 💼 | 💭 |
| [nested-dto-is-validated](docs/rules/nested-dto-is-validated.md) | `@Type(() => MoneyDto) price: MoneyDto` without `@ValidateNested()` — `MoneyDto`'s `@IsPositive()` never runs | 💼 | 💭 |
| [param-pipe-matches-type](docs/rules/param-pipe-matches-type.md) | `@Param('id', ParseIntPipe) id: string`, `@Query('on', ParseBoolPipe) on: number` | 💼 | 💭 |
| [api-property-matches-constraints](docs/rules/api-property-matches-constraints.md) | `@IsPositive() @ApiProperty({ minimum: 0 })` — the docs accept `0`, the API rejects it | 💼 | 💭 |
| [array-body-is-validated](docs/rules/array-body-is-validated.md) | `@Body() items: ItemDto[]` — `ValidationPipe` skips the elements, use `ParseArrayPipe({ items })` | 🆕 | 💭 |
| [optional-matches-type](docs/rules/optional-matches-type.md) | `@IsOptional() name: string` — validation lets it be missing, the type promises a string | 🆕 | 💭 |

Rules stay silent when they cannot be sure: `any`, `unknown`, generics, your own decorators,
discriminated `@Type`, non-literal options. False positives are treated as bugs — please
[open an issue](https://github.com/kerimakmyradov/eslint-plugin-nest-drift/issues).

## Disabling a rule

Every rule page has a **When not to use it** section. To silence a single intentional mismatch,
disable the rule on that line and say why:

```ts
// eslint-disable-next-line nest-drift/api-property-matches-type -- serialized as string by BigIntInterceptor
@ApiProperty({ type: String }) id: bigint;
```

To turn a rule off for part of the codebase, add an override after `nestDrift.configs.recommended`:

```js
{ files: ['src/legacy/**/*.ts'], rules: { 'nest-drift/nullable-matches-type': 'off' } }
```

## Using oxlint or Biome

Every rule here needs TypeScript type information. [oxlint's JS plugins](https://oxc.rs/docs/guide/usage/linter/js-plugins.html)
do not provide it yet ("Lint rules that rely on TypeScript type-awareness" are listed as unsupported),
and [Biome plugins](https://biomejs.dev/linter/plugins/) use their own API, not ESLint's.
Listing `eslint-plugin-nest-drift` in oxlint's `jsPlugins` loads it, but every rule stops with
"You have used a rule which requires type information".

If your project lints with oxlint, keep it and run ESLint only for these rules:

```js
// eslint.config.mjs — ESLint runs nest-drift only; oxlint does everything else
import tseslint from 'typescript-eslint';
import nestDrift from 'eslint-plugin-nest-drift';

export default [
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  nestDrift.configs.recommended,
];
```

```json
{ "scripts": { "lint": "oxlint && eslint ." } }
```

If ESLint also runs other rules, add [`eslint-plugin-oxlint`](https://github.com/oxc-project/eslint-plugin-oxlint)
last in the config to turn off what oxlint already checks.

## Use it together with `@darraghor/eslint-plugin-nestjs-typed`

[`@darraghor/eslint-plugin-nestjs-typed`](https://github.com/darraghoriordan/eslint-plugin-nestjs-typed)
checks that decorators are **present and well-formed**: every property is whitelisted,
`@IsOptional()` matches `?`, `@ValidateNested()` has `@Type()`, arrays set `isArray`.

This plugin checks that decorators **mean the same thing as the type**. The two do not overlap —
install both.

## Writing your own rules

The engine is exported as `eslint-plugin-nest-drift/core` (decorator discovery with alias/re-export
resolution, runtime kind classification of TypeScript types, `@Type`/swagger reference resolution).
It is experimental until 1.0.

## Roadmap

- ORMs beyond TypeORM (MikroORM, Mongoose) and TypeORM relations — on demand,
  [open an issue](https://github.com/kerimakmyradov/eslint-plugin-nest-drift/issues).

## License

MIT
