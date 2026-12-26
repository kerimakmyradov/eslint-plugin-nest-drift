---
'eslint-plugin-nest-drift': patch
---

New opt-in rule `optional-matches-type` (in `strict` and `legacy-strict`): `@IsOptional() name: string` lets a request without `name` pass validation while the type promises a string. Not in `recommended`: environment validation classes use this pattern on instances nobody reads.
