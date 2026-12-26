import { ESLintUtils } from '@typescript-eslint/utils';
import ts from 'typescript';
import { createRule } from '../core/create-rule';
import { getKnownDecorators, propertyName } from '../core/decorators';
import { constituents, isUncheckable } from '../core/type-compare';

/** `null`, `undefined` or `void` in the type: the property already admits a missing value. */
function admitsMissing(type: ts.Type): boolean {
  return constituents(type).some(
    (t) => (t.flags & (ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Void)) !== 0,
  );
}

export const optionalMatchesType = createRule({
  name: 'optional-matches-type',
  meta: {
    type: 'problem',
    docs: {
      description: 'Require properties with `@IsOptional()` to be optional in TypeScript',
      // Opt-in: env-validation classes (`validateConfig(process.env, EnvVars)`) use `@IsOptional() X: string`
      // on instances nobody reads, which would be noise in `recommended`.
      recommended: false,
      requiresTypeChecking: true,
    },
    messages: {
      requiredButOptional:
        '`@IsOptional()` lets `{{property}}` be missing or null, but it is typed as `{{actual}}`. Mark it `{{property}}?` or remove `@IsOptional()`.',
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();
    // Without strictNullChecks TypeScript erases `undefined` and `null`: every property admits them.
    const compilerOptions = services.program.getCompilerOptions();
    if (!(compilerOptions.strictNullChecks ?? compilerOptions.strict ?? false)) return {};
    return {
      PropertyDefinition(node) {
        if (node.static || node.declare || node.optional || node.value) return; // an initializer keeps the value
        const optional = getKnownDecorators(node, services).find(
          (d) => d.module === 'class-validator' && d.name === 'IsOptional',
        );
        if (!optional) return;
        // Group-specific validation: the property may be required in the groups that matter.
        if (optional.options.has('groups') || optional.options.has('always')) return;
        const type = services.getTypeAtLocation(node);
        if (isUncheckable(type, checker) || admitsMissing(type)) return;
        context.report({
          node: optional.node,
          messageId: 'requiredButOptional',
          data: { property: propertyName(node), actual: checker.typeToString(type) },
        });
      },
    };
  },
});
