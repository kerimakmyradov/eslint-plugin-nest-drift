import { IsPositive, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';

class MoneyDto { @IsPositive() @ApiProperty({ minimum: 0 }) value!: number; @IsString() currency!: string; }
export class TransferDto { @IsString() to!: string; @Type(() => MoneyDto) amount!: MoneyDto; }

@Controller('transfers')
export class TransfersController {
  @Get(':id') one(@Param('id', ParseIntPipe) id: string) { return id; }
}
