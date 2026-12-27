import { AST_NODE_TYPES, ESLintUtils } from '@typescript-eslint/utils';
import type { TSESTree } from '@typescript-eslint/utils';
import { createRule } from '../core/create-rule';
import { getDecorators, getKnownDecorators, onlyDecoratorsFrom, propertyName } from '../core/decorators';
import { hasValidators } from '../core/validated-class';
import { collectionElementType, isCollectionType, isUncheckable, nonNullish } from '../core/type-compare';

const KNOWN = ['class-validator', 'class-transformer', '@nestjs/swagger'] as const;

export const nestedDtoIsValidated = createRule({
  name: 'nested-dto-is-validated',
  meta: {
    type: 'problem',
    docs: {
      description: 'Require `@ValidateNested()` on properties that hold a validated DTO',
      recommended: true,
      requiresTypeChecking: true,
    },
    messages: {
      notValidated:
        '`{{property}}` holds `{{nested}}`, but without `@ValidateNested()` its validators never run.',
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();
    const validatedClasses = new WeakMap<TSESTree.ClassBody, boolean>();

    function isValidatedClass(body: TSESTree.ClassBody): boolean {
      let result = validatedClasses.get(body);
      if (result === undefined) {
        result = body.body.some(
          (member) =>
            member.type === AST_NODE_TYPES.PropertyDefinition &&
            getDecorators(member, services, ['class-validator']).length > 0,
        );
        validatedClasses.set(body, result);
      }
      return result;
    }

    return {
      PropertyDefinition(node) {
        if (node.static || node.parent.type !== AST_NODE_TYPES.ClassBody) return;
        if (!isValidatedClass(node.parent)) return;
        // A custom or composed decorator may apply @ValidateNested() itself.
        if (!onlyDecoratorsFrom(node, services, KNOWN)) return;
        const decorators = getKnownDecorators(node, services);
        if (decorators.some((d) => d.name === 'ValidateNested' || d.name === 'Exclude')) return;

        const type = services.getTypeAtLocation(node);
        if (isUncheckable(type, checker)) return;
        for (const part of nonNullish(type)) {
          const element = isCollectionType(part, checker) ? collectionElementType(part, checker) : part;
          if (!element || isUncheckable(element, checker)) continue;
          if (!hasValidators(element, checker)) continue;
          context.report({
            node: node.key,
            messageId: 'notValidated',
            data: { property: propertyName(node), nested: checker.typeToString(element) },
          });
          return;
        }
      },
    };
  },
});
