import { apiPropertyMatchesConstraints } from '../../src/rules/api-property-matches-constraints';
import { ruleTester } from '../rule-tester';

const IMPORTS = `
  import {
    ArrayMaxSize, ArrayMinSize, IsInt, IsNegative, IsPositive, Length, Max, MaxLength, Min, MinLength, ValidateIf,
  } from 'class-validator';
  import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
`;

ruleTester.run('api-property-matches-constraints', apiPropertyMatchesConstraints, {
  valid: [
    `${IMPORTS}
     class Dto {
       @IsPositive() @ApiProperty({ exclusiveMinimum: 0 }) a!: number;
       @IsPositive() @ApiProperty({ minimum: 0, exclusiveMinimum: true }) b!: number;
       @Min(1) @Max(100) @ApiProperty({ minimum: 1, maximum: 100 }) c!: number;
       @Min(0) @ApiProperty({ minimum: 5 }) d!: number;
       @IsInt() @IsPositive() @ApiProperty({ minimum: 1 }) e!: number;
       @IsNegative() @ApiProperty({ maximum: -1 }) f!: number;
       @MinLength(3) @MaxLength(20) @ApiProperty({ minLength: 3, maxLength: 20 }) g!: string;
       @Length(2, 10) @ApiPropertyOptional({ minLength: 2, maxLength: 10 }) h?: string;
       @ArrayMinSize(1) @ArrayMaxSize(5) @ApiProperty({ minItems: 1, maxItems: 5 }) i!: number[];
       @Min(-10) @ApiProperty({ minimum: -10 }) j!: number;
     }`,
    // a bound on one side only: not compared (the Nest CLI plugin fills docs from validators)
    `${IMPORTS}
     class Dto {
       @IsPositive() @ApiProperty() a!: number;
       @Min(0) @ApiProperty({ maximum: 10 }) b!: number;
       @ApiProperty({ minimum: 0 }) c!: number;
     }`,
    // non-literal values, conditional validators, each, collections
    `${IMPORTS}
     const MIN = 0;
     class Dto {
       @Min(MIN) @ApiProperty({ minimum: -1 }) a!: number;
       @Min(1) @ApiProperty({ minimum: MIN }) b!: number;
       @Min(1, { groups: ['create'] }) @ApiProperty({ minimum: 0 }) c!: number;
       @Min(1, { always: true }) @ApiProperty({ minimum: 0 }) d!: number;
       @ValidateIf((o) => o.kind === 'x') @Min(1) @ApiProperty({ minimum: 0 }) e!: number;
       @IsPositive({ each: true }) @ApiProperty({ minimum: 0 }) f!: number[];
       @Min(1) @ApiProperty({ minimum: 0, isArray: true }) g!: number[];
     }`,
    // decorators from elsewhere
    `const Min = (n: number): PropertyDecorator => () => undefined;
     const ApiProperty = (o: object): PropertyDecorator => () => undefined;
     class Dto { @Min(1) @ApiProperty({ minimum: 0 }) a!: number; }`,
  ],
  invalid: [
    {
      code: `${IMPORTS} class PaymentDto { @IsPositive() @ApiProperty({ minimum: 0 }) amount!: number; }`,
      errors: [
        {
          messageId: 'wider',
          data: { decorator: 'ApiProperty', documented: 'amount >= 0', validator: 'IsPositive', accepted: 'amount > 0' },
        },
      ],
    },
    {
      code: `${IMPORTS}
        class Dto {
          @Min(1) @Max(100) @ApiProperty({ minimum: 0, maximum: 1000 }) qty!: number;
        }`,
      errors: [
        { messageId: 'wider', data: { decorator: 'ApiProperty', documented: 'qty >= 0', validator: 'Min', accepted: 'qty >= 1' } },
        { messageId: 'wider', data: { decorator: 'ApiProperty', documented: 'qty <= 1000', validator: 'Max', accepted: 'qty <= 100' } },
      ],
    },
    {
      // the strictest validator wins
      code: `${IMPORTS} class Dto { @Min(0) @IsPositive() @ApiProperty({ minimum: 0 }) amount!: number; }`,
      errors: [{ messageId: 'wider', data: { decorator: 'ApiProperty', documented: 'amount >= 0', validator: 'IsPositive', accepted: 'amount > 0' } }],
    },
    {
      code: `${IMPORTS} class Dto { @IsNegative() @ApiProperty({ maximum: 0 }) delta!: number; }`,
      errors: [{ messageId: 'wider', data: { decorator: 'ApiProperty', documented: 'delta <= 0', validator: 'IsNegative', accepted: 'delta < 0' } }],
    },
    {
      code: `${IMPORTS}
        class Dto {
          @Length(3, 20) @ApiPropertyOptional({ minLength: 1, maxLength: 50 }) name?: string;
          @ArrayMinSize(1) @ApiProperty({ minItems: 0 }) items!: string[];
        }`,
      errors: [
        { messageId: 'wider', data: { decorator: 'ApiPropertyOptional', documented: 'length of name >= 1', validator: 'Length', accepted: 'length of name >= 3' } },
        { messageId: 'wider', data: { decorator: 'ApiPropertyOptional', documented: 'length of name <= 50', validator: 'Length', accepted: 'length of name <= 20' } },
        { messageId: 'wider', data: { decorator: 'ApiProperty', documented: 'size of items >= 0', validator: 'ArrayMinSize', accepted: 'size of items >= 1' } },
      ],
    },
    {
      // OAS 3.1 numeric exclusiveMinimum below the validator
      code: `${IMPORTS} class Dto { @Min(10) @ApiProperty({ exclusiveMinimum: 5 }) n!: number; }`,
      errors: [{ messageId: 'wider', data: { decorator: 'ApiProperty', documented: 'n > 5', validator: 'Min', accepted: 'n >= 10' } }],
    },
    {
      // negative literals; each: false is a plain validator
      code: `${IMPORTS} class Dto { @Min(-5, { each: false }) @ApiProperty({ minimum: -10 }) n!: number; }`,
      errors: [{ messageId: 'wider', data: { decorator: 'ApiProperty', documented: 'n >= -10', validator: 'Min', accepted: 'n >= -5' } }],
    },
  ],
});
