# eslint-plugin-nest-drift

## 0.4.2

### Patch Changes

- b415db3: Package metadata: restore TypeORM in the description and the `typeorm` keyword, so the package is found when searching npm for TypeORM tooling.

## 0.4.1

### Patch Changes

- c275fe2: New rule `array-body-is-validated`, not in any config yet: `@Body() items: ItemDto[]` is reported, because `ValidationPipe` sees only `Array` and never validates the elements. Enable it with `'nest-drift/array-body-is-validated': 'error'`; it joins `recommended` in the next minor release. `recommended` and `strict` report exactly what they did in 0.4.0.
- c275fe2: New rule `optional-matches-type`, not in any config yet: `@IsOptional() name: string` lets a request without `name` pass validation while the type promises a string. Enable it with `'nest-drift/optional-matches-type': 'error'`; it joins `strict` in the next minor release.
- c275fe2: Docs: `column-matches-type` with `{ bigint: 'string' }` reports `@Column('bigint') id: number` (node-postgres and mysql2 return BIGINT as strings). The `strict` configs will enable it in the next minor release.

## 0.4.0

### Minor Changes

- 083ffbf: Validation that silently does not run: `nested-dto-is-validated` reports nested DTOs without `@ValidateNested()` (their validators never run); `param-pipe-matches-type` reports `@Param()` / `@Query()` / `@Body()` parameters whose type disagrees with the pipe (`ParseIntPipe` on `string`), and with `checkUnpiped` parameters without a pipe; `api-property-matches-constraints` reports `@ApiProperty()` bounds wider than the validators (`minimum: 0` with `@IsPositive()`). All three are in `recommended`.

## 0.3.0

### Minor Changes

- ce6bdc4: TypeORM and DTO mapping rules: `column-matches-type` reports columns whose TypeScript type disagrees with what the driver returns (`decimal` read as string, `date` as string, uuid, enum and nullable columns); `plain-to-instance-matches-source` reports `plainToInstance()` calls that copy a value of another kind into a DTO field and, in the `strict` configs (`checkMissing`), exposed DTO fields the entity does not have.

## 0.2.0

### Minor Changes

- debe9b7: Type guard rules: `guard-discriminant-matches-type` and `guard-in-check-matches-type` (in `recommended`) report guards whose discriminant or `in` checks contradict the guarded type; the opt-in `guard-covers-required-properties` reports guards on unknown input that skip required properties. New `strict` and `legacy-strict` configs.

## 0.1.2

### Patch Changes

- e8adb24: Fix false positives around enums: `as const` arrays passed as `enum` / `@IsEnum()` are read as lists of values; a plain `string` / `number` property holding enum values is no longer reported by `enum-matches-type`; `api-property-matches-type` only reports documented enum values the property cannot hold.

## 0.1.1

### Patch Changes

- be2c63a: Docs: every rule now explains when to disable it, and the README shows how to silence a single intentional mismatch or turn a rule off for part of a codebase.

## 0.1.0

### Minor Changes

- a151f15: First release: `validator-matches-type`, `enum-matches-type`, `nested-type-matches`, `each-matches-array`, `api-property-matches-type`, `nullable-matches-type` and the `recommended` config.
