/**
 * Building blocks of eslint-plugin-nest-drift for writing additional rules.
 * Experimental: may change in minor versions until 1.0.
 */
export { createRule, type NestDriftDocs } from './create-rule';
export {
  getDecorators,
  getKnownDecorators,
  isTrueLiteral,
  KNOWN_MODULES,
  numericLiteral,
  onlyDecoratorsFrom,
  packageOfFile,
  propertyName,
  resolveSymbol,
  unwrapThunk,
  type Decorated,
  type DecoratorInfo,
  type KnownModule,
} from './decorators';
export {
  collectionElementType,
  constituents,
  enumValueTypes,
  hasCollection,
  hasNull,
  isCollection,
  isCollectionType,
  isCoveredBy,
  isEnumMismatch,
  isNullish,
  isUncheckable,
  isValueAssignable,
  kindOf,
  kindsOf,
  nonNullish,
  type Kind,
} from './type-compare';
export { getTsDecorators, tsOptionKeys, type TsDecoratorInfo } from './ts-decorators';
export { classDeclarationOf, hasValidators } from './validated-class';
export { COLUMN_DECORATORS, columnInfo, type ColumnInfo, type ColumnKind } from './typeorm';
export { matchesTypeRef, resolveTypeRef, type TypeRef } from './type-ref';
export {
  conjuncts,
  getTypeGuard,
  isParamRef,
  isShaped,
  memberHasProperty,
  readDiscriminantCheck,
  readInCheck,
  readParamAccess,
  requiredDataProperties,
  unwrap,
  walkOwnBody,
  type Conjunct,
  type GuardFunction,
  type PropertyPresence,
  type TypeGuard,
} from './guards';
