import { AST_NODE_TYPES, ESLintUtils } from '@typescript-eslint/utils';
import type { TSESTree } from '@typescript-eslint/utils';
import { createRule } from '../core/create-rule';
import { getDecorators, packageOfFile, resolveSymbol, type Decorated } from '../core/decorators';
import { isUncheckable, kindsOf, type Kind } from '../core/type-compare';

const ROUTE_DECORATORS: ReadonlySet<string> = new Set(['Param', 'Query', 'Body']);

/** Built-in pipes whose output kind does not depend on their arguments. */
const PIPE_KINDS: Readonly<Record<string, Kind>> = {
  ParseIntPipe: 'number',
  ParseFloatPipe: 'number',
  ParseBoolPipe: 'boolean',
  ParseUUIDPipe: 'string',
  ParseArrayPipe: 'array',
  ParseDatePipe: 'date',
};

const KIND_LABELS: Readonly<Partial<Record<Kind, string>>> = {
  number: 'a number',
  boolean: 'a boolean',
  string: 'a string',
  array: 'an array',
  date: 'a Date',
};

type Options = [{ checkUnpiped?: boolean }];

function parameterName(param: TSESTree.Parameter): string | undefined {
  if (param.type === AST_NODE_TYPES.Identifier) return param.name;
  if (param.type === AST_NODE_TYPES.AssignmentPattern && param.left.type === AST_NODE_TYPES.Identifier) {
    return param.left.name;
  }
  return undefined;
}

export const paramPipeMatchesType = createRule<Options, 'pipeMismatch' | 'unpiped'>({
  name: 'param-pipe-matches-type',
  meta: {
    type: 'problem',
    docs: {
      description: 'Require the pipe on `@Param()`, `@Query()` and `@Body()` to produce the type of the parameter',
      recommended: true,
      requiresTypeChecking: true,
    },
    messages: {
      pipeMismatch: '`{{pipe}}` turns `{{parameter}}` into {{produces}}, but it is typed as `{{actual}}`.',
      unpiped:
        '`@{{decorator}}()` passes `{{parameter}}` as a string, but it is typed as `{{actual}}`. Add a pipe such as `ParseIntPipe`.',
    },
    schema: [
      {
        type: 'object',
        properties: { checkUnpiped: { type: 'boolean' } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ checkUnpiped: false }],
  create(context, [{ checkUnpiped }]) {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();

    /** Name of a built-in pipe (`X` or `new X(...)` from @nestjs/common); undefined otherwise. */
    function builtInPipe(node: TSESTree.CallExpressionArgument): string | undefined {
      const target = node.type === AST_NODE_TYPES.NewExpression ? node.callee : node;
      if (target.type !== AST_NODE_TYPES.Identifier && target.type !== AST_NODE_TYPES.MemberExpression) return undefined;
      const symbol = resolveSymbol(target, services);
      const file = symbol?.declarations?.[0]?.getSourceFile().fileName;
      if (!symbol || !file || packageOfFile(file) !== '@nestjs/common') return undefined;
      return symbol.getName();
    }

    function checkParameter(param: TSESTree.Parameter & Decorated): void {
      const route = getDecorators(param, services, ['@nestjs/common']).find((d) => ROUTE_DECORATORS.has(d.name));
      if (!route) return;
      const [key, ...pipes] = route.args;
      if (key?.type !== AST_NODE_TYPES.Literal || typeof key.value !== 'string') return;
      const name = parameterName(param);
      if (!name) return;
      const type = services.getTypeAtLocation(param);
      if (isUncheckable(type, checker)) return;
      const kinds: Kind[] = kindsOf(type, checker).filter((k) => k !== 'null' && k !== 'undefined');
      if (kinds.length === 0) return;
      const data = { parameter: name, actual: checker.typeToString(checker.getNonNullableType(type)) };

      const last = pipes.at(-1);
      if (!last) {
        if (!checkUnpiped || route.name === 'Body') return;
        const accepted: Kind[] = route.name === 'Query' ? ['string', 'array'] : ['string'];
        if (kinds.some((k) => accepted.includes(k))) return;
        context.report({ node: param, messageId: 'unpiped', data: { ...data, decorator: route.name } });
        return;
      }
      const pipe = builtInPipe(last);
      const produces = pipe ? PIPE_KINDS[pipe] : undefined;
      if (!pipe || !produces || kinds.includes(produces)) return;
      context.report({
        node: param,
        messageId: 'pipeMismatch',
        data: { ...data, pipe, produces: KIND_LABELS[produces] ?? produces },
      });
    }

    function checkFunction(fn: TSESTree.FunctionExpression | TSESTree.TSEmptyBodyFunctionExpression): void {
      for (const param of fn.params) {
        if (param.type === AST_NODE_TYPES.TSParameterProperty) continue;
        if (param.decorators.length > 0) checkParameter(param);
      }
    }

    return {
      MethodDefinition(node) {
        checkFunction(node.value);
      },
    };
  },
});
