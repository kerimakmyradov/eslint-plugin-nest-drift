---
'eslint-plugin-nest-drift': patch
---

New rule `optional-matches-type`, not in any config yet: `@IsOptional() name: string` lets a request without `name` pass validation while the type promises a string. Enable it with `'nest-drift/optional-matches-type': 'error'`; it joins `strict` in the next minor release.
