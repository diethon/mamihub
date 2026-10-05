import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { ChatMessageType } from '../../generated/prisma/enums.js';
export class ConversationDto {
  @ApiProperty() @IsString() @MaxLength(100) participantId!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) productId?: string;
}
export class MessageDto {
  @ApiProperty({ enum: ChatMessageType }) @IsEnum(ChatMessageType) type!: ChatMessageType;
  @ApiPropertyOptional() @IsOptional() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value) @IsString() @MaxLength(4000) content?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) uploadId?: string;
  @ApiProperty() @IsUUID('4') clientId!: string;
}
export class ChatPageDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() cursor?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 30;
}
export class ReadDto { @ApiPropertyOptional({ description: 'Last visible message; omitted reads current latest' }) @IsOptional() @IsUUID() messageId?: string }
