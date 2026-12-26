---
'eslint-plugin-nest-drift': patch
---

The `strict` and `legacy-strict` configs now check `bigint` / `int8` columns in `column-matches-type` (`bigint: 'string'`, the node-postgres and mysql2 default): `@Column('bigint') id: number` is reported, because the driver returns `"42"` and `id === 42` is false. `recommended` is unchanged; projects on `strict` may see new reports on `bigint` columns typed as `number`. Projects that parse int8 themselves can set `bigint: 'number'` or `'off'`.
