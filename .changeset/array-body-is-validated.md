---
'eslint-plugin-nest-drift': minor
---

New rule `array-body-is-validated` (in `recommended`): `@Body() items: ItemDto[]` is reported, because `ValidationPipe` sees only `Array` and never validates the elements. Use `new ParseArrayPipe({ items: ItemDto })` or a wrapper DTO.
