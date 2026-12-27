---
'eslint-plugin-nest-drift': patch
---

Docs: `column-matches-type` with `{ bigint: 'string' }` reports `@Column('bigint') id: number` (node-postgres and mysql2 return BIGINT as strings). The `strict` configs will enable it in the next minor release.
