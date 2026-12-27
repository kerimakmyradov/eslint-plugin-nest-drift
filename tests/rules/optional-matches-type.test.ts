import { optionalMatchesType } from '../../src/rules/optional-matches-type';
import { looseRuleTester, ruleTester } from '../rule-tester';

const IMPORTS = `import { IsOptional, IsString, IsInt, ValidateNested } from 'class-validator';`;

ruleTester.run('optional-matches-type', optionalMatchesType, {
  valid: [
    `${IMPORTS}
     class Dto {
       @IsOptional() @IsString() a?: string;
       @IsOptional() @IsString() b!: string | undefined;
       @IsOptional() @IsString() c!: string | null;
       @IsOptional() @IsInt() d: number = 10;
       @IsString() e!: string;
       @IsOptional() f!: any;
       @IsOptional() g!: unknown;
       static h: string;
     }`,
    // group-specific validation
    `${IMPORTS} class Dto { @IsOptional({ groups: ['update'] }) @IsString() name!: string; }`,
    // generics are uncheckable
    `${IMPORTS} class Dto<T> { @IsOptional() value!: T; }`,
    // a decorator named IsOptional from elsewhere
    `const IsOptional = (): PropertyDecorator => () => undefined;
     class Dto { @IsOptional() name!: string; }`,
  ],
  invalid: [
    {
      code: `${IMPORTS}
        class UpdateUserDto {
          @IsOptional() @IsString() name!: string;
          @IsOptional() @IsInt() age!: number;
          @IsOptional() @ValidateNested() address!: { city: string };
        }`,
      errors: [
        { messageId: 'requiredButOptional', data: { property: 'name', actual: 'string' } },
        { messageId: 'requiredButOptional', data: { property: 'age', actual: 'number' } },
        { messageId: 'requiredButOptional', data: { property: 'address', actual: '{ city: string; }' } },
      ],
    },
    {
      // aliased import
      code: `import { IsOptional as Opt } from 'class-validator';
        class Dto { @Opt() name!: string; }`,
      errors: [{ messageId: 'requiredButOptional' }],
    },
  ],
});

// Without strictNullChecks `undefined` is erased from every type: nothing to compare.
looseRuleTester.run('optional-matches-type (strict: false)', optionalMatchesType, {
  valid: [`${IMPORTS} class Dto { @IsOptional() @IsString() name: string; }`],
  invalid: [],
});
