import { Type } from 'class-transformer';
import { Equals, IsBoolean, IsDefined, IsIn, IsInt, IsUUID, Matches, Max, Min, ValidateIf, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CONTACT_POLICY_VERSION } from '../private-contact/consent-policy.js';

export class RevisionDto {
  @ApiProperty() @IsInt() @Min(1) @Max(2147483647) expectedVersion!: number;
  @ApiProperty() @IsInt() @Min(0) @Max(2147483647) expectedQuoteRevision!: number;
}
export class CollectionTermsDto {
  @ApiProperty({ enum: ['SELLER', 'CARRIER'] }) @IsIn(['SELLER', 'CARRIER']) collector!: 'SELLER' | 'CARRIER';
  @ApiProperty() @Equals(true) sellerAdvancesShipping!: true;
  @ApiProperty() @Equals(true) buyerPaysConfirmedTotal!: true;
  @ApiPropertyOptional() @ValidateIf((_o, v) => v !== undefined) @IsBoolean() carrierCodSupportedDeclared?: boolean;
}
export class SellerQuoteDto extends RevisionDto {
  @ApiProperty({ enum: ['SELLER_DELIVERY', 'MANUAL_CARRIER'] }) @IsIn(['SELLER_DELIVERY', 'MANUAL_CARRIER']) deliveryMethod!: 'SELLER_DELIVERY' | 'MANUAL_CARRIER';
  @ApiProperty() @IsBoolean() requiresDeliveryAddress!: boolean;
  @ApiProperty() @IsInt() @Min(0) @Max(2147483647) shippingFee!: number;
  @ApiProperty({ type: CollectionTermsDto }) @IsDefined() @ValidateNested() @Type(() => CollectionTermsDto) collectionTerms!: CollectionTermsDto;
  @ApiProperty() @IsUUID() selectionId!: string;
  @ApiProperty() @IsInt() @Min(1) @Max(2147483647) selectionVersion!: number;
  @ApiProperty() @Equals(true) consentGiven!: true;
  @ApiProperty() @Equals(CONTACT_POLICY_VERSION) policyVersion!: string;
}
export class BuyerConfirmDto extends RevisionDto {
  @ApiProperty() @Matches(/^[0-9a-f]{64}$/) expectedQuoteFingerprint!: string;
  @ApiProperty() @IsUUID() expectedSelectionId!: string;
  @ApiProperty() @IsInt() @Min(1) @Max(2147483647) expectedSelectionVersion!: number;
  @ApiProperty() @Equals(true) confirmationGiven!: true;
  @ApiProperty() @Equals(CONTACT_POLICY_VERSION) policyVersion!: string;
}
export class BuyerSelectionDto extends RevisionDto {
  @ApiProperty() @IsUUID() selectionId!: string;
  @ApiProperty() @IsInt() @Min(1) @Max(2147483647) selectionVersion!: number;
  @ApiPropertyOptional() @ValidateIf((_o, v) => v !== undefined) @IsUUID() deliveryAddressId?: string;
  @ApiProperty() @Equals('SELF') recipientKind!: 'SELF';
  @ApiProperty() @Equals(true) selfDeclared!: true;
  @ApiProperty() @Equals(true) consentGiven!: true;
  @ApiProperty() @Equals(CONTACT_POLICY_VERSION) policyVersion!: string;
}
export class WithdrawConsentDto extends RevisionDto {
  @ApiProperty({ enum: ['CONTACT', 'CONFIRMATION'] }) @IsIn(['CONTACT', 'CONFIRMATION']) target!: 'CONTACT' | 'CONFIRMATION';
}
