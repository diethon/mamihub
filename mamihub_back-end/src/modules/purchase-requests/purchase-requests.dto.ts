import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Equals, IsInt, IsString, IsUUID, Length, Max, Min, ValidateIf, Matches } from 'class-validator';
import { CONTACT_POLICY_VERSION } from '../private-contact/consent-policy.js';

export class CreatePurchaseRequestDto {
  @ApiProperty() @IsUUID() listingId!: string;
  @ApiProperty({ minimum: 1, maximum: 99 }) @IsInt() @Min(1) @Max(99) quantity!: number;
  @ApiProperty() @IsString() @Length(8, 128) @Matches(/^[A-Za-z0-9_-]+$/) requestKey!: string;
  @ApiProperty() @IsUUID() selectionId!: string;
  @ApiProperty() @IsInt() @Min(1) selectionVersion!: number;
  @ApiProperty({ enum: ['SELF'] }) @Equals('SELF') recipientKind!: 'SELF';
  @ApiProperty() @Equals(true) selfDeclared!: true;
  @ApiProperty() @Equals(true) consentGiven!: true;
  @ApiProperty({ enum: [CONTACT_POLICY_VERSION] }) @Equals(CONTACT_POLICY_VERSION) policyVersion!: string;
  @ApiPropertyOptional() @ValidateIf((_o, value) => value !== undefined) @IsUUID() deliveryAddressId?: string;
}

/** Empty mutation body: client cannot supply timestamps, actor or a generic status. */
export class CancelPurchaseRequestDto {}
