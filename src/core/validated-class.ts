import ts from 'typescript';
import { getTsDecorators } from './ts-decorators';

/** Class declaration behind an instance type, if the type is a class instance. */
export function classDeclarationOf(type: ts.Type): ts.ClassLikeDeclaration | undefined {
  const declaration = type.getSymbol()?.declarations?.find(ts.isClassLike);
  return declaration && (type.getFlags() & ts.TypeFlags.Object) !== 0 ? declaration : undefined;
}

/** The class or one of its base classes declares a property with a class-validator decorator. */
export function hasValidators(type: ts.Type, checker: ts.TypeChecker, seen = new Set<ts.Type>()): boolean {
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
