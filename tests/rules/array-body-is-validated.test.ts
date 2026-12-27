import { arrayBodyIsValidated } from '../../src/rules/array-body-is-validated';
import { ruleTester } from '../rule-tester';

const NEST = `
  import { Body, Controller, ParseArrayPipe, Post, Query, ValidationPipe } from '@nestjs/common';
  import { IsPositive, IsString } from 'class-validator';
  class ItemDto { @IsString() sku!: string; @IsPositive() qty!: number; }
  class PlainItem { sku!: string; }
`;

ruleTester.run('array-body-is-validated', arrayBodyIsValidated, {
  valid: [
    // ParseArrayPipe with items validates every element
    `${NEST} class C {
       a(@Body(new ParseArrayPipe({ items: ItemDto })) items: ItemDto[]) {}
       b(@Body('lines', new ParseArrayPipe({ items: ItemDto, whitelist: true })) lines: ItemDto[]) {}
       c(@Query('ids', new ParseArrayPipe({ items: Number, separator: ',' })) ids: number[]) {}
     }`,
    // a wrapper DTO is validated by ValidationPipe
    `${NEST} class CreateItemsDto { items!: ItemDto[]; } class C { a(@Body() dto: CreateItemsDto) {} }`,
    // elements without validators, primitives, unknown element types
    `${NEST} class C<T> {
       a(@Body() items: PlainItem[]) {}
       b(@Body() ids: number[]) {}
       c(@Body() items: T[]) {}
       d(@Body() items: any) {}
       e(@Body() item: ItemDto) {}
     }`,
    // a custom pipe may validate the elements itself
    `${NEST} class ValidateItems { transform(v: unknown) { return v; } }
     class C { a(@Body(ValidateItems) items: ItemDto[]) {} b(@Body(new ValidateItems()) items: ItemDto[]) {} }`,
    // decorators from elsewhere
    `const Body = (...a: unknown[]): ParameterDecorator => () => undefined;
     import { IsString } from 'class-validator';
     class ItemDto { @IsString() sku!: string; }
     class C { a(@Body() items: ItemDto[]) {} }`,
  ],
  invalid: [
    {
      code: `${NEST} class C { create(@Body() items: ItemDto[]) {} }`,
      errors: [{ messageId: 'notValidated', data: { decorator: 'Body', parameter: 'items', element: 'ItemDto' } }],
    },
    {
      // ValidationPipe and ParseArrayPipe without items do not validate the elements
      code: `${NEST} class C {
        a(@Body(new ValidationPipe()) items: ItemDto[]) {}
        b(@Body(new ParseArrayPipe()) items: ItemDto[]) {}
        c(@Body('lines') lines: Array<ItemDto>) {}
        d(@Query() filters: readonly ItemDto[]) {}
      }`,
      errors: [
        { messageId: 'notValidated', data: { decorator: 'Body', parameter: 'items', element: 'ItemDto' } },
        { messageId: 'notValidated', data: { decorator: 'Body', parameter: 'items', element: 'ItemDto' } },
        { messageId: 'notValidated', data: { decorator: 'Body', parameter: 'lines', element: 'ItemDto' } },
        { messageId: 'notValidated', data: { decorator: 'Query', parameter: 'filters', element: 'ItemDto' } },
      ],
    },
    {
      // nested DTO from another file
      code: `import { Body } from '@nestjs/common';
        import { AddressDto } from './dtos';
        class C { a(@Body() addresses: AddressDto[]) {} }`,
      errors: [{ messageId: 'notValidated', data: { decorator: 'Body', parameter: 'addresses', element: 'AddressDto' } }],
    },
  ],
});
