import { AST_NODE_TYPES, ESLintUtils } from '@typescript-eslint/utils';
import type { TSESTree } from '@typescript-eslint/utils';
import ts from 'typescript';
import { createRule } from '../core/create-rule';
import { getDecorators, getKnownDecorators, onlyDecoratorsFrom, propertyName } from '../core/decorators';
import { getTsDecorators } from '../core/ts-decorators';
import { collectionElementType, isCollectionType, isUncheckable, nonNullish } from '../core/type-compare';

const KNOWN = ['class-validator', 'class-transformer', '@nestjs/swagger'] as const;

/** Class declaration behind an instance type, if the type is a class instance. */
function classDeclarationOf(type: ts.Type): ts.ClassLikeDeclaration | undefined {
  const declaration = type.getSymbol()?.declarations?.find(ts.isClassLike);
  return declaration && (type.getFlags() & ts.TypeFlags.Object) !== 0 ? declaration : undefined;
}

/** The class or one of its base classes declares a property with a class-validator decorator. */
function hasValidators(type: ts.Type, checker: ts.TypeChecker, seen = new Set<ts.Type>()): boolean {
  if (seen.has(type)) return false;
  seen.add(type);
  const declaration = classDeclarationOf(type);
  if (!declaration) return false;
  const own = declaration.members.some(
    (member) =>
      ts.isPropertyDeclaration(member) &&
      getTsDecorators(member, checker).some((d) => d.module === 'class-validator'),
  );
  if (own) return true;
  const bases = type.isClassOrInterface() ? checker.getBaseTypes(type) : [];
  return bases.some((base) => hasValidators(base, checker, seen));
}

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
