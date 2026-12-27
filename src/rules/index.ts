import { apiPropertyMatchesConstraints } from './api-property-matches-constraints';
import { apiPropertyMatchesType } from './api-property-matches-type';
import { arrayBodyIsValidated } from './array-body-is-validated';
import { columnMatchesType } from './column-matches-type';
import { eachMatchesArray } from './each-matches-array';
import { enumMatchesType } from './enum-matches-type';
import { guardCoversRequiredProperties } from './guard-covers-required-properties';
import { guardDiscriminantMatchesType } from './guard-discriminant-matches-type';
import { guardInCheckMatchesType } from './guard-in-check-matches-type';
import { nestedDtoIsValidated } from './nested-dto-is-validated';
import { nestedTypeMatches } from './nested-type-matches';
import { nullableMatchesType } from './nullable-matches-type';
import { optionalMatchesType } from './optional-matches-type';
import { paramPipeMatchesType } from './param-pipe-matches-type';
import { plainToInstanceMatchesSource } from './plain-to-instance-matches-source';
import { validatorMatchesType } from './validator-matches-type';

export const rules = {
  'validator-matches-type': validatorMatchesType,
  'enum-matches-type': enumMatchesType,
  'nested-type-matches': nestedTypeMatches,
  'each-matches-array': eachMatchesArray,
  'api-property-matches-type': apiPropertyMatchesType,
  'nullable-matches-type': nullableMatchesType,
  'guard-discriminant-matches-type': guardDiscriminantMatchesType,
  'guard-in-check-matches-type': guardInCheckMatchesType,
  'guard-covers-required-properties': guardCoversRequiredProperties,
  'column-matches-type': columnMatchesType,
  'plain-to-instance-matches-source': plainToInstanceMatchesSource,
  'nested-dto-is-validated': nestedDtoIsValidated,
  'param-pipe-matches-type': paramPipeMatchesType,
  'api-property-matches-constraints': apiPropertyMatchesConstraints,
  'optional-matches-type': optionalMatchesType,
  'array-body-is-validated': arrayBodyIsValidated,
};
