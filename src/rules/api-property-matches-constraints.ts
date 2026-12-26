import { AST_NODE_TYPES, ESLintUtils } from '@typescript-eslint/utils';
import type { TSESTree } from '@typescript-eslint/utils';
import { createRule } from '../core/create-rule';
import {
  getKnownDecorators,
  numericLiteral,
  propertyName,
  readBooleanOption,
  type DecoratorInfo,
} from '../core/decorators';
import { hasCollection, isUncheckable } from '../core/type-compare';

const API_PROPERTY_DECORATORS: ReadonlySet<string> = new Set(['ApiProperty', 'ApiPropertyOptional']);

/** What a bound limits: the number itself, a string's length, an array's size. */
type Dimension = 'value' | 'length' | 'size';
type Side = 'lower' | 'upper';

interface Bound {
  value: number;
  exclusive: boolean;
  /** Validator that set the bound (validator side only). */
  source?: string;
}

/** class-validator decorator → the bounds it sets, from its numeric arguments. */
const VALIDATOR_BOUNDS: Readonly<Record<string, (args: number[]) => [Dimension, Side, Bound][] | undefined>> = {
  Min: ([n]) => (n === undefined ? undefined : [['value', 'lower', { value: n, exclusive: false }]]),
  Max: ([n]) => (n === undefined ? undefined : [['value', 'upper', { value: n, exclusive: false }]]),
  IsPositive: () => [['value', 'lower', { value: 0, exclusive: true }]],
  IsNegative: () => [['value', 'upper', { value: 0, exclusive: true }]],
  MinLength: ([n]) => (n === undefined ? undefined : [['length', 'lower', { value: n, exclusive: false }]]),
  MaxLength: ([n]) => (n === undefined ? undefined : [['length', 'upper', { value: n, exclusive: false }]]),
  Length: ([min, max]) => {
    if (min === undefined) return undefined;
    const bounds: [Dimension, Side, Bound][] = [['length', 'lower', { value: min, exclusive: false }]];
    if (max !== undefined) bounds.push(['length', 'upper', { value: max, exclusive: false }]);
    return bounds;
  },
  ArrayMinSize: ([n]) => (n === undefined ? undefined : [['size', 'lower', { value: n, exclusive: false }]]),
  ArrayMaxSize: ([n]) => (n === undefined ? undefined : [['size', 'upper', { value: n, exclusive: false }]]),
};

/** Swagger option names for each dimension. */
const DOC_KEYS: Readonly<Record<Dimension, { lower: string; upper: string }>> = {
  value: { lower: 'minimum', upper: 'maximum' },
  length: { lower: 'minLength', upper: 'maxLength' },
  size: { lower: 'minItems', upper: 'maxItems' },
};

/** `a` is stricter than `b` on that side. */
function stricter(a: Bound, b: Bound, side: Side): boolean {
  if (a.value !== b.value) return side === 'lower' ? a.value > b.value : a.value < b.value;
  return a.exclusive && !b.exclusive;
}

function label(dimension: Dimension, side: Side, bound: Bound, property: string): string {
  const subject = dimension === 'value' ? property : `${dimension === 'length' ? 'length' : 'size'} of ${property}`;
  const op = side === 'lower' ? (bound.exclusive ? '>' : '>=') : bound.exclusive ? '<' : '<=';
  return `${subject} ${op} ${bound.value}`;
}

