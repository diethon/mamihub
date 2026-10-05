import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsInt, IsString, Min, Max, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class CartItemDto {
  @ApiProperty() @IsInt() @Min(1) @Max(99) quantity!: number;
}
export class QuoteDto {
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100) @ArrayUnique() @IsString({ each: true }) productIds!: string[];
}
export class CheckoutDto extends QuoteDto {
  @ApiProperty() @IsString() addressId!: string;
  @ApiProperty({ enum: ['COD'] }) @IsIn(['COD']) paymentMethod!: 'COD';
}
