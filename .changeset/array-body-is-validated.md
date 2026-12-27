---
'eslint-plugin-nest-drift': patch
---

New rule `array-body-is-validated`, not in any config yet: `@Body() items: ItemDto[]` is reported, because `ValidationPipe` sees only `Array` and never validates the elements. Enable it with `'nest-drift/array-body-is-validated': 'error'`; it joins `recommended` in the next minor release. `recommended` and `strict` report exactly what they did in 0.4.0.
