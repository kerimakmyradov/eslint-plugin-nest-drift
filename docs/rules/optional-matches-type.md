# optional-matches-type

Require properties with `@IsOptional()` to be optional in TypeScript.

🆕 Not in a config yet: enable `'nest-drift/optional-matches-type': 'error'`. It joins `strict` (not `recommended`) in the next minor release. 💭 Requires type information.

## Why

`@IsOptional()` tells class-validator to skip a property that is missing, `undefined` or `null`.
When the TypeScript type still says `name: string`, the request passes validation without `name`,
and the service receives `undefined` where the type promises a string — `name.trim()` throws at runtime.
The two drift apart as endpoints evolve: a field becomes optional in validation, the type is not updated.

## Examples

❌ Incorrect

```ts
class UpdateUserDto {
  @IsOptional() @IsString() name: string;
  @IsOptional() @IsInt() age: number;
}
```

✅ Correct

```ts
class UpdateUserDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsInt() age: number | null;
  @IsOptional() @IsInt() limit: number = 20;   // the initializer keeps a value
}
```

## Notes

- Only with `strictNullChecks` (without it TypeScript erases `undefined` and `null` from every type).
- A type that includes `undefined` or `null`, a `?`, or an initializer is accepted.
- Skipped: `@IsOptional({ groups })` / `{ always }`, `any`, `unknown`, generics.
- The other direction — `name?: string` without `@IsOptional()` — is reported by
  `@darraghor/eslint-plugin-nestjs-typed` (`all-properties-have-explicit-defined`).

## When not to use it

This rule is not in `recommended` because of one common pattern: environment validation classes
(`validateConfig(process.env, EnvironmentVariables)`) mark optional variables `@IsOptional() X: string`,
and their instances are never read as typed objects. Enable it if your validated classes are the
objects your code uses.