export const apiPropertyMatchesConstraints = createRule({
  name: 'api-property-matches-constraints',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow `@ApiProperty()` bounds that admit values the class-validator decorators reject',
      recommended: true,
      requiresTypeChecking: true,
    },
    messages: {
      wider: '`@{{decorator}}` documents `{{documented}}`, but `@{{validator}}()` only accepts `{{accepted}}`.',
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();

    /** Numeric arguments of an unconditional validator; undefined when it cannot be read or is conditional. */
    function validatorArgs(decorator: DecoratorInfo): number[] | undefined {
      const numbers: number[] = [];
      for (const arg of decorator.args) {
        const value = numericLiteral(arg);
        if (value !== undefined) {
          numbers.push(value);
          continue;
        }
        if (arg.type !== AST_NODE_TYPES.ObjectExpression) return undefined;
        if (arg.properties.some((p) => p.type !== AST_NODE_TYPES.Property || p.computed)) return undefined;
        if (decorator.options.has('groups') || decorator.options.has('always')) return undefined;
      }
      const each = readBooleanOption(decorator, 'each', services);
      return each === 'absent' || each === 'false' ? numbers : undefined;
    }

    /** Documented bound on one side; undefined when absent or not a literal. */
    function documentedBound(options: ReadonlyMap<string, TSESTree.Node>, dimension: Dimension, side: Side): Bound | undefined {
      const key = DOC_KEYS[dimension][side];
      const plainNode = options.get(key);
      const plain = numericLiteral(plainNode);
      if (plainNode && plain === undefined) return undefined;
      if (dimension !== 'value') return plain === undefined ? undefined : { value: plain, exclusive: false };

      const exclusiveNode = options.get(side === 'lower' ? 'exclusiveMinimum' : 'exclusiveMaximum');
      let bound: Bound | undefined;
      if (plain !== undefined) {
        const flag = exclusiveNode?.type === AST_NODE_TYPES.Literal && exclusiveNode.value === true;
        bound = { value: plain, exclusive: flag };
      }
      if (exclusiveNode) {
        const exclusive = numericLiteral(exclusiveNode); // OAS 3.1
        if (exclusive !== undefined) {
          const candidate = { value: exclusive, exclusive: true };
          if (!bound || stricter(candidate, bound, side)) bound = candidate;
        } else if (!(exclusiveNode.type === AST_NODE_TYPES.Literal && typeof exclusiveNode.value === 'boolean')) {
          return undefined;
        }
      }
      return bound;
    }

    return {
      PropertyDefinition(node) {
        const decorators = getKnownDecorators(node, services);
        const docs = decorators.filter((d) => d.module === '@nestjs/swagger' && API_PROPERTY_DECORATORS.has(d.name));
        if (docs.length === 0) return;
        const validators = decorators.filter((d) => d.module === 'class-validator');
        if (validators.some((d) => d.name === 'ValidateIf')) return;

        const effective = new Map<string, Bound>();
        for (const validator of validators) {
          const read = VALIDATOR_BOUNDS[validator.name];
          if (!read) continue;
          const args = validatorArgs(validator);
          if (!args) continue;
          for (const [dimension, side, bound] of read(args) ?? []) {
            const key = `${dimension}:${side}`;
            const current = effective.get(key);
            if (!current || stricter(bound, current, side)) effective.set(key, { ...bound, source: validator.name });
          }
        }
        if (effective.size === 0) return;

        const type = services.getTypeAtLocation(node);
        const scalarSafe = !isUncheckable(type, checker) && !hasCollection(type, checker);
        const property = propertyName(node);

        for (const doc of docs) {
          if (readBooleanOption(doc, 'isArray', services) !== 'absent' && readBooleanOption(doc, 'isArray', services) !== 'false') {
            continue;
          }
          for (const dimension of ['value', 'length', 'size'] as const) {
            if (dimension !== 'size' && !scalarSafe) continue;
            for (const side of ['lower', 'upper'] as const) {
              const validated = effective.get(`${dimension}:${side}`);
              const documented = documentedBound(doc.options, dimension, side);
              if (!validated || !documented || !stricter(validated, documented, side)) continue;
              context.report({
                node: doc.node,
                messageId: 'wider',
                data: {
                  decorator: doc.name,
                  documented: label(dimension, side, documented, property),
                  validator: validated.source ?? '',
                  accepted: label(dimension, side, validated, property),
                },
              });
            }
          }
        }
      },
    };
  },
});
