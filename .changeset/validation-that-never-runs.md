---
'eslint-plugin-nest-drift': minor
---

Validation that silently does not run: `nested-dto-is-validated` reports nested DTOs without `@ValidateNested()` (their validators never run); `param-pipe-matches-type` reports `@Param()` / `@Query()` / `@Body()` parameters whose type disagrees with the pipe (`ParseIntPipe` on `string`), and with `checkUnpiped` parameters without a pipe; `api-property-matches-constraints` reports `@ApiProperty()` bounds wider than the validators (`minimum: 0` with `@IsPositive()`). All three are in `recommended`.
