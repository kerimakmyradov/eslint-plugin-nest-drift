import { AST_NODE_TYPES, ESLintUtils } from '@typescript-eslint/utils';
import type { TSESTree } from '@typescript-eslint/utils';
import { createRule } from '../core/create-rule';
import { getDecorators, packageOfFile, resolveSymbol, type Decorated } from '../core/decorators';
import { isArrayLike, isUncheckable, nonNullish, collectionElementType } from '../core/type-compare';
import { hasValidators } from '../core/validated-class';

const BODY_DECORATORS: ReadonlySet<string> = new Set(['Body', 'Query']);

/** Pipes from @nestjs/common that do not validate array elements by themselves. */
const NON_VALIDATING_PIPES: ReadonlySet<string> = new Set(['ValidationPipe', 'ParseArrayPipe', 'DefaultValuePipe']);

function parameterName(param: TSESTree.Parameter): string | undefined {
  if (param.type === AST_NODE_TYPES.Identifier) return param.name;
  if (param.type === AST_NODE_TYPES.AssignmentPattern && param.left.type === AST_NODE_TYPES.Identifier) {
    return param.left.name;
  }
  return undefined;
}

/** `new ParseArrayPipe({ items: X, ... })`: validates every element as X. */
function hasItemsOption(node: TSESTree.CallExpressionArgument): boolean {
  if (node.type !== AST_NODE_TYPES.NewExpression) return false;
  const [options] = node.arguments;
  if (options?.type !== AST_NODE_TYPES.ObjectExpression) return false;
  return options.properties.some(
    (p) =>
      p.type === AST_NODE_TYPES.SpreadElement ||
      (p.type === AST_NODE_TYPES.Property &&
        !p.computed &&
        p.key.type === AST_NODE_TYPES.Identifier &&
        p.key.name === 'items'),
  );
}

export const arrayBodyIsValidated = createRule({
  name: 'array-body-is-validated',
  meta: {
    type: 'problem',
    docs: {
      description: 'Require `ParseArrayPipe({ items })` on `@Body()` / `@Query()` arrays of validated DTOs',
      recommended: true,
      requiresTypeChecking: true,
    },
    messages: {
      notValidated:
        "`ValidationPipe` does not validate the elements of `{{parameter}}: {{element}}[]`. Use `@{{decorator}}(new ParseArrayPipe({ items: {{element}} }))` or a wrapper DTO with `@ValidateNested({ each: true })`.",
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();

    /** Name of a pipe from @nestjs/common; undefined for custom or unresolved pipes. */
    function nestPipe(node: TSESTree.CallExpressionArgument): string | undefined {
      const target = node.type === AST_NODE_TYPES.NewExpression ? node.callee : node;
      if (target.type !== AST_NODE_TYPES.Identifier && target.type !== AST_NODE_TYPES.MemberExpression) return undefined;
      const symbol = resolveSymbol(target, services);
      const file = symbol?.declarations?.[0]?.getSourceFile().fileName;
      if (!symbol || !file || packageOfFile(file) !== '@nestjs/common') return undefined;
      return symbol.getName();
    }

    function checkParameter(param: TSESTree.Parameter & Decorated): void {
      const route = getDecorators(param, services, ['@nestjs/common']).find((d) => BODY_DECORATORS.has(d.name));
      if (!route) return;
      const first = route.args[0];
      const keyed = first?.type === AST_NODE_TYPES.Literal && typeof first.value === 'string';
      const pipes = keyed ? route.args.slice(1) : route.args;
      for (const pipe of pipes) {
        const name = nestPipe(pipe);
        if (!name || !NON_VALIDATING_PIPES.has(name)) return; // custom pipes may validate the elements
        if (name === 'ParseArrayPipe' && hasItemsOption(pipe)) return;
      }

      const name = parameterName(param);
      if (!name) return;
      const type = services.getTypeAtLocation(param);
      if (isUncheckable(type, checker)) return;
      const parts = nonNullish(type);
      if (parts.length === 0 || !parts.every((t) => isArrayLike(t, checker))) return;
      const element = collectionElementType(type, checker);
      if (!element || isUncheckable(element, checker) || !hasValidators(element, checker)) return;
      context.report({
        node: param,
        messageId: 'notValidated',
        data: { decorator: route.name, parameter: name, element: checker.typeToString(element) },
      });
    }

    return {
      MethodDefinition(node) {
        for (const param of node.value.params) {
          if (param.type === AST_NODE_TYPES.TSParameterProperty) continue;
          if (param.decorators.length > 0) checkParameter(param);
        }
      },
    };
  },
});
