import { paramPipeMatchesType } from '../../src/rules/param-pipe-matches-type';
import { ruleTester } from '../rule-tester';

const NEST = `
  import {
    Body, Controller, DefaultValuePipe, Get, Param, ParseArrayPipe, ParseBoolPipe, ParseEnumPipe,
    ParseFloatPipe, ParseIntPipe, ParseUUIDPipe, Query, ValidationPipe,
  } from '@nestjs/common';
  enum Status { Open = 'open' }
  enum Level { Low, High }
  type UserId = string & { readonly __brand: 'UserId' };
`;

ruleTester.run('param-pipe-matches-type', paramPipeMatchesType, {
  valid: [
    `${NEST}
     @Controller('orders')
     class OrdersController {
       @Get(':id') one(
         @Param('id', ParseIntPipe) id: number,
         @Param('uuid', new ParseUUIDPipe({ version: '4' })) uuid: string,
         @Param('user', ParseUUIDPipe) user: UserId,
         @Query('active', ParseBoolPipe) active: boolean,
         @Query('ratio', new ParseFloatPipe()) ratio: number,
         @Query('ids', new ParseArrayPipe({ items: Number })) ids: number[],
         @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
         @Query('level', ParseIntPipe) level: Level,
         @Body('amount', ParseIntPipe) amount: number,
         @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
       ) {}
     }`,
    // over-wide parameter types are accepted
    `${NEST} class C { m(@Param('id', ParseIntPipe) id: number | string) {} }`,
    // pipes whose output is not decided by the pipe class alone, or last pipe unknown
    `${NEST}
     class CustomPipe { transform(v: unknown) { return v; } }
     class C {
       m(
         @Query('status', new ParseEnumPipe(Status)) status: Status,
         @Query('page', ParseIntPipe, new DefaultValuePipe(1)) page: string,
         @Query('x', CustomPipe) x: number,
         @Body(new ValidationPipe()) body: object,
         @Query('y', ParseIntPipe, CustomPipe) y: string,
       ) {}
     }`,
    // uncheckable types
    `${NEST} class C<T> { m(@Param('a', ParseIntPipe) a: any, @Param('b', ParseIntPipe) b: unknown, @Param('c', ParseIntPipe) c: T) {} }`,
    // no pipe: not checked by default (ValidationPipe transform may convert it)
    `${NEST} class C { m(@Param('id') id: number, @Query('page') page: number) {} }`,
    // no pipe with checkUnpiped: strings and arrays are fine, whole-object decorators are skipped
    {
      code: `${NEST} class C { m(@Param('id') id: string, @Query('tags') tags: string | string[], @Query() q: { page: number }, @Body('n') n: number) {} }`,
      options: [{ checkUnpiped: true }],
    },
    // decorators from elsewhere are ignored
    `const Param = (...a: unknown[]): ParameterDecorator => () => undefined;
     class ParseIntPipe {}
     class C { m(@Param('id', ParseIntPipe) id: string) {} }`,
  ],
  invalid: [
    {
      code: `${NEST}
        class C {
          m(
            @Param('id', ParseIntPipe) id: string,
            @Query('active', ParseBoolPipe) active: string,
            @Param('uuid', new ParseUUIDPipe()) uuid: number,
            @Query('ids', new ParseArrayPipe({ items: Number })) ids: string,
            @Query('ratio', ParseFloatPipe) ratio: string,
            @Query('status', ParseIntPipe) status: Status,
          ) {}
        }`,
      errors: [
        { messageId: 'pipeMismatch', data: { pipe: 'ParseIntPipe', parameter: 'id', produces: 'a number', actual: 'string' } },
        { messageId: 'pipeMismatch', data: { pipe: 'ParseBoolPipe', parameter: 'active', produces: 'a boolean', actual: 'string' } },
        { messageId: 'pipeMismatch', data: { pipe: 'ParseUUIDPipe', parameter: 'uuid', produces: 'a string', actual: 'number' } },
        { messageId: 'pipeMismatch', data: { pipe: 'ParseArrayPipe', parameter: 'ids', produces: 'an array', actual: 'string' } },
        { messageId: 'pipeMismatch' },
        { messageId: 'pipeMismatch', data: { pipe: 'ParseIntPipe', parameter: 'status', produces: 'a number', actual: 'Status' } },
      ],
    },
    {
      // the last pipe decides
      code: `${NEST} class C { m(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: string) {} }`,
      errors: [{ messageId: 'pipeMismatch' }],
    },
    {
      // optional parameters: undefined is ignored
      code: `${NEST} class C { m(@Query('limit', new ParseIntPipe({ optional: true })) limit?: string) {} }`,
      errors: [{ messageId: 'pipeMismatch' }],
    },
    {
      // aliased import, constructor parameter property style is not a route parameter, plain method is
      code: `import { Param as P, ParseIntPipe as Int } from '@nestjs/common';
        class C { m(@P('id', Int) id: boolean) {} }`,
      errors: [{ messageId: 'pipeMismatch', data: { pipe: 'ParseIntPipe', parameter: 'id', produces: 'a number', actual: 'boolean' } }],
    },
    {
      code: `${NEST} class C { m(@Param('id') id: number, @Query('page') page: number, @Query('active') active?: boolean) {} }`,
      options: [{ checkUnpiped: true }],
      errors: [
        { messageId: 'unpiped', data: { decorator: 'Param', parameter: 'id', actual: 'number' } },
        { messageId: 'unpiped', data: { decorator: 'Query', parameter: 'page', actual: 'number' } },
        { messageId: 'unpiped', data: { decorator: 'Query', parameter: 'active', actual: 'boolean' } },
      ],
    },
  ],
});
